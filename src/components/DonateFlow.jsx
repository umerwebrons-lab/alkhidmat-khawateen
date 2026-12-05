import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { donateCauses, paymentMethods, site } from "../data/content.js";
import CopyButton from "./CopyButton.jsx";
import { mailtoLink } from "../lib/contact.js";

const steps = ["Cause & Amount", "Your Details", "Payment", "Summary"];

export default function DonateFlow() {
  const [params] = useSearchParams();
  const initialCause =
    donateCauses.find((c) => c.id === params.get("cause"))?.id ||
    donateCauses[0].id;
  const startOptions = donateCauses.find((c) => c.id === initialCause).options;
  // ?option=<index> picks a package directly; otherwise ?amount= matches the first package with that price.
  const optParam = params.get("option");
  const askedAmount = Number(params.get("amount")) || 0;
  const initialPick =
    optParam !== null && startOptions[Number(optParam)]
      ? Number(optParam)
      : askedAmount
      ? startOptions.findIndex((o) => o.amount === askedAmount)
      : Math.min(1, startOptions.length - 1);

  const [step, setStep] = useState(1);
  const [causeId, setCauseId] = useState(initialCause);
  const cause = donateCauses.find((c) => c.id === causeId) || donateCauses[0];
  const [pick, setPick] = useState(initialPick);
  const [custom, setCustom] = useState(initialPick < 0 && askedAmount ? String(askedAmount) : "");

  const [details, setDetails] = useState({
    name: "",
    email: "",
    phone: "",
    anonymous: false,
    message: "",
  });
  const [payMethod, setPayMethod] = useState(paymentMethods[0].id);

  const chosen = !custom ? cause.options[pick] : null;
  const effective = custom ? Number(custom) : chosen?.amount || 0;

  const setCause = (id) => {
    const c = donateCauses.find((x) => x.id === id);
    setCauseId(id);
    setPick(Math.min(1, c.options.length - 1));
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

  const pledge = [
    `Cause: ${cause.name}`,
    chosen?.label && `Gift: ${chosen.label}`,
    `Amount: PKR ${effective.toLocaleString()}`,
    `Preferred method: ${paymentMethods.find((m) => m.id === payMethod).label}`,
    `Name: ${details.name}${details.anonymous ? " (please keep anonymous)" : ""}`,
    `Email: ${details.email}`,
    details.phone && `Phone: ${details.phone}`,
    details.message && `Message: ${details.message}`,
  ].filter(Boolean);
  const subject = `Donation pledge: ${cause.name}`;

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
              <select className="field" aria-label="Cause" value={causeId} onChange={(e) => setCause(e.target.value)}>
                {donateCauses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              {cause.options.some((o) => o.label) ? (
                <div className="gift-opts" role="group" aria-label="Giving options">
                  {cause.options.map((o, n) => (
                    <button
                      key={n}
                      type="button"
                      className={`gift-opt ${!custom && pick === n ? "is-active" : ""}`}
                      aria-pressed={!custom && pick === n}
                      onClick={() => {
                        setPick(n);
                        setCustom("");
                      }}
                    >
                      <span className="gift-opt__amt"><small>PKR</small> {o.amount.toLocaleString()}</span>
                      <span className="gift-opt__label">{o.label || "Any amount helps"}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="chips" style={{ marginTop: 16 }}>
                  {cause.options.map((o, n) => (
                    <button
                      key={n}
                      type="button"
                      className={`chip ${!custom && pick === n ? "is-active" : ""}`}
                      aria-pressed={!custom && pick === n}
                      onClick={() => {
                        setPick(n);
                        setCustom("");
                      }}
                    >
                      <small>PKR</small>
                      {o.amount.toLocaleString()}
                    </button>
                  ))}
                </div>
              )}

              <label className="label" style={{ marginTop: 6 }}>
                Or enter a custom amount
              </label>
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

              {causeId === "zakat" && (
                <p className="muted" style={{ marginBottom: 14, fontSize: "0.9rem" }}>
                  Not sure of the amount? <Link className="text-link" to="/zakat">Calculate your Zakat</Link>
                </p>
              )}

              <button
                className="btn btn--primary btn--block btn--lg mt-16"
                disabled={!canNext}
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
                These go on your pledge summary so our team can reach you.
              </p>
              <div className="form-grid">
                <div>
                  <label className="label" htmlFor="d-name">Full name</label>
                  <input
                    id="d-name"
                    autoComplete="name"
                    className="field"
                    value={details.name}
                    onChange={(e) => setDetails({ ...details, name: e.target.value })}
                    placeholder="e.g. Ayesha Khan"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="d-email">Email</label>
                  <input
                    id="d-email"
                    autoComplete="email"
                    className="field"
                    type="email"
                    value={details.email}
                    onChange={(e) => setDetails({ ...details, email: e.target.value })}
                    placeholder="you@example.com"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="d-phone">Phone (optional)</label>
                  <input
                    id="d-phone"
                    type="tel"
                    autoComplete="tel"
                    className="field"
                    value={details.phone}
                    onChange={(e) => setDetails({ ...details, phone: e.target.value })}
                    placeholder="+92 300 0000000"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="d-message">Message (optional)</label>
                  <input
                    id="d-message"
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
                Tell us how you would like to pay. Online payment is not connected yet, so nothing is charged.
              </p>
              <fieldset className="pay-list">
                <legend className="sr-only">Preferred payment method</legend>
              {paymentMethods.map((m) => (
                <label key={m.id} className={`pay-opt ${payMethod === m.id ? "is-active" : ""}`}>
                  <input type="radio" name="pay" className="sr-only" checked={payMethod === m.id} onChange={() => setPayMethod(m.id)} />
                  <span className="radio" aria-hidden="true" />
                  <span>
                    <b>{m.label}</b>
                    <span>{m.note}</span>
                  </span>
                </label>
              ))}
              </fieldset>

              <div className="flex-wrap-gap" style={{ marginTop: 24 }}>
                <button className="btn btn--ghost" onClick={() => setStep(2)}>
                  ← Back
                </button>
                <button className="btn btn--primary btn--lg" onClick={() => setStep(4)}>
                  Review pledge
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <h2 style={{ fontSize: "1.5rem" }}>Your pledge is ready, {details.name.trim().split(" ")[0] || "friend"}</h2>
              <p className="muted" style={{ marginTop: 8 }}>
                <b>Nothing has been charged or sent yet.</b> Email this summary to us, or call {site.phone} to arrange your gift.
              </p>
              <ul className="pledge__list">
                {pledge.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <div className="flex-wrap-gap pledge__actions">
                <a className="btn btn--primary" href={mailtoLink(subject, pledge)}>Email my pledge</a>
                <CopyButton className="btn btn--outline" label="Copy summary" text={[subject, ...pledge].join("\n")} />
                <button type="button" className="btn btn--outline" onClick={() => window.print()}>Print</button>
                <button type="button" className="btn btn--ghost" onClick={() => setStep(1)}>Edit</button>
              </div>
            </div>
          )}
        </div>
      </div>

      <aside className="summary-card">
        <img key={cause.id} className="summary-card__photo" src={cause.image} alt="" style={{ objectPosition: cause.focus }} />
        <h2 className="summary-card__title">Donation summary</h2>
        <div className="row">
          <span>Cause</span>
          <b>{cause.name}</b>
        </div>
        {chosen?.label && (
          <div className="row">
            <span>Gift</span>
            <b>{chosen.label}</b>
          </div>
        )}
        <div className="total">
          <span>Total</span>
          <span className="amt">
            PKR {effective.toLocaleString()}
          </span>
        </div>
        <p className="summary-card__note">Zakat-eligible · No payment is taken on this site yet.</p>
      </aside>
    </div>
  );
}
