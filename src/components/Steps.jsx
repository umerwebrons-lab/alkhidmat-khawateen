export const DONATE_STEPS = ["Cause & Amount", "Your Details", "Review & Pay", "Confirmation"];

/** Progress through the donation. Finished steps can be clicked to go back when onGo is given. */
export default function Steps({ step, onGo }) {
  return (
    <ol className="steps" aria-label="Donation progress">
      {DONATE_STEPS.map((s, i) => {
        const n = i + 1;
        const cls = `step ${step === n ? "is-active" : ""} ${step > n ? "is-done" : ""}`;
        return (
          <li key={s} className={cls} aria-current={step === n ? "step" : undefined}>
            {onGo && step > n ? (
              <button type="button" onClick={() => onGo(n)}>{s}</button>
            ) : (
              <span>{s}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
