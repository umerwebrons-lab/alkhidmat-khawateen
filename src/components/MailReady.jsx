import CopyButton from "./CopyButton.jsx";
import { site } from "../data/content.js";
import { mailtoLink } from "../lib/contact.js";

// Shown after a form is completed: nothing is sent until the visitor sends the email.
export default function MailReady({ subject, lines, onBack }) {
  return (
    <div className="success" role="status">
      <h2 style={{ fontSize: "1.5rem" }}>One step left: send your email</h2>
      <p className="muted" style={{ marginTop: 8 }}>
        Your message is ready but has not been sent yet. Open it in your email app and press Send,
        or copy it and email it to <b>{site.email}</b>. You can also call {site.phone}.
      </p>
      <div className="flex-wrap-gap mt-24" style={{ justifyContent: "center" }}>
        <a className="btn btn--primary" href={mailtoLink(subject, lines)}>Open email app</a>
        <CopyButton className="btn btn--outline" label="Copy message" text={`${subject}\n\n${lines.join("\n")}`} />
        <button type="button" className="btn btn--ghost" onClick={onBack}>Edit message</button>
      </div>
    </div>
  );
}
