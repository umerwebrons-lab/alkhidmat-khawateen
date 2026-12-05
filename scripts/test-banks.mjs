// node scripts/test-banks.mjs : guards the published bank details against copying mistakes.
// Every IBAN must pass the international mod-97 check, be 24 characters (Pakistan), and end
// with its account number.
import assert from "node:assert/strict";
import { bankDetails } from "../src/data/content.js";

const mod97 = (iban) => {
  const s = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let r = 0;
  for (const d of s) r = (r * 10 + Number(d)) % 97;
  return r;
};

console.log("Bank details");
for (const b of bankDetails) {
  const iban = b.iban.replace(/\s/g, "");
  assert.equal(iban.length, 24, `${b.bank} ${b.city}: IBAN length`);
  assert.equal(mod97(iban), 1, `${b.bank} ${b.city}: IBAN checksum fails`);
  assert.ok(iban.endsWith(b.account.replace(/\D/g, "")), `${b.bank} ${b.city}: IBAN does not contain account ${b.account}`);
  console.log(`  ✓ ${b.city.padEnd(11)} ${b.bank.padEnd(26)} ${iban}`);
}
console.log(`\nALL ${bankDetails.length} IBANS VALID`);
