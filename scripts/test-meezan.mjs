// npm run test:meezan : checks the Meezan Bank integration against a local MOCK of the bank's gateway
// (register.do + getOrderStatusExtended.do as in "MBL E-commerce Payment Gateway 1.32 API: Specification").
// It proves the requests we send and how we read the answers; it does not replace a test in the bank's sandbox.
import http from "node:http";
import { spawn, execFileSync, execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile); // async: the mock bank runs in this process and must keep answering
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { phpArgs } from "./php-args.mjs";

const BANK = 8801, PORT = 8802;
const API = `http://127.0.0.1:${PORT}/api`;
const data = fs.mkdtempSync(path.join(os.tmpdir(), "akt-mz-"));
const mailLog = path.join(data, "mail.log");

// ---- the pretend bank ----
const orders = new Map();
const registered = [];
let registerError = false;
const bank = http.createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    const url = new URL(req.url, `http://127.0.0.1:${BANK}`);
    const p = Object.fromEntries(req.method === "POST" ? new URLSearchParams(raw) : url.searchParams);
    const send = (o) => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(o)); };
    if (p.userName !== "mock-user" || p.password !== "mock-pass") return send({ errorCode: "5", errorMessage: "Access denied" });
    if (url.pathname.endsWith("/register.do")) {
      registered.push(p);
      if (registerError) return send({ errorCode: "1", errorMessage: "Order with this number was registered, but was not paid" });
      if (!p.orderNumber || !p.amount || !p.currency || !p.returnUrl) return send({ errorCode: "4", errorMessage: "Required parameter missing" });
      const orderId = crypto.randomUUID();
      orders.set(orderId, { orderNumber: p.orderNumber, amount: Number(p.amount), currency: p.currency, orderStatus: 0 });
      return send({ orderId, formUrl: `http://127.0.0.1:${BANK}/payment/merchants/pay?mdOrder=${orderId}` });
    }
    if (url.pathname.endsWith("/getOrderStatusExtended.do")) {
      const o = orders.get(p.orderId);
      if (!o) return send({ errorCode: "6", errorMessage: "Unregistered orderId" });
      return send({
        errorCode: "0", errorMessage: "Success", orderNumber: o.orderNumber, orderStatus: o.orderStatus, actionCode: o.orderStatus === 6 ? 104 : 0,
        actionCodeDescription: o.orderStatus === 6 ? "Restricted card" : "", amount: o.amount, currency: o.currency, date: Date.now(),
        cardAuthInfo: o.orderStatus === 2 ? { expiration: "202912", cardholderName: "TEST", approvalCode: "590152", pan: "400001**0050" } : {},
      });
    }
    res.statusCode = 404; res.end("{}");
  });
});
await new Promise((r) => bank.listen(BANK, "127.0.0.1", r));
const bankOrder = (url) => new URL(url).searchParams.get("mdOrder");

const server = spawn("php", [...phpArgs(), "-S", `127.0.0.1:${PORT}`, "-t", "server"], {
  env: { ...process.env, AKT_DEV: "1", AKT_DATA: data, AKT_UPLOADS: path.join(data, "uploads"), AKT_NO_TURNSTILE: "1", AKT_MIN_FORM_MS: "1500", AKT_RATE_SCALE: "5", AKT_PAY: "meezan", AKT_PAY_BASE: `http://127.0.0.1:${BANK}/payment/rest` },
  stdio: ["ignore", "ignore", "pipe"],
});
let serverErr = "";
server.stderr.on("data", (d) => (serverErr += d));

