import { faqs } from "../data/content.js";

export default function Faq() {
  return (
    <div className="faq">
      {faqs.map((f) => (
        <details className="faq__item" key={f.q}>
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}
