import { useNavigate, Link } from "react-router-dom";
import { useState } from "react";
import { donateCauses } from "../data/content.js";

// Compact "donate in seconds" card used in the hero and sidebars.
export default function DonateCard() {
  const navigate = useNavigate();
  const [causeId, setCauseId] = useState(donateCauses[0].id);
  const cause = donateCauses.find((c) => c.id === causeId) || donateCauses[0];
  const [amount, setAmount] = useState(cause.presets[1]);
  const [custom, setCustom] = useState("");
  const [freq, setFreq] = useState("one");

  const effective = custom ? Number(custom) : amount;

  const go = () => {
    const params = new URLSearchParams({
      cause: causeId,
      amount: String(effective || 0),
      freq,
    });
    navigate(`/donate?${params.toString()}`);
  };

  return (
    <div className="donate-card">
      <div className="donate-card__head">
        <span className="dot" />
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
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>

      <div className="chips">
        {cause.presets.map((a) => (
          <button
            key={a}
            type="button"
            className={`chip ${!custom && amount === a ? "is-active" : ""}`}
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

      <div className="freq">
        <button
          type="button"
          aria-pressed={freq === "one"}
          className={freq === "one" ? "is-active" : ""}
          onClick={() => setFreq("one")}
        >
          One-time
        </button>
        <button
          type="button"
          aria-pressed={freq === "monthly"}
          className={freq === "monthly" ? "is-active" : ""}
          onClick={() => setFreq("monthly")}
        >
          Monthly
        </button>
      </div>

      <button className="btn btn--primary btn--block btn--lg" onClick={go} disabled={!effective}>
        Donate PKR {effective ? effective.toLocaleString() : "0"}
      </button>
      <p className="muted center" style={{ fontSize: "0.78rem", marginTop: 10 }}>
        Prefer to browse? <Link to="/donate" style={{ color: "var(--brand-700)", fontWeight: 600 }}>All ways to give →</Link>
      </p>
    </div>
  );
}