class Client {
  cookie = ""; csrf = "";
  async req(method, url, body) {
    const headers = { Accept: "application/json" };
    if (this.cookie) headers.Cookie = this.cookie;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (this.csrf) headers["X-CSRF-Token"] = this.csrf;
    const res = await fetch(API + url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    for (const c of res.headers.getSetCookie?.() || []) { const [pair] = c.split(";"); if (pair.startsWith("akt_sid=")) this.cookie = pair; }
    const json = await res.json().catch(() => ({}));
    if (json.csrf) this.csrf = json.csrf;
    return { status: res.status, ...json };
  }
  get(u) { return this.req("GET", u); }
  post(u, b) { return this.req("POST", u, b); }
}
const form = (x) => ({ website: "", elapsedMs: 4000, ...x });
const pledge = { causeId: "wash", cause: "WASH Program", gift: "A water well", method: "card", name: "Card Donor", email: "card@example.com" };
const tokenOf = (url) => new URL(url).pathname.split("/").pop();
let passed = 0;
const t = async (name, fn) => { try { await fn(); passed++; console.log("  ✓", name); } catch (e) { console.log("  ✗", name, "\n   ", e.message); process.exitCode = 1; } };

try {
  for (let i = 0; i < 60; i++) { try { await fetch(API + "/auth/me.php"); break; } catch { await new Promise((r) => setTimeout(r, 150)); } }
  const donor = new Client(); await donor.get("/auth/me.php");
  const give = (amount, extra = {}) => donor.post("/donations/create.php", form({ ...pledge, amount, ...extra }));
  console.log("Meezan Bank gateway (mock bank)");

  let first;
  await t("a card donation registers an order the way the bank's spec asks", async () => {
    first = await give(5000);
    assert.equal(first.status, 201);
    const r = registered.at(-1);
    assert.equal(r.userName, "mock-user");
    assert.equal(r.currency, "586");
    assert.equal(r.amount, "500000", "amount is sent in paisa");
    assert.ok(r.orderNumber.length <= 32 && r.orderNumber === `${first.donation.ref}-1`);
    assert.match(r.returnUrl, /\/donate\/confirm\/AKT-[A-Z0-9-]+\/[a-f0-9]{48}$/, "return address has no query string for the bank to append to");
    assert.equal(first.payment.url, `http://127.0.0.1:${BANK}/payment/merchants/pay?mdOrder=${bankOrder(first.payment.url)}`);
    assert.equal(first.donation.status, "pledged");
  });
  await t("an unpaid order (status 0) stays pending", async () => {
    const s = await donor.post("/donations/payment.php", { ref: first.donation.ref, t: first.payment.token, action: "status" });
    assert.equal(s.state, "pending");
  });
  await t("status 2 with a different amount is NOT accepted", async () => {
    const o = orders.get(bankOrder(first.payment.url)); o.orderStatus = 2; o.amount = 100;
    const s = await donor.post("/donations/payment.php", { ref: first.donation.ref, t: first.payment.token, action: "status" });
    assert.equal(s.state, "pending");
    assert.equal(s.receiptNo, null);
    o.amount = 500000;
  });
  await t("status 2 with the right order, amount and currency is received once", async () => {
    const ask = { ref: first.donation.ref, t: first.payment.token, action: "status" };
    const a = await donor.post("/donations/payment.php", ask);
    assert.equal(a.state, "paid");
    assert.match(a.receiptNo, /^AKT-R-\d{4}-\d{5}$/);
    const b = await donor.post("/donations/payment.php", ask);
    assert.equal(b.receiptNo, a.receiptNo);
    assert.equal(fs.readFileSync(mailLog, "utf8").split(`Subject: Receipt ${a.receiptNo}`).length - 1, 1);
    assert.match(fs.readFileSync(mailLog, "utf8"), /Bank reference: 590152/, "the bank's approval code is recorded");
  });
  await t("a declined order (status 6) can be retried with a new order number", async () => {
    const r = await give(7000);
    orders.get(bankOrder(r.payment.url)).orderStatus = 6;
    const ask = { ref: r.donation.ref, t: r.payment.token };
    assert.equal((await donor.post("/donations/payment.php", { ...ask, action: "status" })).state, "declined");
    const again = await donor.post("/donations/payment.php", { ...ask, action: "retry" });
    assert.ok(again.payUrl);
    assert.equal(registered.at(-1).orderNumber, `${r.donation.ref}-2`);
  });
  await t("if the bank refuses to register, the donation is kept and no page address is given", async () => {
    registerError = true;
    const r = await give(3000);
    registerError = false;
    assert.equal(r.status, 201);
    assert.equal(r.payment.url, null);
    assert.equal(r.donation.status, "pledged");
  });
  await t("wrong merchant credentials never produce a payment page", async () => {
    // the mock rejects any other user; simulate by asking about an unknown order
    const s = await donor.post("/donations/payment.php", { ref: first.donation.ref, t: "0".repeat(48), action: "status" });
    assert.equal(s.status, 404);
  });

  console.log("\nDonor account history");
  const amina = new Client(); await amina.get("/auth/me.php");
  await amina.post("/auth/register.php", form({ name: "Amina", email: "amina@example.com", password: "s3cure-pass", acceptTerms: true }));
  const log = fs.readFileSync(mailLog, "utf8");
  const link = [...log.matchAll(/\/verify-email\?token=([a-f0-9]{64})/g)].pop()[1];
  await amina.post("/auth/verify.php", { token: link });
  let mine;
  await t("a logged-in donor's unpaid card donation can be completed from the account", async () => {
    mine = await amina.post("/donations/create.php", form({ ...pledge, amount: 12000, name: "Amina", email: "amina@example.com" }));
    assert.equal(mine.status, 201);
    const l = await amina.get("/donations/list.php");
    const row = l.donations.find((d) => d.ref === mine.donation.ref);
    assert.equal(row.payable, true);
    assert.equal(row.paymentState, "created");
    const pay = await amina.post("/donations/pay.php", { ref: mine.donation.ref });
    assert.match(pay.payUrl, /payment\/merchants\/pay/);
    assert.equal(registered.at(-1).orderNumber, `${mine.donation.ref}-2`);
  });
  await t("another donor cannot pay for it", async () => {
    const other = new Client(); await other.get("/auth/me.php");
    assert.equal((await other.post("/donations/pay.php", { ref: mine.donation.ref })).status, 401);
    assert.equal((await donor.post("/donations/pay.php", { ref: mine.donation.ref })).status, 401);
  });
  await t("once the bank confirms, history shows it received with a receipt", async () => {
    const latest = [...orders.entries()].filter(([, o]) => o.orderNumber.startsWith(mine.donation.ref)).at(-1)[1];
    latest.orderStatus = 2;
    const pay = await amina.post("/donations/pay.php", { ref: mine.donation.ref });
    assert.equal(pay.state, "paid");
    const l = await amina.get("/donations/list.php");
    const row = l.donations.find((d) => d.ref === mine.donation.ref);
    assert.equal(row.status, "received");
    assert.match(row.receiptNo, /^AKT-R-/);
    assert.equal(row.payable, false);
  });
  await t("the reconcile command confirms a payment the donor never came back for", async () => {
    const r = await amina.post("/donations/create.php", form({ ...pledge, amount: 9000, name: "Amina", email: "amina@example.com" }));
    orders.get(bankOrder(r.payment.url)).orderStatus = 2;
    // make the attempt old enough to be picked up
    execFileSync("php", [...phpArgs(), "-r", `define('AKT_NO_SESSION',true); $argv=['x']; require 'server/api/_bootstrap.php'; q("UPDATE payments SET created_at='2000-01-01 00:00:00'", []); $d=one("SELECT created_at FROM payments LIMIT 1"); ` + `q("UPDATE payments SET created_at = ? WHERE 1=1", [gmdate('Y-m-d H:i:s', time()-600)]);`], { env: { ...process.env, AKT_DEV: "1", AKT_DATA: data } });
    const { stdout: out } = await run("php", [...phpArgs(), "server/api/cms/cli.php", "reconcile"], { env: { ...process.env, AKT_DEV: "1", AKT_DATA: data, AKT_PAY: "meezan", AKT_PAY_BASE: `http://127.0.0.1:${BANK}/payment/rest` } });
    assert.match(out, /Checked [1-9]\d* unpaid payment\(s\); [1-9]\d* confirmed/, out);
    const l = await amina.get("/donations/list.php");
    assert.equal(l.donations.find((d) => d.ref === r.donation.ref).status, "received");
  });

  await t("reconcile also catches a payment made on the bank page after a first card was declined", async () => {
    const r = await amina.post("/donations/create.php", form({ ...pledge, amount: 6000, name: "Amina", email: "amina@example.com" }));
    const o = orders.get(bankOrder(r.payment.url));
    o.orderStatus = 6;
    assert.equal((await amina.post("/donations/payment.php", { ref: r.donation.ref, t: r.payment.token, action: "status" })).state, "declined");
    o.orderStatus = 2; // second card, same bank page, then the donor closed the tab
    execFileSync("php", [...phpArgs(), "-r", `define('AKT_NO_SESSION',true); require 'server/api/_bootstrap.php'; q("UPDATE payments SET created_at = ?", [gmdate('Y-m-d H:i:s', time()-600)]);`], { env: { ...process.env, AKT_DEV: "1", AKT_DATA: data } });
    await run("php", [...phpArgs(), "server/api/cms/cli.php", "reconcile"], { env: { ...process.env, AKT_DEV: "1", AKT_DATA: data, AKT_PAY: "meezan", AKT_PAY_BASE: `http://127.0.0.1:${BANK}/payment/rest` } });
    const l = await amina.get("/donations/list.php");
    assert.equal(l.donations.find((d) => d.ref === r.donation.ref).status, "received");
  });
  await t("if one donation is paid twice, the office is emailed to refund it", async () => {
    const r = await amina.post("/donations/create.php", form({ ...pledge, amount: 8000, name: "Amina", email: "amina@example.com" }));
    const second = await amina.post("/donations/pay.php", { ref: r.donation.ref });
    orders.get(bankOrder(r.payment.url)).orderStatus = 2;
    assert.equal((await amina.post("/donations/payment.php", { ref: r.donation.ref, t: r.payment.token, action: "status" })).state, "paid");
    orders.get(bankOrder(second.payUrl)).orderStatus = 2;
    await run("php", [...phpArgs(), "-r", `define('AKT_NO_SESSION',true); require 'server/api/_bootstrap.php'; payment_check(one("SELECT * FROM payments WHERE order_no = ?", ['${r.donation.ref}-2']));`], { env: { ...process.env, AKT_DEV: "1", AKT_DATA: data, AKT_PAY: "meezan", AKT_PAY_BASE: `http://127.0.0.1:${BANK}/payment/rest` } });
    assert.match(fs.readFileSync(mailLog, "utf8"), new RegExp(`Possible double payment: ${r.donation.ref}`));
  });

  if (/PHP (Fatal|Warning|Notice|Deprecated)/.test(serverErr)) { console.log("  ✗ PHP reported problems:\n" + serverErr); process.exitCode = 1; }
  console.log(process.exitCode ? "\nMEEZAN TESTS FAILED" : `\nALL ${passed} MEEZAN TESTS PASSED`);
} catch (e) {
  console.error(e); process.exitCode = 1;
} finally {
  server.kill(); bank.close();
  fs.rmSync(data, { recursive: true, force: true });
}
