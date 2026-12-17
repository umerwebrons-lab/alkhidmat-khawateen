// npm run test:api : starts the PHP API on a throwaway SQLite database and tests every flow end to end.
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { phpArgs } from "./php-args.mjs";

const PORT = 8799;
const BASE = `http://127.0.0.1:${PORT}/api`;
const data = fs.mkdtempSync(path.join(os.tmpdir(), "akt-api-"));
const mailLog = path.join(data, "mail.log");

const server = spawn("php", [...phpArgs(), "-S", `127.0.0.1:${PORT}`, "-t", "server"], {
  // All test clients share 127.0.0.1, so per-IP form limits are scaled up (login lockout is not scaled)
  env: { ...process.env, AKT_DEV: "1", AKT_DATA: data, AKT_UPLOADS: path.join(data, "uploads"), AKT_NO_TURNSTILE: "1", AKT_MIN_FORM_MS: "1500", AKT_RATE_SCALE: "3", AKT_PAY: "test" },
  stdio: ["ignore", "ignore", "pipe"],
});
let serverErr = "";
server.stderr.on("data", (d) => (serverErr += d));

// --- a tiny browser: keeps its own session cookie and CSRF token ---
class Client {
  cookie = "";
  csrf = "";
  async req(method, url, body, { csrf = true, raw = false } = {}) {
    const headers = { Accept: "application/json" };
    if (this.cookie) headers.Cookie = this.cookie;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (csrf && this.csrf) headers["X-CSRF-Token"] = this.csrf;
    const res = await fetch(BASE + url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    for (const c of res.headers.getSetCookie?.() || []) {
      const [pair] = c.split(";");
      if (pair.startsWith("akt_sid=")) this.cookie = pair.endsWith("=deleted") || pair === "akt_sid=" ? "" : pair;
    }
    if (raw) return { status: res.status, headers: res.headers, buf: Buffer.from(await res.arrayBuffer()) };
    const json = await res.json().catch(() => ({}));
    if (json.csrf) this.csrf = json.csrf;
    return { status: res.status, ...json };
  }
  async boot() { return this.req("GET", "/auth/me.php"); }
  get(url, opts) { return this.req("GET", url, undefined, opts); }
  post(url, body, opts) { return this.req("POST", url, body, opts); }
}
// --- the CMS: its own cookie (akt_cms) ---
class Cms {
  cookie = "";
  csrf = "";
  async req(method, action, body, { raw = false, csrf = true, multipart = null } = {}) {
    const headers = { Accept: "application/json" };
    if (this.cookie) headers.Cookie = this.cookie;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (csrf && this.csrf) headers["X-CSRF-Token"] = this.csrf;
    const res = await fetch(`${BASE}/cms/api.php?a=${action}`, {
      method, headers, body: multipart || (body === undefined ? undefined : JSON.stringify(body)),
    });
    for (const c of res.headers.getSetCookie?.() || []) {
      const [pair] = c.split(";");
      if (pair.startsWith("akt_cms=")) this.cookie = pair === "akt_cms=" || pair.endsWith("=deleted") ? "" : pair;
    }
    if (raw) return { status: res.status, headers: res.headers, text: await res.text() };
    const json = await res.json().catch(() => ({}));
    if (json.csrf) this.csrf = json.csrf;
    return { status: res.status, ...json };
  }
  boot() { return this.req("GET", "me"); }
  get(action, opts) { return this.req("GET", action, undefined, opts); }
  post(action, body = {}, opts) { return this.req("POST", action, body, opts); }
  login(username, password, code) { return this.post("login", { username, password, website: "", ...(code ? { code } : {}) }); }
  upload(buf, name, type) {
    const fd = new FormData();
    fd.append("file", new Blob([buf], { type }), name);
    return this.req("POST", "media.upload", undefined, { multipart: fd });
  }
}
// RFC 6238 codes, as an authenticator app would show them
const totp = (secret, offset = 0) => {
  const alpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = secret.replace(/\s/g, "").split("").map((c) => alpha.indexOf(c).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000) + offset));
  const h = crypto.createHmac("sha1", key).update(counter).digest();
  const o = h[19] & 0xf;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1000000).padStart(6, "0");
};
const PNG_1PX = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

const form = (extra) => ({ website: "", elapsedMs: 4000, ...extra });
const lastLink = (kind) => {
  const log = fs.readFileSync(mailLog, "utf8");
  const m = [...log.matchAll(new RegExp(`/${kind}\\?token=([a-f0-9]{64})`, "g"))].pop();
  return m && m[1];
};

let passed = 0;
const t = async (name, fn) => {
  try { await fn(); passed++; console.log("  ✓", name); }
  catch (e) { console.log("  ✗", name, "\n   ", e.message); process.exitCode = 1; }
};

async function waitForServer() {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(BASE + "/auth/me.php")).ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error("PHP server did not start:\n" + serverErr);
}

