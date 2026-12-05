import { useState } from "react";
import { Link } from "react-router-dom";

// Nisab thresholds by weight, and the standard Zakat rate.
const NISAB = { silver: 612.36, gold: 87.48 };
const RATE = 0.025;

const assetFields = [
  ["cash", "Cash and bank balances"],
  ["gold", "Value of gold"],
  ["silver", "Value of silver"],
  ["investments", "Shares and investments"],
  ["business", "Business stock for sale"],
  ["receivables", "Money owed to you"],
];

const num = (v) => Number(v) || 0;
const pkr = (v) => `PKR ${Math.round(v).toLocaleString("en-US")}`;
const digits = (v) => v.replace(/[^0-9]/g, "");

export default function Zakat() {
  const [values, setValues] = useState({});
  const [basis, setBasis] = useState("silver");
  const [price, setPrice] = useState("");

  const assets = assetFields.reduce((t, [k]) => t + num(values[k]), 0);
  const net = Math.max(assets - num(values.debts), 0);
  const nisab = num(price) * NISAB[basis];
  const due = nisab > 0 && net >= nisab ? Math.round(net * RATE) : 0;

  const field = ([k, label]) => (
    <div key={k}>
      <label className="label" htmlFor={`z-${k}`}>{label} (PKR)</label>
      <input
        id={`z-${k}`}
        className="field"
        inputMode="numeric"
        placeholder="0"
        value={values[k] || ""}
        onChange={(e) => setValues({ ...values, [k]: digits(e.target.value) })}
      />
    </div>
  );

  return (
    <>
      <section className="page-hero">
        <img className="page-hero__photo" src="/images/work/community-services/ramadan.jpg" alt="" />
        <div className="container page-hero__inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> / <span>Zakat Calculator</span>
          </div>
          <h1>Zakat Calculator</h1>
          <p>Add up what you own, subtract what you owe, and see the 2.5% due if you are at or above the nisab.</p>
        </div>
      </section>

      <section className="section">
        <div className="container donate-layout">
          <div className="panel">
            <h2 style={{ fontSize: "1.4rem", marginBottom: 18 }}>Your wealth</h2>
            <div className="form-grid form-grid--2">
              {assetFields.map(field)}
              {field(["debts", "Debts due now"])}
            </div>

            <h2 style={{ fontSize: "1.4rem", margin: "30px 0 14px" }}>Nisab</h2>
            <div className="form-grid form-grid--2">
              <div>
                <label className="label" htmlFor="z-basis">Based on</label>
                <select id="z-basis" className="field" value={basis} onChange={(e) => { setBasis(e.target.value); setPrice(""); }}>
                  <option value="silver">Silver ({NISAB.silver} g)</option>
                  <option value="gold">Gold ({NISAB.gold} g)</option>
                </select>
              </div>
              <div>
                <label className="label" htmlFor="z-price">Today's {basis} price per gram (PKR)</label>
                <input id="z-price" className="field" inputMode="numeric" placeholder="Enter current rate" value={price} onChange={(e) => setPrice(digits(e.target.value))} />
              </div>
            </div>
            <p className="muted mt-16" style={{ fontSize: "0.85rem" }}>
              This is a guide only. Please confirm your own case, including the nisab basis and zakatable assets, with a qualified scholar.
            </p>
          </div>

          <aside className="summary-card">
            <h2 className="summary-card__title">Your result</h2>
            <div className="row"><span>Total assets</span><b>{pkr(assets)}</b></div>
            <div className="row"><span>Net wealth</span><b>{pkr(net)}</b></div>
            <div className="row"><span>Nisab</span><b>{nisab ? pkr(nisab) : "Enter price"}</b></div>
            <div className="total" aria-live="polite"><span>Zakat due</span><span className="amt">{nisab ? pkr(due) : "—"}</span></div>
            <p className="summary-card__note">
              {!nisab
                ? "Enter today's price per gram to check the nisab."
                : due
                ? "Your net wealth is at or above the nisab."
                : "Your net wealth is below the nisab. Voluntary Sadaqah is always welcome."}
            </p>
            {due > 0 ? (
              <Link className="btn btn--light btn--block mt-16" to={`/donate?cause=zakat&amount=${due}`}>Give this Zakat</Link>
            ) : (
              <Link className="btn btn--outline-light btn--block mt-16" to="/donate?cause=sadaqah">Give Sadaqah</Link>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}
