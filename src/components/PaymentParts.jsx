// Small pieces shared by the donate form and the confirmation page.

export const LockIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4.5" y="10.5" width="15" height="10" rx="2" />
    <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
  </svg>
);

export const CardBrands = () => (
  <ul className="card-brands" aria-label="Accepted cards">
    <li>Visa</li>
    <li>Mastercard</li>
    <li>Debit &amp; credit</li>
  </ul>
);

/** Shown while the donation is saved and the bank's page opens. */
export function Processing({ phase, amount, preview }) {
  const steps = preview
    ? ["Preparing your donation", "Opening Meezan Bank's secure page"]
    : ["Saving your donation", "Opening Meezan Bank's secure page"];
  const at = phase === "saving" ? 0 : 1;
  return (
    <div className="processing" role="status">
      <span className="processing__ring" aria-hidden="true">
        <LockIcon />
      </span>
      <h2>PKR {amount.toLocaleString()}</h2>
      <ul>
        {steps.map((s, i) => (
          <li key={s} className={i < at ? "is-done" : i === at ? "is-now" : ""}>{s}</li>
        ))}
      </ul>
      <p className="muted">{preview ? "Preview only: nothing is saved or sent." : "Please do not close or refresh this page."}</p>
    </div>
  );
}