try {
  await waitForServer();
  console.log("Donor accounts API");
  const amina = new Client();
  const pledge = { causeId: "wash", cause: "WASH Program", gift: "A water well", amount: 220000, method: "bank" };
  let aminaPledge;

  await t("session starts logged out with a CSRF token", async () => {
    const r = await amina.boot();
    assert.equal(r.user, null);
    assert.match(r.csrf, /^[a-f0-9]{64}$/);
  });
  await t("requests without the CSRF token are refused", async () => {
    const r = await amina.post("/auth/register.php", form({ name: "Amina", email: "amina@example.com", password: "s3cure-pass", acceptTerms: true }), { csrf: false });
    assert.equal(r.status, 419);
  });
  await t("bots filling the hidden honeypot are refused", async () => {
    const r = await amina.post("/auth/register.php", form({ website: "http://spam", name: "Bot", email: "bot@example.com", password: "s3cure-pass", acceptTerms: true }));
    assert.equal(r.status, 422);
  });
  await t("forms sent faster than a person can type are refused", async () => {
    const r = await amina.post("/auth/register.php", form({ elapsedMs: 300, name: "Bot", email: "bot@example.com", password: "s3cure-pass", acceptTerms: true }));
    assert.equal(r.status, 422);
  });
  await t("weak passwords are refused", async () => {
    const r = await amina.post("/auth/register.php", form({ name: "Amina", email: "amina@example.com", password: "12345678", acceptTerms: true }));
    assert.equal(r.status, 422);
    assert.equal(r.field, "password");
  });
  let firstCookie;
  await t("register creates an account, logs in and sends a verification email", async () => {
    firstCookie = amina.cookie;
    const r = await amina.post("/auth/register.php", form({ name: "Amina Khan", email: "Amina@Example.com", phone: "0300 1234567", password: "s3cure-pass", acceptTerms: true }));
    assert.equal(r.status, 201);
    assert.equal(r.user.email, "amina@example.com");
    assert.equal(r.user.verified, false);
    assert.ok(lastLink("verify-email"));
  });
  await t("the session id changes at login (no session fixation)", async () => {
    assert.notEqual(amina.cookie, firstCookie);
  });
  await t("the same email cannot register twice", async () => {
    const other = new Client(); await other.boot();
    const r = await other.post("/auth/register.php", form({ name: "Someone", email: "amina@example.com", password: "another-pass1", acceptTerms: true }));
    assert.equal(r.status, 409);
  });
  await t("a logged-in pledge is saved to the account with a reference", async () => {
    const r = await amina.post("/donations/create.php", form(pledge));
    assert.equal(r.status, 201);
    assert.match(r.donation.ref, /^AKT-\d{6}-[A-Z2-9]{4}$/);
    assert.equal(r.donation.status, "pledged");
    assert.equal(r.donation.method, "card", "the website only takes cards, whatever the browser sends");
    aminaPledge = r.donation;
  });
  await t("amounts are validated (too small, not a number)", async () => {
    assert.equal((await amina.post("/donations/create.php", form({ ...pledge, amount: 50 }))).status, 422);
    assert.equal((await amina.post("/donations/create.php", form({ ...pledge, amount: "abc" }))).status, 422);
  });
  await t("the dashboard lists the donor's own donations", async () => {
    const r = await amina.get("/donations/list.php");
    assert.equal(r.donations.length, 1);
    assert.equal(r.donations[0].gift, "A water well");
    assert.equal(r.donations[0].receiptNo, null);
  });
  await t("a pledge downloads as a PDF pledge summary", async () => {
    const r = await amina.get(`/donations/pdf.php?id=${aminaPledge.id}`, { raw: true });
    assert.equal(r.status, 200);
    assert.equal(r.headers.get("content-type"), "application/pdf");
    assert.match(r.headers.get("content-disposition"), /Pledge-AKT-/);
    assert.equal(r.buf.subarray(0, 5).toString(), "%PDF-");
    fs.writeFileSync(path.join(data, "pledge.pdf"), r.buf);
  });
  await t("logout ends the session", async () => {
    await amina.post("/auth/logout.php", {});
    const me = await amina.boot();
    assert.equal(me.user, null);
    assert.equal((await amina.get("/donations/list.php")).status, 401);
  });
  await t("a wrong password is refused with a generic message", async () => {
    const r = await amina.post("/auth/login.php", { email: "amina@example.com", password: "wrong-pass" });
    assert.equal(r.status, 401);
    assert.equal(r.error, "Email or password is incorrect.");
  });
  await t("the correct password logs in", async () => {
    const r = await amina.post("/auth/login.php", { email: "amina@example.com", password: "s3cure-pass" });
    assert.equal(r.status, 200);
    assert.equal(r.user.name, "Amina Khan");
  });
  await t("repeated wrong passwords lock the account for 15 minutes", async () => {
    const c = new Client(); await c.boot();
    await c.post("/auth/register.php", form({ name: "Target", email: "target@example.com", password: "target-pass1", acceptTerms: true }));
    await c.post("/auth/logout.php", {}); await c.boot();
    let last;
    for (let i = 0; i < 9; i++) last = await c.post("/auth/login.php", { email: "target@example.com", password: `guess-${i}` });
    assert.equal(last.status, 429);
    const right = await c.post("/auth/login.php", { email: "target@example.com", password: "target-pass1" });
    assert.equal(right.status, 429, "even the right password waits during the lock");
  });

  // Guest pledge, later claimed by the owner of the email
  const bilal = new Client();
  let guestRef;
  await t("guests can pledge without an account", async () => {
    await bilal.boot();
    const r = await bilal.post("/donations/create.php", form({ ...pledge, name: "Bilal", email: "bilal@example.com", amount: 5000, causeId: "zakat", cause: "Zakat", gift: "" }));
    assert.equal(r.status, 201);
    guestRef = r.donation.ref;
  });
  await t("an unverified account does not see guest pledges made with its email", async () => {
    const r = await bilal.post("/auth/register.php", form({ name: "Bilal Ahmed", email: "bilal@example.com", password: "bilal-pass1", acceptTerms: true }));
    assert.equal(r.status, 201);
    assert.equal((await bilal.get("/donations/list.php")).donations.length, 0);
  });
  await t("verifying the email claims the earlier guest pledge", async () => {
    const r = await bilal.post("/auth/verify.php", { token: lastLink("verify-email") });
    assert.equal(r.status, 200);
    assert.equal(r.user.verified, true);
    const list = await bilal.get("/donations/list.php");
    assert.deepEqual(list.donations.map((d) => d.ref), [guestRef]);
  });
  await t("a verification link works only once", async () => {
    const r = await bilal.post("/auth/verify.php", { token: lastLink("verify-email") });
    assert.equal(r.status, 410);
  });
  await t("donors cannot download someone else's documents", async () => {
    const r = await bilal.get(`/donations/pdf.php?id=${aminaPledge.id}`, { raw: true });
    assert.equal(r.status, 404);
  });
  await t("the old donor-side admin endpoints are gone", async () => {
    assert.equal((await bilal.get("/admin/donations.php")).status, 404);
    assert.equal("isAdmin" in (await bilal.boot()).user, false);
  });

  // Staff: donations are handled in the CMS
  const admin = new Cms();
  await t("staff sign in to the CMS with the bootstrap administrator", async () => {
    await admin.boot();
    const r = await admin.login("admin", "dev-admin-pass-1");
    assert.equal(r.status, 200);
    assert.equal(r.staff.role, "admin");
  });
  let receiptNo;
  await t("staff see every donation with totals", async () => {
    const r = await admin.get("donations.list");
    assert.equal(r.status, 200);
    assert.equal(r.total, 2);
    assert.equal(r.summary.pledged.count, 2);
    assert.equal(r.donations[0].donorEmail.length > 0, true);
  });
  await t("staff search finds a donation by reference", async () => {
    const r = await admin.get(`donations.list&q=${aminaPledge.ref}`);
    assert.equal(r.donations.length, 1);
  });
  await t("marking a pledge received issues a receipt number and emails the donor", async () => {
    const today = new Date().toISOString().slice(0, 10);
    const r = await admin.post("donations.update", { id: aminaPledge.id, action: "receive", receivedAt: today, method: "bank", paymentRef: "MZN-889912", notify: true });
    assert.equal(r.status, 200);
    receiptNo = r.donation.receiptNo;
    assert.match(receiptNo, new RegExp(`^AKT-R-${today.slice(0, 4)}-00001$`));
    assert.match(fs.readFileSync(mailLog, "utf8"), new RegExp(receiptNo));
  });
  await t("staff dates in the future are refused", async () => {
    const r = await admin.post("donations.update", { id: aminaPledge.id, action: "receive", receivedAt: "2099-01-01" });
    assert.equal(r.status, 422);
  });
  await t("the donor now sees it as received and gets an official receipt PDF", async () => {
    const list = await amina.get("/donations/list.php");
    assert.equal(list.donations[0].status, "received");
    assert.equal(list.donations[0].receiptNo, receiptNo);
    const pdf = await amina.get(`/donations/pdf.php?id=${aminaPledge.id}`, { raw: true });
    assert.match(pdf.headers.get("content-disposition"), new RegExp(`Receipt-${receiptNo}`));
    fs.writeFileSync(path.join(data, "receipt.pdf"), pdf.buf);
  });
  await t("reopening and receiving again keeps the same receipt number", async () => {
    await admin.post("donations.update", { id: aminaPledge.id, action: "reopen" });
    const r = await admin.post("donations.update", { id: aminaPledge.id, action: "receive", receivedAt: new Date().toISOString().slice(0, 10) });
    assert.equal(r.donation.receiptNo, receiptNo);
  });
  let officeId;
  await t("an office donation for an unverified email waits until the owner verifies", async () => {
    const r = await admin.post("donations.create", { name: "Amina Khan", email: "amina@example.com", causeId: "orphan", cause: "Orphan Care (Aghosh)", gift: "At Aghosh: one month of care for a child", amount: 20000, method: "cash", receivedAt: new Date().toISOString().slice(0, 10) });
    assert.equal(r.status, 201);
    assert.match(r.donation.receiptNo, /-00002$/);
    officeId = r.donation.id;
    assert.equal((await amina.get("/donations/list.php")).donations.length, 1);
  });
  await t("after verifying, the office donation appears in the donor's history", async () => {
    await amina.post("/auth/resend.php", {});
    await amina.post("/auth/verify.php", { token: lastLink("verify-email") });
    const list = await amina.get("/donations/list.php");
    assert.equal(list.donations.length, 2);
    assert.ok(list.donations.some((d) => d.id === officeId && d.source === "office"));
  });
  await t("cancelled pledges have no document", async () => {
    const extra = await amina.post("/donations/create.php", form({ ...pledge, amount: 1000 }));
    await admin.post("donations.update", { id: extra.donation.id, action: "cancel" });
    const r = await amina.get(`/donations/pdf.php?id=${extra.donation.id}`, { raw: true });
    assert.equal(r.status, 410);
  });

  // Password reset
  await t("forgot password answers the same for unknown emails", async () => {
    const c = new Client(); await c.boot();
    const r = await c.post("/auth/forgot.php", form({ email: "nobody@example.com" }));
    assert.equal(r.status, 200);
  });
  await t("a reset link sets a new password and logs in", async () => {
    const c = new Client(); await c.boot();
    await c.post("/auth/forgot.php", form({ email: "bilal@example.com" }));
    const token = lastLink("reset-password");
    const r = await c.post("/auth/reset.php", { token, password: "new-bilal-pass2" });
    assert.equal(r.status, 200);
    assert.equal(r.user.email, "bilal@example.com");
    assert.equal((await c.post("/auth/reset.php", { token, password: "again-pass3" })).status, 410);
    const fresh = new Client(); await fresh.boot();
    assert.equal((await fresh.post("/auth/login.php", { email: "bilal@example.com", password: "new-bilal-pass2" })).status, 200);
  });
  await t("profile and password can be changed", async () => {
    const u = await amina.post("/account/update.php", { name: "Amina K.", phone: "+92 300 7654321" });
    assert.equal(u.user.name, "Amina K.");
    assert.equal((await amina.post("/account/password.php", { current: "wrong", password: "brand-new-1" })).status, 422);
    assert.equal((await amina.post("/account/password.php", { current: "s3cure-pass", password: "brand-new-1" })).status, 200);
  });

  // Public forms
  await t("contact form is stored for staff", async () => {
    const c = new Client(); await c.boot();
    const r = await c.post("/forms/contact.php", form({ name: "Sara", email: "sara@example.com", subject: "Partnership", message: "We would like to support your schools." }));
    assert.equal(r.status, 201);
    const m = await admin.get("messages.list");
    assert.equal(m.messages[0].name, "Sara");
  });
  await t("link-stuffed spam messages are refused", async () => {
    const c = new Client(); await c.boot();
    const r = await c.post("/forms/contact.php", form({ name: "Spam", email: "s@example.com", message: "http://a.co http://b.co http://c.co http://d.co buy now" }));
    assert.equal(r.status, 422);
  });
  await t("one visitor cannot flood the contact form", async () => {
    const c = new Client(); await c.boot();
    let sent = 0, last;
    for (let i = 0; i < 40; i++) {
      last = await c.post("/forms/contact.php", form({ name: "Flood", email: "f@example.com", message: `Message number ${i} for you` }));
      if (last.status === 429) break;
      sent++;
    }
    assert.equal(last.status, 429);
    assert.ok(sent < 20, `blocked after ${sent} messages`);
  });
  await t("volunteer form needs a phone number", async () => {
    const c = new Client(); await c.boot();
    assert.equal((await c.post("/forms/volunteer.php", form({ name: "Hina", email: "h@example.com", phone: "12" }))).status, 422);
  });
  await t("internal files cannot be fetched (config, schema)", async () => {
    // The PHP dev server ignores .htaccess, so only check that config never prints anything
    const r = await fetch(BASE + "/config.dev.php");
    assert.equal((await r.text()).includes("sqlite"), false);
  });

  // ---------------------------------------------------------------------------------------------
  console.log("\nWebsite CMS");
  await t("sign-in needs the CSRF token", async () => {
    const c = new Cms();
    assert.equal((await c.get("me", { raw: true })).status, 200);
    assert.equal((await c.login("admin", "dev-admin-pass-1")).status, 419);
  });
  await t("the CMS cookie is scoped to /api/cms, HttpOnly and SameSite=Strict", async () => {
    const res = await fetch(`${BASE}/cms/api.php?a=me`);
    const c = res.headers.getSetCookie().find((x) => x.startsWith("akt_cms="));
    assert.match(c, /path=\/api\/cms\//i);
    assert.match(c, /HttpOnly/i);
    assert.match(c, /SameSite=Strict/i);
    assert.equal(res.headers.get("x-frame-options"), "DENY");
  });
  await t("wrong passwords and unknown usernames get the same answer", async () => {
    const c = new Cms(); await c.boot();
    const a = await c.login("admin", "not-the-password");
    const b = await c.login("nobody-here", "not-the-password");
    assert.equal(a.status, 401); assert.equal(b.status, 401);
    assert.equal(a.error, b.error);
  });
  await t("nothing can be read or changed without signing in", async () => {
    const c = new Cms(); await c.boot();
    assert.equal((await c.get("content.get")).status, 401);
    assert.equal((await c.post("content.save", { key: "appeals", data: [], version: 0 })).status, 401);
    assert.equal((await c.get("donations.list")).status, 401);
  });
  await t("signing in warns that the one-time password is still in use", async () => {
    const me = await admin.boot();
    assert.ok(me.warnings.some((w) => w.id === "password"));
  });

  let appealsVersion = 0;
  await t("content is saved with unsafe links and scripts removed", async () => {
    const r = await admin.post("content.save", {
      key: "appeals", version: 0,
      data: [
        { slug: "winter", title: "Winter Appeal 2027", image: "/images/appeals/winter.jpg", text: "Warm clothes", raised: 25, goal: 100 },
        { slug: "bad", title: "<b>x</b>", image: "javascript:alert(1)", to: " JaVaScRiPt:alert(1)", text: "y", raised: 1, goal: 100,
          body: { html: '<p onclick="steal()">Hi<script>alert(1)</script> <a href="javascript:x()">a</a> <a href="/donate" target="_blank">b</a><img src=x onerror=alert(1)></p>' } },
      ],
    });
    assert.equal(r.status, 200);
    appealsVersion = r.version;
    const bad = r.data[1];
    assert.equal(bad.image, "");
    assert.equal(bad.to, "");
    assert.equal(bad.body.html, '<p>Hi <a>a</a> <a href="/donate" target="_blank" rel="noopener noreferrer">b</a></p>');
  });
  await t("the public site feed carries the change, with an ETag", async () => {
    const res = await fetch(`${BASE}/content/site.php`);
    const j = await res.json();
    assert.equal(j.content.appeals[0].title, "Winter Appeal 2027");
    const again = await fetch(`${BASE}/content/site.php`, { headers: { "If-None-Match": res.headers.get("etag") } });
    assert.equal(again.status, 304);
    assert.equal(res.headers.get("set-cookie"), null, "the feed starts no session");
  });
  await t("saving over someone else's newer version is refused", async () => {
    const r = await admin.post("content.save", { key: "appeals", version: appealsVersion - 1, data: [] });
    assert.equal(r.status, 409);
  });
  await t("unknown content sections are refused", async () => {
    assert.equal((await admin.post("content.save", { key: "__proto__", version: 0, data: {} })).status, 422);
  });
  await t("earlier versions can be restored", async () => {
    const second = await admin.post("content.save", { key: "appeals", version: appealsVersion, data: [{ slug: "palestine", title: "Palestine", text: "z", raised: 5, goal: 100 }] });
    assert.equal(second.status, 200);
    const revs = await admin.get("revisions&kind=content&ref=appeals");
    assert.equal(revs.revisions.length, 1);
    const back = await admin.post("revision.restore", { id: revs.revisions[0].id });
    assert.equal(back.data[0].title, "Winter Appeal 2027");
  });

  let pageId;
  await t("a new page cannot take an address the site uses", async () => {
    for (const slug of ["login", "about", "api", "../etc", "Bad Slug"]) {
      const r = await admin.post("pages.save", { slug, title: "X page", draft: { blocks: [] } });
      assert.equal(r.status, 422, slug);
    }
  });
  await t("pages are drafts until published", async () => {
    const r = await admin.post("pages.save", { slug: "ramadan-2027", title: "Ramadan 2027", draft: { blocks: [{ id: "a1", type: "rich-text", props: { html: "<p>Hello<script>x</script></p>" } }] } });
    assert.equal(r.status, 201);
    pageId = r.page.id;
    assert.equal(r.page.draft.blocks[0].props.html, "<p>Hello</p>");
    let site = await (await fetch(`${BASE}/content/site.php`)).json();
    assert.equal(site.pages["ramadan-2027"], undefined);
    const pub = await admin.post("pages.publish", { id: pageId });
    assert.equal(pub.page.status, "published");
    site = await (await fetch(`${BASE}/content/site.php`)).json();
    assert.equal(site.pages["ramadan-2027"].title, "Ramadan 2027");
    const edit = await admin.post("pages.save", { id: pageId, version: pub.page.version, title: "Ramadan 2027", slug: "ramadan-2027", draft: { blocks: [] } });
    assert.equal(edit.page.changed, true);
    site = await (await fetch(`${BASE}/content/site.php`)).json();
    assert.equal(site.pages["ramadan-2027"].doc.blocks.length, 1, "the live page keeps the published layout");
  });
  await t("built-in pages can be overridden and reset", async () => {
    const r = await admin.post("pages.save", { kind: "core", slug: "home", title: "Home", draft: { blocks: [{ id: "h", type: "hero-slider", props: {} }] }, publish: true });
    assert.equal(r.status, 201);
    const p = await admin.post("pages.publish", { id: r.page.id });
    assert.equal(p.page.kind, "core");
    assert.equal((await admin.post("pages.delete", { id: r.page.id })).status, 200);
  });

  // --- blog ("Latest Activity") ---
  const feed = async () => (await fetch(`${BASE}/content/site.php`)).json();
  const publicPost = (slug) => fetch(`${BASE}/content/post.php?slug=${slug}`);
  let cats, postId, postVersion;
  await t("the blog starts with the standard categories", async () => {
    const r = await admin.get("posts.list");
    assert.equal(r.status, 200);
    cats = r.categories;
    assert.deepEqual(cats.map((c) => c.slug).slice(0, 3), ["relief", "impact", "health"]);
    assert.deepEqual((await feed()).posts, []);
  });
  await t("a new post is a draft: cleaned, given an address, and not on the site", async () => {
    const r = await admin.post("posts.save", {
      title: "Winter Relief Reaches Muzaffarabad!",
      body: '<h2 onclick="x()">On the ground</h2><p>Blankets<script>alert(1)</script> for 300 families. <a href="javascript:x()">bad</a></p>'
        + '<figure><img src="/uploads/2026/12/a.jpg" alt="Packs" onerror="alert(1)"><figcaption>Packing day</figcaption></figure>'
        + '<img src="javascript:alert(1)"><img src="http://insecure.example/x.jpg"><iframe src="https://evil.example"></iframe>',
      categoryId: cats[0].id, tags: ["Winter", "winter", " Kashmir ", "<b>x</b>"], status: "draft",
    });
    assert.equal(r.status, 201);
    postId = r.post.id;
    postVersion = r.post.version;
    assert.equal(r.post.slug, "winter-relief-reaches-muzaffarabad");
    assert.equal(r.post.status, "draft");
    assert.equal(r.post.author, "Dev Admin");
    assert.deepEqual(r.post.tags, ["Winter", "Kashmir", "bx/b"]);
    assert.equal(r.post.body, '<h2>On the ground</h2><p>Blankets for 300 families. <a>bad</a></p><figure><img src="/uploads/2026/12/a.jpg" alt="Packs" loading="lazy"><figcaption>Packing day</figcaption></figure>');
    assert.deepEqual((await feed()).posts, []);
    assert.equal((await publicPost(r.post.slug)).status, 404);
  });
  await t("publishing puts the post in the site feed and serves its text", async () => {
    const r = await admin.post("posts.save", { id: postId, version: postVersion, title: "Winter Relief Reaches Muzaffarabad!", slug: "winter-relief-reaches-muzaffarabad", body: "<p>Blankets for 300 families in the cold.</p>", categoryId: cats[0].id, status: "published", featured: true });
    assert.equal(r.status, 200);
    assert.equal(r.post.status, "published");
    postVersion = r.post.version;
    const f = await feed();
    assert.equal(f.posts.length, 1);
    assert.equal(f.posts[0].category, "relief");
    assert.equal(f.posts[0].excerpt, "Blankets for 300 families in the cold.", "the excerpt falls back to the opening words");
    assert.equal(f.posts[0].body, undefined, "the list carries no post text");
    assert.equal(f.categories.find((c) => c.slug === "relief").count, 1);
    const one = await (await publicPost("winter-relief-reaches-muzaffarabad")).json();
    assert.equal(one.post.body, "<p>Blankets for 300 families in the cold.</p>");
    assert.equal(one.post.readMinutes, 1);
  });
  await t("a post with a future date is scheduled and stays off the site until then", async () => {
    const later = new Date(Date.now() + 3 * 86400000).toISOString();
    const r = await admin.post("posts.save", { title: "Ramadan packs", body: "<p>Coming soon.</p>", status: "published", publishAt: later });
    assert.equal(r.post.status, "scheduled");
    assert.equal((await feed()).posts.length, 1);
    assert.equal((await publicPost(r.post.slug)).status, 404);
    // older and newer links skip it
    const one = await (await publicPost("winter-relief-reaches-muzaffarabad")).json();
    assert.equal(one.post.newer, null);
  });
  await t("posts refuse stale versions, taken or bad addresses and unknown categories", async () => {
    assert.equal((await admin.post("posts.save", { id: postId, version: postVersion - 1, title: "X post", body: "<p>x</p>" })).status, 409);
    assert.equal((await admin.post("posts.save", { title: "Another", slug: "winter-relief-reaches-muzaffarabad", body: "<p>x</p>" })).status, 422);
    assert.equal((await admin.post("posts.save", { title: "Another", slug: "Bad Slug!", body: "<p>x</p>" })).status, 422);
    assert.equal((await admin.post("posts.save", { title: "Another", categoryId: 99999, body: "<p>x</p>" })).status, 422);
    assert.equal((await admin.post("posts.save", { title: "Empty", body: "<p> </p>", status: "published" })).status, 422);
    // lines typed as <div> stay paragraphs; a list wrapped in <p> is unwrapped
    const divs = await admin.post("posts.save", { title: "Div lines", body: "<div>One</div><div>Two <b>bold</b></div><p><ul><li>a</li></ul></p>" });
    assert.equal(divs.post.body, "<p>One</p><p>Two <b>bold</b></p><ul><li>a</li></ul>");
    const same = await admin.post("posts.save", { title: "Winter Relief Reaches Muzaffarabad!", body: "<p>x</p>" });
    assert.equal(same.post.slug, "winter-relief-reaches-muzaffarabad-2", "a title already in use gets a numbered address");
  });
  await t("every save keeps the earlier version; those load into the editor, not over the post", async () => {
    const revs = await admin.get(`revisions&kind=post&ref=${postId}`);
    assert.equal(revs.revisions.length, 1);
    const rev = await admin.get(`revision&id=${revs.revisions[0].id}`);
    assert.match(rev.revision.data.body, /On the ground/);
    assert.equal((await admin.post("revision.restore", { id: revs.revisions[0].id })).status, 422);
  });
  await t("the trash takes a post off the site; restoring brings it back as a draft", async () => {
    assert.equal((await admin.post("posts.delete", { id: postId })).status, 422, "only from the trash");
    assert.equal((await admin.post("posts.trash", { id: postId })).status, 200);
    assert.equal((await feed()).posts.length, 0);
    const back = await admin.post("posts.restore", { id: postId });
    assert.equal(back.post.status, "draft");
    assert.equal((await feed()).posts.length, 0);
  });
  await t("categories are added, renamed and deleted (their posts stay)", async () => {
    const c = await admin.post("categories.save", { name: "Ramadan 2027" });
    assert.equal(c.status, 200);
    assert.equal(c.category.slug, "ramadan-2027");
    assert.equal((await admin.post("categories.save", { name: "ramadan 2027" })).status, 422, "names are unique");
    const p = await admin.post("posts.save", { title: "Iftar drive", body: "<p>Meals.</p>", categoryId: c.category.id, status: "published" });
    assert.equal((await admin.post("categories.delete", { id: c.category.id })).status, 200);
    const after = await admin.get(`posts.get&id=${p.post.id}`);
    assert.equal(after.post.categoryId, null);
    assert.equal(after.post.status, "published");
  });
  await t("posts and duplicates: a copy is a draft with its own address", async () => {
    const d = await admin.post("posts.duplicate", { id: postId });
    assert.equal(d.status, 201);
    assert.equal(d.post.status, "draft");
    assert.equal(d.post.slug, "winter-relief-reaches-muzaffarabad-copy");
  });
  await t("the blog cannot be read or changed without signing in", async () => {
    const anon = new Cms();
    await anon.boot();
    assert.equal((await anon.get("posts.list")).status, 401);
    assert.equal((await anon.post("posts.save", { title: "Spam", body: "<p>x</p>", status: "published" })).status, 401);
    assert.equal((await publicPost("../etc/passwd")).status, 404);
  });

  await t("photos are uploaded, re-encoded and stored with a safe name", async () => {
    const r = await admin.upload(PNG_1PX, "My Photo (1).PNG", "image/png");
    assert.equal(r.status, 201);
    assert.match(r.media.url, /^\/uploads\/\d{4}\/\d{2}\/my-photo-1-[a-f0-9]{6}\.png$/);
    assert.ok(fs.existsSync(path.join(data, "uploads", r.media.url.replace("/uploads/", ""))));
    assert.ok(fs.existsSync(path.join(data, "uploads", ".htaccess")));
    const list = await admin.get("media.list");
    assert.equal(list.total, 1);
    assert.equal((await admin.post("media.delete", { id: r.media.id })).status, 200);
  });
  await t("scripts and fake images are refused", async () => {
    assert.equal((await admin.upload(Buffer.from("<?php system($_GET['c']); ?>"), "shell.php", "image/png")).status, 422);
    assert.equal((await admin.upload(Buffer.from("GIF89a<?php echo 1; ?>"), "x.gif", "image/gif")).status, 422);
    assert.equal((await admin.upload(Buffer.from('<svg onload="alert(1)"/>'), "x.svg", "image/svg+xml")).status, 422);
  });

  let editorPw;
  const editor = new Cms();
  await t("administrators create staff accounts with a one-time password", async () => {
    const r = await admin.post("users.create", { username: "sana", name: "Sana", role: "editor" });
    assert.equal(r.status, 201);
    editorPw = r.password;
    assert.ok(editorPw.length >= 20);
    await editor.boot();
    assert.equal((await editor.login("sana", editorPw)).status, 200);
  });
  await t("editors manage content but not donations or staff", async () => {
    assert.equal((await editor.get("content.get")).status, 200);
    assert.equal((await editor.get("donations.list")).status, 403);
    assert.equal((await editor.get("users.list")).status, 403);
    assert.equal((await editor.post("users.create", { username: "evil", name: "Evil", role: "admin" })).status, 403);
  });
  await t("editors write and publish blog posts", async () => {
    const r = await editor.post("posts.save", { title: "Editor story", body: "<p>From the field.</p>", status: "published" });
    assert.equal(r.status, 201);
    assert.equal(r.post.author, "Sana");
    assert.equal((await editor.post("posts.trash", { id: r.post.id })).status, 200);
  });
  await t("weak staff passwords are refused", async () => {
    for (const pw of ["short1A!", "alllowercaseletters", "sana-Password-123"]) {
      assert.equal((await editor.post("password", { current: editorPw, password: pw })).status, 422, pw);
    }
  });
  await t("five wrong passwords lock the account, even against the right one", async () => {
    const c = new Cms(); await c.boot();
    for (let i = 0; i < 5; i++) await c.login("sana", `wrong-${i}`);
    assert.equal((await c.login("sana", editorPw)).status, 429);
    const list = await admin.get("users.list");
    assert.equal(list.users.find((u) => u.username === "sana").locked, true);
    await admin.post("users.unlock", { id: list.users.find((u) => u.username === "sana").id });
    assert.equal((await c.login("sana", editorPw)).status, 200);
  });
  await t("changing a password signs out the person's other sessions", async () => {
    const other = new Cms(); await other.boot();
    await other.login("sana", editorPw);
    const r = await editor.post("password", { current: editorPw, password: "Fresh-Editor-Pass-9" });
    assert.equal(r.status, 200);
    assert.equal(r.warnings.some((w) => w.id === "password"), false);
    assert.equal((await other.get("content.get")).status, 401);
    assert.equal((await editor.get("content.get")).status, 200, "this session stays signed in");
  });
  await t("two-step sign-in asks for a code from the authenticator app", async () => {
    const setup = await editor.post("totp.setup");
    assert.match(setup.uri, /^otpauth:\/\/totp\//);
    assert.equal((await editor.post("totp.enable", { code: "000000" })).status, 422);
    assert.equal((await editor.post("totp.enable", { code: totp(setup.secret) })).status, 200);
    const c = new Cms(); await c.boot();
    const first = await c.login("sana", "Fresh-Editor-Pass-9");
    assert.equal(first.needCode, true);
    assert.equal(first.staff, undefined);
    assert.equal((await c.login("sana", "Fresh-Editor-Pass-9", "123456")).status, 401);
    const ok = await c.login("sana", "Fresh-Editor-Pass-9", totp(setup.secret, 1));
    assert.equal(ok.status, 200);
  });
  await t("an administrator can reset a password and clear two-step sign-in", async () => {
    const list = await admin.get("users.list");
    const sana = list.users.find((u) => u.username === "sana");
    const r = await admin.post("users.reset", { id: sana.id, clearTotp: true });
    assert.equal(r.user.totp, false);
    assert.equal((await editor.get("content.get")).status, 401, "the old session ends");
    const c = new Cms(); await c.boot();
    assert.equal((await c.login("sana", r.password)).status, 200);
  });
  await t("the last administrator cannot be removed", async () => {
    const me = (await admin.boot()).staff;
    assert.equal((await admin.post("users.update", { id: me.id, role: "editor" })).status, 422);
    assert.equal((await admin.post("users.delete", { id: me.id })).status, 422);
  });
  await t("every change is in the activity log", async () => {
    const r = await admin.get("activity");
    const actions = r.entries.map((e) => e.action);
    for (const a of ["login", "login.failed", "login.locked", "content.save", "page.publish", "media.upload", "staff.create", "password.change", "totp.enable", "staff.reset"]) {
      assert.ok(actions.includes(a), a);
    }
  });
  await t("staff can download a donor's receipt", async () => {
    const r = await admin.get(`donations.pdf&id=${aminaPledge.id}`, { raw: true });
    assert.equal(r.status, 200);
    assert.equal(r.headers.get("content-type"), "application/pdf");
  });
  await t("signing out ends the CMS session", async () => {
    await admin.post("logout");
    assert.equal((await admin.get("dashboard")).status, 401);
  });

  if (serverErr.match(/PHP (Fatal|Warning|Notice|Deprecated)/)) {
    console.log("  ✗ PHP reported problems:\n" + serverErr.split("\n").filter((l) => /PHP (Fatal|Warning|Notice|Deprecated)/.test(l)).join("\n"));
    process.exitCode = 1;
  }
  console.log("\nCard payments (pretend gateway)");
  const donor = new Client(); await donor.boot();
  const give = (amount) => donor.post("/donations/create.php", form({ ...pledge, amount, name: "Card Donor", email: "card@example.com" }));
  const tokenOf = (url) => new URL(url).pathname.split("/").pop();
  let paid;
  await t("a card donation gets a bank page address with a private token", async () => {
    const r = await give(5000);
    assert.equal(r.status, 201);
    assert.match(r.payment.url, /\/donate\/confirm\/AKT-[A-Z0-9-]+\/[a-f0-9]{48}$/);
    assert.match(r.payment.token, /^[a-f0-9]{48}$/);
    assert.equal(r.donation.status, "pledged", "nothing is received until the bank says so");
    paid = r;
  });
  await t("payment results need the right token and reference", async () => {
    const wrong = { ref: paid.donation.ref, t: "0".repeat(48), action: "status" };
    assert.equal((await donor.post("/donations/payment.php", wrong)).status, 404);
    const other = { ref: "AKT-000000-AAAA", t: tokenOf(paid.payment.url), action: "status" };
    assert.equal((await donor.post("/donations/payment.php", other)).status, 404);
    assert.equal((await donor.post("/donations/payment.php", wrong, { csrf: false })).status, 419);
  });
  await t("a payment the bank confirms is marked received with one receipt", async () => {
    const ask = { ref: paid.donation.ref, t: tokenOf(paid.payment.url), action: "status" };
    const one = await donor.post("/donations/payment.php", ask);
    assert.equal(one.state, "paid");
    assert.match(one.receiptNo, /^AKT-R-\d{4}-\d{5}$/);
    assert.equal(one.email, undefined, "no personal details are returned");
    const two = await donor.post("/donations/payment.php", { ...ask, action: "retry" });
    assert.equal(two.receiptNo, one.receiptNo);
    assert.equal(two.payUrl, null, "a paid donation cannot be charged again");
    const mails = fs.readFileSync(mailLog, "utf8").split(`Subject: Receipt ${one.receiptNo}`).length - 1;
    assert.equal(mails, 1);
  });
  await t("a declined card stays unpaid and can be tried again", async () => {
    const r = await give(5001);
    const ask = { ref: r.donation.ref, t: tokenOf(r.payment.url) };
    assert.equal((await donor.post("/donations/payment.php", { ...ask, action: "status" })).state, "declined");
    const again = await donor.post("/donations/payment.php", { ...ask, action: "retry" });
    assert.ok(again.payUrl);
    assert.notEqual(again.token, r.payment.token);
    assert.equal(again.receiptNo, null);
  });
  await t("an unconfirmed payment stays pending", async () => {
    const r = await give(5002);
    const s = await donor.post("/donations/payment.php", { ref: r.donation.ref, t: tokenOf(r.payment.url), action: "status" });
    assert.equal(s.state, "pending");
    assert.equal(s.receiptNo, null);
  });

  await t("the CMS shows every bank attempt with what the bank reported", async () => {
    await admin.login("admin", "dev-admin-pass-1");
    const list = await admin.get(`donations.list&q=${paid.donation.ref}`);
    const row = list.donations.find((d) => d.ref === paid.donation.ref);
    assert.equal(row.payments.length, 1);
    assert.equal(row.payments[0].orderNo, `${paid.donation.ref}-1`);
    assert.equal(row.payments[0].status, "paid");
    assert.equal(row.payments[0].bankStatus, 2);
    assert.equal(row.payments[0].card, "400001**0050");
  });

  console.log("\nHardening");
  await t("changes sent from another website are refused", async () => {
    const res = await fetch(BASE + "/forms/contact.php", { method: "POST", headers: { "Sec-Fetch-Site": "cross-site", "Content-Type": "application/json", Cookie: donor.cookie, "X-CSRF-Token": donor.csrf }, body: "{}" });
    assert.equal(res.status, 403);
  });
  await t("API answers carry a locked-down content policy", async () => {
    const res = await fetch(BASE + "/auth/me.php");
    assert.match(res.headers.get("content-security-policy"), /default-src 'none'/);
  });
  await t("web addresses are refused in names (no spam through our emails)", async () => {
    const c = new Client(); await c.boot();
    const r = await c.post("/auth/register.php", form({ name: "Win a prize http://spam.example", email: "x@example.com", password: "s3cure-pass", acceptTerms: true }));
    assert.equal(r.status, 422);
    assert.equal(r.field, "name");
  });
  await t("changing the password signs out every other device", async () => {
    const mail = "two@example.com";
    const first = new Client(); await first.boot();
    await first.post("/auth/register.php", form({ name: "Two Devices", email: mail, password: "s3cure-pass", acceptTerms: true }));
    const second = new Client(); await second.boot();
    await second.post("/auth/login.php", { email: mail, password: "s3cure-pass" });
    assert.ok((await second.boot()).user);
    assert.equal((await first.post("/account/password.php", { current: "s3cure-pass", password: "n3wer-passw0rd" })).status, 200);
    assert.ok((await first.boot()).user, "the device that changed it stays signed in");
    assert.equal((await second.boot()).user, null);
  });
  console.log(process.exitCode ? "\nAPI TESTS FAILED" : `\nALL ${passed} API TESTS PASSED`);
  console.log(`PDFs written to ${data}`);
} finally {
  server.kill();
}

// Google token rules (no network needed)
try {
  const out = execFileSync("php", [...phpArgs(), "scripts/test-google.php"]).toString();
  console.log("\nGoogle sign-in\n" + out.trimEnd());
} catch (e) {
  console.log(e.stdout?.toString() || e.message);
  process.exitCode = 1;
}
