// Zakat on wealth (Zakat al-Mal), following the rules most widely used in Pakistan (Hanafi fiqh).
// Pure functions, no prices built in: the visitor enters today's market rates.
//
// - Nisab: 7.5 tola (87.48 g) of gold or 52.5 tola (612.36 g) of silver. 1 tola = 11.664 g.
// - Someone who owns ONLY gold (no cash, silver, shares, trade goods...) uses the gold nisab.
//   Once wealth is mixed, all zakatable items are added up by value and compared with the silver
//   nisab, the lower threshold, which favours the poor. The visitor can override this choice.
// - Only gold content counts: 22 karat jewellery is 22/24 gold. Hanafi fiqh includes jewellery worn
//   personally.
// - Debts due now are subtracted. If net wealth is at or above the nisab, 2.5% of the WHOLE net
//   amount is due (not only of the part above the nisab).
// - Zakat becomes due once the wealth has stayed at or above the nisab for one lunar (Hijri) year.

export const TOLA_G = 11.664;
export const NISAB_TOLA = { gold: 7.5, silver: 52.5 };
export const NISAB_G = { gold: 87.48, silver: 612.36 };
export const RATE = 0.025;
export const KARATS = [24, 22, 21, 18];

export const ASSET_FIELDS = [
  ["cash", "Cash at home and in your wallet", "Include savings kept for any purpose, Hajj or a wedding included."],
  ["bank", "Bank and mobile wallet balances", "Current, savings and fixed-deposit accounts, JazzCash and EasyPaisa. Count the money you put in. Interest (riba) earned is not yours to keep: give it away separately, and not as Zakat."],
  ["foreign", "Foreign currency (PKR value)", "Dollars, riyals and other currency at today's exchange rate."],
  ["investments", "Shares, mutual funds and savings certificates", "Market value today. Include prize bonds and National Savings certificates at their face value."],
  ["business", "Business stock and goods for sale", "Value of stock at today's sale price, plus business cash. Not machinery, shop or vehicles you use."],
  ["receivables", "Money owed to you that you expect back", "Loans given to others, unpaid invoices, committee (BC) money you have paid in so far."],
  ["other", "Other zakatable wealth", "For example a plot or house bought to resell for profit (current value)."],
];

export const DEBT_FIELDS = [
  ["debts", "Debts and loan instalments due now", "Money you must repay now, such as personal loans or credit card dues. For a long loan, include only the instalments currently due, not the whole balance."],
  ["bills", "Unpaid bills, rent, wages and taxes", "Bills and salaries already due on your Zakat date."],
];

const n = (v) => Math.max(Number(v) || 0, 0);

/** Per-gram price from a rate quoted per tola or per gram. */
export const perGram = (rate, unit) => n(rate) / (unit === "tola" ? TOLA_G : 1);

/**
 * input = {
 *   unit: "tola" | "gram",            // unit for weights AND rates
 *   goldRate, silverRate,             // today's 24k gold / silver price per unit (PKR)
 *   gold: [{ weight, karat }],        // gold items
 *   silverWeight,
 *   assets: { cash, bank, ... },      // PKR values (ASSET_FIELDS keys)
 *   liabilities: { debts, bills },    // PKR values (DEBT_FIELDS keys)
 *   standard: "auto" | "silver" | "gold",
 *   hawl: boolean,                    // held at or above nisab for a full lunar year
 * }
 */
export function calcZakat(input) {
  const unit = input.unit === "gram" ? "gram" : "tola";
  const toGrams = (w) => n(w) * (unit === "tola" ? TOLA_G : 1);
  const goldG = perGram(input.goldRate, unit);
  const silverG = perGram(input.silverRate, unit);

  const pureGoldGrams = (input.gold || []).reduce((t, g) => t + toGrams(g.weight) * (n(g.karat || 24) / 24), 0);
  const silverGrams = toGrams(input.silverWeight);
  const goldValue = pureGoldGrams * goldG;
  const silverValue = silverGrams * silverG;
  const otherAssets = Object.values(input.assets || {}).reduce((t, v) => t + n(v), 0);
  const liabilities = Object.values(input.liabilities || {}).reduce((t, v) => t + n(v), 0);

  const onlyGold = pureGoldGrams > 0 && silverGrams === 0 && otherAssets === 0;
  const basis = input.standard === "gold" || input.standard === "silver" ? input.standard : onlyGold ? "gold" : "silver";

  // Rates still needed before the result can be trusted
  const missing = [];
  if (pureGoldGrams > 0 && !goldG) missing.push("gold");
  if (silverGrams > 0 && !silverG) missing.push("silver");
  if (!(basis === "gold" ? goldG : silverG) && !missing.includes(basis)) missing.push(basis);

  const assets = goldValue + silverValue + otherAssets;
  const net = Math.max(assets - liabilities, 0);
  const nisab = NISAB_G[basis] * (basis === "gold" ? goldG : silverG);
  const ready = missing.length === 0 && assets > 0;
  const meets = ready && nisab > 0 && net + 0.5 >= nisab; // half-rupee tolerance for rounding
  // Rounded up to the next rupee so nothing owed is left out
  const due = meets ? Math.ceil(net * RATE) : 0;

  return {
    unit, basis, onlyGold, missing, ready, meets,
    pureGoldGrams, goldValue, silverValue, otherAssets,
    assets, liabilities, net, nisab, due,
    payableNow: meets && !!input.hawl,
  };
}
