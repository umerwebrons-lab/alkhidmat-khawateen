// node scripts/test-zakat.mjs : checks the Zakat rules in src/lib/zakat.js with hand-worked cases.
import assert from "node:assert/strict";
import { calcZakat, TOLA_G, NISAB_G, NISAB_TOLA } from "../src/lib/zakat.js";

const rates = { unit: "tola", goldRate: 250000, silverRate: 2500 }; // example rates, PKR per tola
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log("  ✓", name); };

console.log("Zakat calculator");

t("nisab weights agree: 7.5 tola gold = 87.48 g, 52.5 tola silver = 612.36 g", () => {
  assert.ok(Math.abs(NISAB_TOLA.gold * TOLA_G - NISAB_G.gold) < 1e-9);
  assert.ok(Math.abs(NISAB_TOLA.silver * TOLA_G - NISAB_G.silver) < 1e-9);
});

t("cash above the silver nisab: 2.5% of the whole amount", () => {
  const r = calcZakat({ ...rates, assets: { cash: 200000 }, hawl: true });
  assert.equal(r.basis, "silver");
  assert.equal(Math.round(r.nisab), 131250); // 52.5 x 2,500
  assert.equal(r.due, 5000);
  assert.equal(r.payableNow, true);
});

t("cash just below the silver nisab: nothing due", () => {
  const r = calcZakat({ ...rates, assets: { cash: 131249 } });
  assert.equal(r.meets, false);
  assert.equal(r.due, 0);
});

t("exactly at the nisab: Zakat is due", () => {
  const r = calcZakat({ ...rates, assets: { cash: 131250 } });
  assert.equal(r.due, Math.ceil(131250 * 0.025)); // 3,282 (3,281.25 rounded up)
});

t("only gold, 5 tola: gold nisab (7.5 tola) applies, nothing due", () => {
  const r = calcZakat({ ...rates, gold: [{ weight: 5, karat: 24 }] });
  assert.equal(r.onlyGold, true);
  assert.equal(r.basis, "gold");
  assert.equal(Math.round(r.goldValue), 1250000);
  assert.equal(r.due, 0);
});

t("5 tola gold plus some cash: wealth is mixed, silver nisab, Zakat due", () => {
  const r = calcZakat({ ...rates, gold: [{ weight: 5, karat: 24 }], assets: { cash: 10000 } });
  assert.equal(r.basis, "silver");
  assert.equal(r.due, 31500); // (1,250,000 + 10,000) x 2.5%
});

t("22 karat jewellery counts only its gold content", () => {
  const r = calcZakat({ ...rates, gold: [{ weight: 10, karat: 22 }] });
  assert.equal(Math.round(r.goldValue), 2291667); // 10 x 22/24 x 250,000
  assert.equal(r.basis, "gold");
  assert.equal(r.due, Math.ceil((10 * 22 / 24) * 250000 * 0.025)); // 57,292
});

t("debts due now are subtracted before checking the nisab", () => {
  const r = calcZakat({ ...rates, assets: { cash: 300000 }, liabilities: { debts: 250000 } });
  assert.equal(r.net, 50000);
  assert.equal(r.due, 0);
  const r2 = calcZakat({ ...rates, assets: { cash: 300000, bank: 100000 }, liabilities: { debts: 100000, bills: 20000 } });
  assert.equal(r2.net, 280000);
  assert.equal(r2.due, 7000);
});

t("debts larger than assets never give a negative result", () => {
  const r = calcZakat({ ...rates, assets: { cash: 10000 }, liabilities: { debts: 90000 } });
  assert.equal(r.net, 0);
  assert.equal(r.due, 0);
});

t("grams and tola give the same answer", () => {
  const a = calcZakat({ ...rates, gold: [{ weight: 10, karat: 21 }], silverWeight: 20, assets: { cash: 5000 } });
  const b = calcZakat({
    unit: "gram", goldRate: 250000 / TOLA_G, silverRate: 2500 / TOLA_G,
    gold: [{ weight: 10 * TOLA_G, karat: 21 }], silverWeight: 20 * TOLA_G, assets: { cash: 5000 },
  });
  assert.equal(a.due, b.due);
});

t("a lunar year not yet complete: amount shown but not payable yet", () => {
  const r = calcZakat({ ...rates, assets: { cash: 200000 }, hawl: false });
  assert.equal(r.due, 5000);
  assert.equal(r.payableNow, false);
});

t("missing rates are reported instead of a wrong answer", () => {
  const r = calcZakat({ unit: "tola", gold: [{ weight: 8, karat: 24 }], assets: { cash: 1000 } });
  assert.deepEqual(r.missing.sort(), ["gold", "silver"]);
  assert.equal(r.ready, false);
  assert.equal(r.due, 0);
});

t("a chosen gold standard overrides the automatic choice", () => {
  const r = calcZakat({ ...rates, assets: { cash: 1000000 }, standard: "gold" });
  assert.equal(r.basis, "gold");
  assert.equal(r.due, 0); // 1,000,000 < 7.5 x 250,000
});

t("bad input (letters, negatives) is treated as zero", () => {
  const r = calcZakat({ ...rates, assets: { cash: "abc", bank: -500, investments: "200000" } });
  assert.equal(r.assets, 200000);
  assert.equal(r.due, 5000);
});

t("the worked example on the page (Amina) matches: PKR 31,896", () => {
  const r = calcZakat({ ...rates, gold: [{ weight: 5, karat: 22 }], assets: { bank: 150000 }, liabilities: { bills: 20000 }, hawl: true });
  assert.equal(Math.round(r.goldValue), 1145833);
  assert.equal(Math.round(r.net), 1275833);
  assert.equal(Math.round(r.nisab), 131250);
  assert.equal(r.due, 31896);
});

console.log(`\nALL ${passed} ZAKAT TESTS PASSED`);
