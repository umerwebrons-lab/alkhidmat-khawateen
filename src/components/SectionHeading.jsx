import Reveal from "./Reveal.jsx";

// Words wrapped in *asterisks* in a title render as the serif-italic accent.
export const accent = (title) =>
  typeof title === "string"
    ? title.split(/(\*[^*]+\*)/).map((part, i) =>
        part.startsWith("*") && part.endsWith("*") ? <em key={i}>{part.slice(1, -1)}</em> : part
      )
    : title;

export default function SectionHeading({
  eyebrow,
  title,
  text,
  align = "center",
  left = false,
}) {
  const centered = !left && align === "center";
  return (
    <Reveal className={`section-head ${centered ? "" : "section-head--left"}`}>
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h2 className="section-head__title">{accent(title)}</h2>
      {text && <p>{text}</p>}
    </Reveal>
  );
}
