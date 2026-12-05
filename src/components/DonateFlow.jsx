import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../lib/auth.jsx";
import { apiUrl, post } from "../lib/api.js";
import { useAntiSpam } from "./AntiSpam.jsx";
import { DownloadIcon } from "../pages/Account.jsx";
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

  // Saved pledge from the server (null until saved, or when the site has no API)
  const { user, status } = useAuth();
  const spam = useAntiSpam();
  const [saved, setSaved] = useState(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  // Logged-in donors don't retype their details
  useEffect(() => {
    if (user) setDetails((d) => ({ ...d, name: d.name || user.name, email: d.email || user.email, phone: d.phone || user.phone || "" }));
  }, [user]);

  const submitPledge = async () => {
    if (status !== "ready") return setStep(4); // no server here: fall back to the email summary
    if (!spam.ready) return setSendError("Please complete the security check.");
    setSending(true);
    setSendError("");
    try {
      const { donation } = await post("donations/create.php", {
        causeId: cause.id,
        cause: cause.name,
        gift: chosen?.label || "",
        amount: effective,
        method: payMethod,
        ...details,
        ...spam.payload(),
      });
      setSaved(donation);
      setStep(4);
    } catch (e) {
      if (e.offline) return setStep(4);
      setSendError(e.message);
      spam.reset();
    } finally {
      setSending(false);
    }
  };
  const startOver = () => {
    setSaved(null);
    setStep(1);
    spam.reset();
  };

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

              {status === "ready" && <div className="mt-16">{spam.fields}</div>}
              {sendError && <div className="form-error mt-16" role="alert">{sendError}</div>}

              <div className="flex-wrap-gap" style={{ marginTop: 24 }}>
                <button className="btn btn--ghost" onClick={() => setStep(2)}>
                  ← Back
                </button>
                <button className="btn btn--primary btn--lg" onClick={submitPledge} disabled={sending}>
                  {sending ? "Saving your pledge…" : status === "ready" ? "Confirm pledge" : "Review pledge"}
                </button>
              </div>
            </div>
          )}

          {step === 4 && saved && (
            <PledgeSaved saved={saved} user={user} email={details.email} onAgain={startOver} />
          )}

          {step === 4 && !saved && (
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

const payNext = {
  bank: "Transfer the amount to any of our bank accounts (listed below), quoting your reference, then send us the transfer slip.",
  jazzcash: "Our team will call you with the JazzCash account to send it to. You can also call the helpline any time.",
  easypaisa: "Our team will call you with the EasyPaisa account to send it to. You can also call the helpline any time.",
  card: "Card payments online are coming soon. Our team will contact you to arrange your gift, or you can use a bank transfer.",
};

function PledgeSaved({ saved, user, email, onAgain }) {
  return (
    <div className="pledge-done" role="status">
      <span className="pledge-done__ic" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="m5 12.5 4.2 4.2L19 7" />
        </svg>
      </span>
      <h2>Your pledge is saved. JazakAllah khair!</h2>
      <p className="muted">Nothing has been charged. Our team has been told about your pledge.</p>

      <div className="pledge-done__ref">
        <span>Your reference</span>
        <b>{saved.ref}</b>
        <CopyButton className="btn btn--sm btn--ghost" label="Copy" text={saved.ref} />
      </div>

      <div className="pledge-done__next">
        <h3>To complete your gift of PKR {saved.amount.toLocaleString()}</h3>
        <p>{payNext[saved.method]}</p>
        {saved.method === "bank" && (
          <button
            type="button"
            className="text-link"
            onClick={() => document.getElementById("bank-accounts")?.scrollIntoView({ behavior: "smooth", block: "start" })}
          >
            Show bank accounts ↓
          </button>
        )}
        <p className="muted">
          Questions? Call {site.phone} or email {site.email} and quote {saved.ref}.
        </p>
      </div>

      {user ? (
        <div className="pledge-done__acct">
          <p>This pledge is now in your account. Your official receipt appears there once the payment reaches us.</p>
          <div className="flex-wrap-gap">
            <Link className="btn btn--primary" to="/account">View my donations</Link>
            <a className="btn btn--outline dl-btn" href={apiUrl(`donations/pdf.php?id=${saved.id}`)} download>
              <DownloadIcon /> Pledge PDF
            </a>
          </div>
        </div>
      ) : (
        <div className="pledge-done__acct">
          <p>
            <b>Track this gift and download your receipt online.</b> Create a free donor account with <b>{email}</b> and
            confirm the address: this pledge joins your account automatically.
          </p>
          <div className="flex-wrap-gap">
            <Link className="btn btn--primary" to="/register?next=/account">Create my account</Link>
            <Link className="btn btn--outline" to="/login?next=/account">I have an account</Link>
          </div>
        </div>
      )}
      <button type="button" className="btn btn--ghost mt-16" onClick={onAgain}>Make another donation</button>
    </div>
  );
}