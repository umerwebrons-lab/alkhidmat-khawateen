// Shown after a form was saved on the server.
export default function FormSent({ title, text, onAgain }) {
  return (
    <div className="success form-sent" role="status">
      <span className="pledge-done__ic" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="m5 12.5 4.2 4.2L19 7" />
        </svg>
      </span>
      <h2 style={{ fontSize: "1.5rem" }}>{title}</h2>
      <p className="muted" style={{ marginTop: 8 }}>{text}</p>
      {onAgain && (
        <button type="button" className="btn btn--ghost mt-16" onClick={onAgain}>
          Send another message
        </button>
      )}
    </div>
  );
}
