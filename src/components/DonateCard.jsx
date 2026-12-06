import { useNavigate, Link } from "react-router-dom";
import { useState } from "react";
import { donateCauses, site } from "../data/content.js";

// "Donate in seconds" box shown on the left of the hero.
export default function DonateCard({ initialCause }) {
  const navigate = useNavigate();
  const [causeId, setCauseId] = useState(donateCauses.some((c) => c.id === initialCause) ? initialCause : donateCauses[0]?.id);
  const cause = donateCauses.find((c) => c.id === causeId) || donateCauses[0];
  const [amount, setAmount] = useState(cause?.presets?.[1] ?? cause?.presets?.[0] ?? 1000);
  const [custom, setCustom] = useState("");

  const effective = custom ? Number(custom) : amount;

  const submit = (e) => {
    e.preventDefault();
    if (!effective) return;
    navigate(`/donate?${new URLSearchParams({ cause: causeId, amount: String(effective) })}`);
  };

  return (
    <form className="donate-card" onSubmit={submit} aria-label="Quick donation">
      <Link to="/appeals" className="donate-card__live">
        <span className="donate-card__pulse" aria-hidden="true" />
        Appeals open
      </Link>
      <div className="donate-card__head">
        <img key={cause.id} className="donate-card__thumb" src={cause.image} alt="" style={{ objectPosition: cause.focus }} />
        <div>
          <h2 className="donate-card__title">Donate in seconds</h2>
          <div className="donate-card__sub">Pick a cause, choose an amount</div>
        </div>
      </div>

      <label className="label" htmlFor="quick-cause">Choose a cause</label>
      <select
        id="quick-cause"
        className="field"
        value={causeId}
        onChange={(e) => {
          const c = donateCauses.find((x) => x.id === e.target.value);
          setCauseId(c.id);
          setAmount(c.presets[1] ?? c.presets[0]);
          setCustom("");
        }}
      >
        {donateCauses.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>

      <div className="chips">
        {cause.presets.map((a) => (
          <button
            key={a}
            type="button"
            className={`chip ${!custom && amount === a ? "is-active" : ""}`}
            aria-pressed={!custom && amount === a}
            onClick={() => {
              setAmount(a);
              setCustom("");
            }}
          >
            <small>PKR</small>
            {a.toLocaleString()}
          </button>
        ))}
      </div>

      <div className="amount-row">
        <span className="amount-prefix">PKR</span>
        <input
          className="field"
          inputMode="numeric"
          placeholder="Other amount"
          aria-label="Custom amount in PKR"
          value={custom}
          onChange={(e) => setCustom(e.target.value.replace(/[^0-9]/g, ""))}
        />
      </div>

      <button className="btn btn--primary btn--block btn--lg donate-card__go" type="submit" disabled={!effective}>
        Donate PKR {effective ? effective.toLocaleString() : "0"}
      </button>
      <p className="muted center donate-card__foot">
        Prefer to browse? <Link to="/donate" className="text-link">All ways to give →</Link>
      </p>
      <ul className="donate-card__trust">
        <li>
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3 5 6v5c0 4.4 3 8.3 7 9.5 4-1.2 7-5.1 7-9.5V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></svg>
          Zakat-eligible
        </li>
        <li>
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" /></svg>
          {site.phone}
        </li>
        <li>
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
          Since 2000
        </li>
      </ul>
    </form>
  );
}
