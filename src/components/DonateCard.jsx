import { useNavigate, Link } from "react-router-dom";
import { useState } from "react";
import { donateCauses } from "../data/content.js";

// "Donate in seconds" box shown on the left of the hero.
export default function DonateCard() {
  const navigate = useNavigate();
  const [causeId, setCauseId] = useState(donateCauses[0].id);
  const cause = donateCauses.find((c) => c.id === causeId) || donateCauses[0];
  const [amount, setAmount] = useState(cause.presets[1]);
  const [custom, setCustom] = useState("");

  const effective = custom ? Number(custom) : amount;

  const submit = (e) => {
    e.preventDefault();
    if (!effective) return;
    navigate(`/donate?${new URLSearchParams({ cause: causeId, amount: String(effective) })}`);
  };

  return (
    <form className="donate-card" onSubmit={submit} aria-label="Quick donation">
      <div className="donate-card__head">
        <img key={cause.id} className="donate-card__thumb" src={cause.image} alt="" style={{ objectPosition: cause.focus }} />
        <div>
          <h2 className="donate-card__title">Donate in seconds</h2>
          <div className="donate-card__sub">Zakat-eligible</div>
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
          setAmount(c.presets[1]);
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
    </form>
  );
}
