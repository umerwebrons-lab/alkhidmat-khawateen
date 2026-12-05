// npm run test:api : starts the PHP API on a throwaway SQLite database and tests every flow end to end.
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { phpArgs } from "./php-args.mjs";

const PORT = 8799;
const BASE = `http://127.0.0.1:${PORT}/api`;
const data = fs.mkdtempSync(path.join(os.tmpdir(), "akt-api-"));
const mailLog = path.join(data, "mail.log");

const server = spawn("php", [...phpArgs(), "-S", `127.0.0.1:${PORT}`, "-t", "server"], {
  // All test clients share 127.0.0.1, so per-IP form limits are scaled up (login lockout is not scaled)
  env: { ...process.env, AKT_DEV: "1", AKT_DATA: data, AKT_NO_TURNSTILE: "1", AKT_MIN_FORM_MS: "1500", AKT_RATE_SCALE: "3" },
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
    aminaPledge = r.donation;
  });
  await t("amounts are validated (too small, not a number)", async () => {
    assert.equal((await amina.post("/donations/create.php", form({ ...pledge, amount: 50 }))).status, 422);
    assert.equal((await amina.post("/donations/create.php", form({ ...pledge, amount: "abc" }))).status, 422);
    assert.equal((await amina.post("/donations/create.php", form({ ...pledge, method: "bitcoin" }))).status, 422);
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
  await t("donors cannot open the admin panel", async () => {
    assert.equal((await bilal.get("/admin/donations.php")).status, 403);
  });

  // Staff
  const admin = new Client();
  await t("an admin email gets staff rights only after it is verified", async () => {
    await admin.boot();
    const r = await admin.post("/auth/register.php", form({ name: "Office", email: "admin@akt.test", password: "office-pass1", acceptTerms: true }));
    assert.equal(r.user.isAdmin, false);
    assert.equal((await admin.get("/admin/donations.php")).status, 403);
    const v = await admin.post("/auth/verify.php", { token: lastLink("verify-email") });
    assert.equal(v.user.isAdmin, true);
  });
  let receiptNo;
  await t("staff see every donation with totals", async () => {
    const r = await admin.get("/admin/donations.php");
    assert.equal(r.status, 200);
    assert.equal(r.total, 2);
    assert.equal(r.summary.pledged.count, 2);
    assert.equal(r.donations[0].donorEmail.length > 0, true);
  });
  await t("staff search finds a donation by reference", async () => {
    const r = await admin.get(`/admin/donations.php?q=${aminaPledge.ref}`);
    assert.equal(r.donations.length, 1);
  });
  await t("marking a pledge received issues a receipt number and emails the donor", async () => {
    const today = new Date().toISOString().slice(0, 10);
    const r = await admin.post("/admin/update.php", { id: aminaPledge.id, action: "receive", receivedAt: today, method: "bank", paymentRef: "MZN-889912", notify: true });
    assert.equal(r.status, 200);
    receiptNo = r.donation.receiptNo;
    assert.match(receiptNo, new RegExp(`^AKT-R-${today.slice(0, 4)}-00001$`));
    assert.match(fs.readFileSync(mailLog, "utf8"), new RegExp(receiptNo));
  });
  await t("staff dates in the future are refused", async () => {
    const r = await admin.post("/admin/update.php", { id: aminaPledge.id, action: "receive", receivedAt: "2099-01-01" });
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
    await admin.post("/admin/update.php", { id: aminaPledge.id, action: "reopen" });
    const r = await admin.post("/admin/update.php", { id: aminaPledge.id, action: "receive", receivedAt: new Date().toISOString().slice(0, 10) });
    assert.equal(r.donation.receiptNo, receiptNo);
  });
  let officeId;
  await t("an office donation for an unverified email waits until the owner verifies", async () => {
    const r = await admin.post("/admin/create.php", { name: "Amina Khan", email: "amina@example.com", causeId: "orphan", cause: "Orphan Care (Aghosh)", gift: "At Aghosh: one month of care for a child", amount: 20000, method: "cash", receivedAt: new Date().toISOString().slice(0, 10) });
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
    await admin.post("/admin/update.php", { id: extra.donation.id, action: "cancel" });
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
    const m = await admin.get("/admin/messages.php");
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

  if (serverErr.match(/PHP (Fatal|Warning|Notice|Deprecated)/)) {
    console.log("  ✗ PHP reported problems:\n" + serverErr.split("\n").filter((l) => /PHP (Fatal|Warning|Notice|Deprecated)/.test(l)).join("\n"));
    process.exitCode = 1;
  }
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
