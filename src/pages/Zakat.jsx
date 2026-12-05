import { useState } from "react";
import { Link } from "react-router-dom";
import SectionHeading from "../components/SectionHeading.jsx";
import { calcZakat, ASSET_FIELDS, DEBT_FIELDS, KARATS, NISAB_TOLA, NISAB_G } from "../lib/zakat.js";

const pkr = (v) => `PKR ${Math.round(v).toLocaleString("en-US")}`;
const digits = (v) => v.replace(/[^0-9]/g, "");
const decimal = (v) => v.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1");
const fmtWeight = (grams, unit) =>
  unit === "tola" ? `${(grams / 11.664).toFixed(2)} tola` : `${grams.toFixed(2)} g`;

const howTo = [
  ["Pick your Zakat date", "Use the same Islamic (Hijri) date every year, for example 1st Ramadan. Calculate on that day."],
  ["Enter today's rates", "Today's gold (24 karat) and silver price, per tola or per gram, from your jeweller or the Sarafa rate."],
  ["Add what you own", "Gold, silver, cash, bank balances, investments and business stock. Leave anything that does not apply empty."],
  ["Subtract what you owe now", "Debts and bills due today. The result shows the Zakat due: 2.5% of your net wealth."],
];

const counts = [
  "Gold and silver in any form, jewellery you wear included (Hanafi view)",
  "Cash at home, bank and mobile wallet balances, foreign currency",
  "Shares, mutual funds, prize bonds and savings certificates",
  "Business stock, and money owed to you that you expect back",
  "Property bought to resell for profit",
];
const exempt = [
  "The home you live in, and your furniture and household items",
  "Your car, clothes and other things for personal use",
  "Shop, machinery and tools used to run a business (the stock is counted)",
  "Diamonds, pearls and other gems kept for personal use",
  "Wealth that has not yet been at or above the nisab for a lunar year",
];

const guide = [
  ["What is the nisab?", `The minimum wealth on which Zakat is due: ${NISAB_TOLA.gold} tola (${NISAB_G.gold} g) of gold or ${NISAB_TOLA.silver} tola (${NISAB_G.silver} g) of silver. Below it, no Zakat is due, though Sadaqah is always welcome.`],
  ["Gold or silver nisab: which applies to me?", "If all you own is gold (no cash, silver, savings or stock), the gold nisab applies. If your wealth is mixed, add it all up and compare it with the silver nisab, as most scholars in Pakistan advise, because it is the lower threshold and favours the poor. The calculator chooses this for you; you can change it under step 5."],
  ["What does \"a full lunar year\" mean?", "Zakat becomes due when your wealth has stayed at or above the nisab for one Islamic year (about 354 days). If you were above the nisab on your Zakat date last year and still are today, pay on everything you own today, including money that arrived during the year."],
  ["Is Zakat 2.5% of everything, or only of the amount above the nisab?", "Of everything. Once your net wealth reaches the nisab, 2.5% of the whole net amount is due."],
  ["My jewellery is 22 karat. How do I enter it?", "Enter its weight and choose 22 karat. The calculator counts only the gold content (22/24 of the weight) at today's 24 karat rate. If a jeweller will buy it at a lower rate, you may use that value instead."],
  ["How do I treat a long-term loan or a home loan?", "Subtract only the instalments that are due now (or for the current month), not the whole remaining balance."],
  ["Who can receive my Zakat?", "The eight categories named in the Quran (9:60), including the poor and the needy. Alkhidmat Khawateen keeps Zakat in a separate fund and spends it only on eligible people. Zakat cannot be given to your parents, grandparents, children or spouse."],
];

