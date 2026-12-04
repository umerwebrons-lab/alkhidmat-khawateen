import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { donateCauses, paymentMethods } from "../data/content.js";

const steps = ["Cause & Amount", "Your Details", "Payment", "Done"];

export default function DonateFlow() {
  const [params] = useSearchParams();
  const initialCause =
    donateCauses.find((c) => c.id === params.get("cause"))?.id ||
    donateCauses[0].id;
  const initialAmount =
    Number(params.get("amount")) ||
    donateCauses.find((c) => c.id === initialCause).presets[1];
  const initialFreq = params.get("freq") === "monthly" ? "monthly" : "one";

  const [step, setStep] = useState(1);
  const [causeId, setCauseId] = useState(initialCause);
  const cause = donateCauses.find((c) => c.id === causeId) || donateCauses[0];
  const [amount, setAmount] = useState(initialAmount);
  const [custom, setCustom] = useState(
    cause.presets.includes(initialAmount) ? "" : String(initialAmount)
  );
  const [freq, setFreq] = useState(initialFreq);

  const [details, setDetails] = useState({
    name: "",
    email: "",
    phone: "",
    anonymous: false,
    message: "",
  });
  const [payMethod, setPayMethod] = useState(paymentMethods[0].id);
  const [processing, setProcessing] = useState(false);

  const effective = custom ? Number(custom) : amount;
  const freqLabel = freq === "monthly" ? "Monthly" : "One-time";

  const setCause = (id) => {
    const c = donateCauses.find((x) => x.id === id);
    setCauseId(id);
    setAmount(c.presets[1]);
    setCustom("");
  };

  const canNext =
    step === 1
      ? effective > 0
      : step === 2
      ? details.name.trim() && /\S+@\S+\.\S+/.test(details.email)
      : step === 3
      ? !!payMethod
      : true;

  const submit = () => {
    setProcessing(true);
    setTimeout(() => {
      setProcessing(false);
      setStep(4);
    }, 1600);
  };

  return (
    <div className="donate-layout">
      <div>
        <div className="steps">
          {steps.map((s, i) => (
            <div
              key={s}
              className={`step ${step === i + 1 ? "is-active" : ""} ${
                step > i + 1 ? "is-done" : ""
              }`}
            >
              {s}
            </div>
          ))}
        </div>

        <div className="panel">
          {step === 1 && (
            <div>
              <h2 style={{ fontSize: "1.5rem", marginBottom: 6 }}>Choose your gift</h2>
              <p className="muted" style={{ marginBottom: 22 }}>
                {cause.blurb}
              </p>

              <label className="label">Cause</label>
              <select className="field" value={causeId} onChange={(e) => setCause(e.target.value)}>
                {donateCauses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <div className="chips" style={{ marginTop: 16 }}>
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

              <label className="label" style={{ marginTop: 6 }}>
                Or enter a custom amount
              </label>
              <div className="amount-row">
                <span className="amount-prefix">PKR</span>
                <input
                  className="field"
                  inputMode="numeric"
                  placeholder="Other amount"
                  value={custom}
                  onChange={(e) => setCustom(e.target.value.replace(/[^0-9]/g, ""))}
                />
              </div>

              <div className="freq" style={{ marginTop: 16 }}>
                <button
                  className={freq === "one" ? "is-active" : ""}
                  onClick={() => setFreq("one")}
                >
                  One-time
                </button>
                <button
                  className={freq === "monthly" ? "is-active" : ""}
                  onClick={() => setFreq("monthly")}
                >
                  Monthly
                </button>
              </div>

              <button
                className="btn btn--primary btn--block btn--lg"
                disabled={!canNext}
                style={{ opacity: canNext ? 1 : 0.5 }}
                onClick={() => setStep(2)}
              >
                Continue
              </button>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 style={{ fontSize: "1.5rem", marginBottom: 6 }}>Your details</h2>
              <p className="muted" style={{ marginBottom: 22 }}>
                We'll send your tax-deductible receipt here.
              </p>
              <div className="form-grid">
                <div>
                  <label className="label">Full name</label>
                  <input
                    className="field"
                    value={details.name}
                    onChange={(e) => setDetails({ ...details, name: e.target.value })}
                    placeholder="e.g. Ayesha Khan"
                  />
                </div>
                <div>
                  <label className="label">Email</label>
                  <input
                    className="field"
                    type="email"
                    value={details.email}
                    onChange={(e) => setDetails({ ...details, email: e.target.value })}
                    placeholder="you@example.com"
                  />
                </div>
                <div>
                  <label className="label">Phone (optional)</label>
                  <input
                    className="field"
                    value={details.phone}
                    onChange={(e) => setDetails({ ...details, phone: e.target.value })}
                    placeholder="+92 300 0000000"
                  />
                </div>
                <div>
                  <label className="label">Message (optional)</label>
                  <input
                    className="field"
                    value={details.message}
                    onChange={(e) => setDetails({ ...details, message: e.target.value })}
                    placeholder="In honour of..."
                  />
                </div>
              </div>
              <label style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 16, fontSize: "0.92rem" }}>
                <input
                  type="checkbox"
                  checked={details.anonymous}
                  onChange={(e) => setDetails({ ...details, anonymous: e.target.checked })}
                />
                Make this donation anonymous
              </label>

              <div className="flex-wrap-gap" style={{ marginTop: 24 }}>
                <button className="btn btn--ghost" onClick={() => setStep(1)}>
                  ← Back
                </button>
                <button
                  className="btn btn--primary"
                  disabled={!canNext}
                  style={{ opacity: canNext ? 1 : 0.5 }}
                  onClick={() => setStep(3)}
                >
                  Continue to payment
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 style={{ fontSize: "1.5rem", marginBottom: 6 }}>Payment method</h2>
              <p className="muted" style={{ marginBottom: 22 }}>
                Choose how you'd like to pay. This is a demo — no real charge is made.
              </p>
              {paymentMethods.map((m) => (
                <div
                  key={m.id}
                  className={`pay-opt ${payMethod === m.id ? "is-active" : ""}`}
                  onClick={() => setPayMethod(m.id)}
                >
                  <span className="radio" />
                  <div>
                    <b>{m.label}</b>
                    <span>{m.note}</span>
                  </div>
                </div>
              ))}

              <div className="flex-wrap-gap" style={{ marginTop: 24 }}>
                <button className="btn btn--ghost" onClick={() => setStep(2)}>
                  ← Back
                </button>
                <button
                  className="btn btn--primary btn--lg"
                  disabled={processing}
                  onClick={submit}
                >
                  {processing
                    ? "Processing…"
                    : `Pay PKR ${effective.toLocaleString()} ${freq === "monthly" ? "/mo" : ""}`}
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="success">
              <div className="success__ring">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <h2 style={{ fontSize: "1.7rem" }}>Thank you, {details.anonymous ? "friend" : details.name.split(" ")[0] || "friend"}!</h2>
              <p className="muted" style={{ marginTop: 10 }}>
                Your {freqLabel.toLowerCase()} gift of <b>PKR {effective.toLocaleString()}</b> to{" "}
                <b>{cause.name}</b> will help change lives. A receipt is on its way to{" "}
                {details.email || "your email"}.
              </p>
              <div className="flex-wrap-gap" style={{ justifyContent: "center", marginTop: 26 }}>
                <Link className="btn btn--outline" to="/">Back to home</Link>
                <Link className="btn btn--primary" to="/programs">See your impact</Link>
              </div>
            </div>
          )}
        </div>
      </div>

      <aside className="summary-card">
        <h4>Donation summary</h4>
        <div className="row">
          <span>Cause</span>
          <b>{cause.name}</b>
        </div>
        <div className="row">
          <span>Frequency</span>
          <b>{freqLabel}</b>
        </div>
        <div className="total">
          <span>Total</span>
          <span className="amt">
            PKR {effective.toLocaleString()}
            {freq === "monthly" ? "/mo" : ""}
          </span>
        </div>
        <p style={{ marginTop: 18, fontSize: "0.82rem", color: "#9fc0de" }}>
          Zakat-eligible · 92% of funds reach the field · Secure encrypted payment.
        </p>
      </aside>
    </div>
  );
}