export default function Zakat() {
  const [unit, setUnit] = useState("tola");
  const [rates, setRates] = useState({ gold: "", silver: "" });
  const [gold, setGold] = useState([{ weight: "", karat: 22 }]);
  const [silverWeight, setSilverWeight] = useState("");
  const [values, setValues] = useState({});
  const [standard, setStandard] = useState("auto");
  const [hawl, setHawl] = useState(true);

  const r = calcZakat({
    unit,
    goldRate: rates.gold,
    silverRate: rates.silver,
    gold,
    silverWeight,
    assets: Object.fromEntries(ASSET_FIELDS.map(([k]) => [k, values[k]])),
    liabilities: Object.fromEntries(DEBT_FIELDS.map(([k]) => [k, values[k]])),
    standard,
    hawl,
  });

  const reset = () => {
    setRates({ gold: "", silver: "" });
    setGold([{ weight: "", karat: 22 }]);
    setSilverWeight("");
    setValues({});
    setStandard("auto");
    setHawl(true);
  };

  const money = ([k, label, hint]) => (
    <div key={k}>
      <label className="label" htmlFor={`z-${k}`}>{label}</label>
      <div className="amount-row">
        <span className="amount-prefix">PKR</span>
        <input
          id={`z-${k}`}
          className="field"
          inputMode="numeric"
          placeholder="0"
          aria-describedby={`z-${k}-hint`}
          value={values[k] || ""}
          onChange={(e) => setValues({ ...values, [k]: digits(e.target.value) })}
        />
      </div>
      <p className="zk-hint" id={`z-${k}-hint`}>{hint}</p>
    </div>
  );

  const status = !r.assets
    ? "Start by entering today's rates and what you own. Every field is optional."
    : r.missing.length
    ? `Enter today's ${r.missing.join(" and ")} rate to finish the calculation.`
    : !r.meets
    ? "Your net wealth is below the nisab, so no Zakat is due this year. Voluntary Sadaqah is always welcome."
    : !hawl
    ? "Your wealth is above the nisab, but Zakat is due only after a full lunar year at that level. Check again on your Zakat date."
    : "Your net wealth is at or above the nisab, so Zakat is due.";

  return (
    <>
      <section className="page-hero">
        <img className="page-hero__photo" src="/images/work/community-services/ramadan.jpg" alt="" />
        <div className="container page-hero__inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> / <span>Zakat Calculator</span>
          </div>
          <h1>Zakat Calculator</h1>
          <p>Work out your Zakat in five short steps. It follows the Hanafi rules most people in Pakistan use, and nothing you type leaves your device.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeading eyebrow="First Time?" title="How the *calculator* works" />
          <ol className="zk-how">
            {howTo.map(([title, text], i) => (
              <li key={title}>
                <span className="zk-how__n">{i + 1}</span>
                <b>{title}</b>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section section--soft">
        <div className="container donate-layout">
          <div className="panel zk">
            <fieldset className="zk-step">
              <legend><span className="zk-step__n">1</span>Today's rates</legend>
              <p className="zk-intro">Rates change daily. Ask your jeweller, or use the Sarafa association rate in today's newspaper. Use the 24 karat gold rate.</p>
              <div className="zk-unit" role="radiogroup" aria-label="Weight unit">
                {["tola", "gram"].map((u) => (
                  <button key={u} type="button" role="radio" aria-checked={unit === u} className={`zk-unit__opt ${unit === u ? "is-active" : ""}`} onClick={() => setUnit(u)}>
                    Per {u}
                  </button>
                ))}
              </div>
              <div className="form-grid form-grid--2">
                {[["gold", "Gold rate (24 karat)"], ["silver", "Silver rate"]].map(([k, label]) => (
                  <div key={k}>
                    <label className="label" htmlFor={`z-rate-${k}`}>{label}, per {unit}</label>
                    <div className="amount-row">
                      <span className="amount-prefix">PKR</span>
                      <input id={`z-rate-${k}`} className="field" inputMode="numeric" placeholder="Today's rate" value={rates[k]} onChange={(e) => setRates({ ...rates, [k]: digits(e.target.value) })} />
                    </div>
                  </div>
                ))}
              </div>
            </fieldset>

            <fieldset className="zk-step">
              <legend><span className="zk-step__n">2</span>Gold and silver you own</legend>
              <p className="zk-intro">Include jewellery, coins and bars, whether worn or stored. Enter the weight in {unit === "tola" ? "tola" : "grams"}.</p>
              {gold.map((g, i) => (
                <div className="zk-gold" key={i}>
                  <div>
                    <label className="label" htmlFor={`z-gw-${i}`}>Gold {gold.length > 1 ? `item ${i + 1}` : ""} weight ({unit})</label>
                    <input id={`z-gw-${i}`} className="field" inputMode="decimal" placeholder="0" value={g.weight} onChange={(e) => setGold(gold.map((x, j) => (j === i ? { ...x, weight: decimal(e.target.value) } : x)))} />
                  </div>
                  <div>
                    <label className="label" htmlFor={`z-gk-${i}`}>Purity</label>
                    <select id={`z-gk-${i}`} className="field" value={g.karat} onChange={(e) => setGold(gold.map((x, j) => (j === i ? { ...x, karat: Number(e.target.value) } : x)))}>
                      {KARATS.map((k) => <option key={k} value={k}>{k} karat</option>)}
                    </select>
                  </div>
                  {gold.length > 1 && (
                    <button type="button" className="zk-remove" aria-label={`Remove gold item ${i + 1}`} onClick={() => setGold(gold.filter((_, j) => j !== i))}>×</button>
                  )}
                </div>
              ))}
              <button type="button" className="text-link zk-add" onClick={() => setGold([...gold, { weight: "", karat: 22 }])}>+ Add gold of another purity</button>
              <div className="mt-16">
                <label className="label" htmlFor="z-sw">Silver weight ({unit})</label>
                <input id="z-sw" className="field" inputMode="decimal" placeholder="0" value={silverWeight} onChange={(e) => setSilverWeight(decimal(e.target.value))} />
              </div>
            </fieldset>

            <fieldset className="zk-step">
              <legend><span className="zk-step__n">3</span>Cash, savings and investments</legend>
              <p className="zk-intro">Enter what you hold on your Zakat date, in rupees.</p>
              <div className="form-grid form-grid--2">{ASSET_FIELDS.map(money)}</div>
            </fieldset>

            <fieldset className="zk-step">
              <legend><span className="zk-step__n">4</span>What you owe now</legend>
              <p className="zk-intro">These are subtracted from your wealth.</p>
              <div className="form-grid form-grid--2">{DEBT_FIELDS.map(money)}</div>
            </fieldset>

            <fieldset className="zk-step">
              <legend><span className="zk-step__n">5</span>Nisab and the lunar year</legend>
              <label className="label" htmlFor="z-basis">Nisab standard</label>
              <select id="z-basis" className="field" value={standard} onChange={(e) => setStandard(e.target.value)}>
                <option value="auto">Recommended ({r.basis})</option>
                <option value="silver">Silver: {NISAB_TOLA.silver} tola ({NISAB_G.silver} g)</option>
                <option value="gold">Gold: {NISAB_TOLA.gold} tola ({NISAB_G.gold} g)</option>
              </select>
              <p className="zk-hint">
                {r.onlyGold
                  ? "You entered only gold, so the gold nisab applies."
                  : "Your wealth is mixed (or not only gold), so the silver nisab applies, as most scholars in Pakistan advise."}
              </p>
              <label className="zk-check">
                <input type="checkbox" checked={hawl} onChange={(e) => setHawl(e.target.checked)} />
                <span>My wealth has been at or above the nisab for a full lunar (Hijri) year, from my last Zakat date until today.</span>
              </label>
              <button type="button" className="btn btn--ghost btn--sm mt-16" onClick={reset}>Clear all and start again</button>
            </fieldset>
            <a href="#zk-result" className="zk-mini" aria-hidden="true" tabIndex={-1} onClick={(e) => { e.preventDefault(); document.getElementById("zk-result")?.scrollIntoView({ behavior: "smooth" }); }}>
              <span>{r.meets && !hawl ? "Zakat (not yet due)" : "Zakat due"}</span>
              <b>{r.ready ? pkr(r.due) : "—"}</b>
              <span className="zk-mini__go">See result ↓</span>
            </a>
          </div>

          <aside className="summary-card zk-result" id="zk-result">
            <h2 className="summary-card__title">Your result</h2>
            {r.goldValue > 0 && <div className="row"><span>Gold ({fmtWeight(r.pureGoldGrams, unit)} pure)</span><b>{pkr(r.goldValue)}</b></div>}
            {r.silverValue > 0 && <div className="row"><span>Silver</span><b>{pkr(r.silverValue)}</b></div>}
            <div className="row"><span>Cash and other wealth</span><b>{pkr(r.otherAssets)}</b></div>
            <div className="row"><span>Less: owed now</span><b>− {pkr(r.liabilities)}</b></div>
            <div className="row"><span>Net zakatable wealth</span><b>{pkr(r.net)}</b></div>
            <div className="row"><span>Nisab ({r.basis})</span><b>{r.nisab ? pkr(r.nisab) : "Enter rate"}</b></div>
            <div className="total" aria-live="polite">
              <span>{r.meets && !hawl ? "Zakat (not yet due)" : "Zakat due"}</span>
              <span className="amt">{r.ready ? pkr(r.due) : "—"}</span>
            </div>
            {r.meets && <p className="zk-formula">2.5% × {pkr(r.net)}</p>}
            <p className="summary-card__note">{status}</p>
            {r.payableNow ? (
              <Link className="btn btn--light btn--block mt-16" to={`/donate?cause=zakat&amount=${r.due}`}>Give this Zakat</Link>
            ) : (
              <Link className="btn btn--outline-light btn--block mt-16" to="/donate?cause=sadaqah">Give Sadaqah</Link>
            )}
            <p className="summary-card__note">A guide only. For an unusual case, such as inherited property, a business partnership or a pension fund, please ask a qualified scholar.</p>
          </aside>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeading eyebrow="Guidance" title="What *counts* for Zakat" />
          <div className="zk-lists">
            <div className="zk-list zk-list--yes">
              <h3>Include</h3>
              <ul>{counts.map((c) => <li key={c}>{c}</li>)}</ul>
            </div>
            <div className="zk-list zk-list--no">
              <h3>Do not include</h3>
              <ul>{exempt.map((c) => <li key={c}>{c}</li>)}</ul>
            </div>
          </div>

          <div className="zk-example">
            <span className="eyebrow">Worked example</span>
            <p>
              Amina has <b>5 tola of 22 karat gold jewellery</b>, <b>PKR 150,000</b> in the bank and owes <b>PKR 20,000</b> on a bill due now.
              Say gold is PKR 250,000 and silver PKR 2,500 per tola.
            </p>
            <ol>
              <li>Gold content: 5 × 22/24 = 4.58 tola, worth PKR 1,145,833.</li>
              <li>Total: 1,145,833 + 150,000 = PKR 1,295,833. Less 20,000 owed = <b>PKR 1,275,833</b> net.</li>
              <li>Her wealth is mixed, so the silver nisab applies: 52.5 × 2,500 = PKR 131,250. She is above it.</li>
              <li>Zakat: 2.5% × 1,275,833 = <b>PKR 31,896</b>.</li>
            </ol>
          </div>

          <div className="faq mt-24">
            {guide.map(([q, a]) => (
              <details className="faq__item" key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
