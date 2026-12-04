export default function SectionHeading({
  eyebrow,
  title,
  text,
  align = "center",
  left = false,
}) {
  const centered = !left && align === "center";
  return (
    <div className={`section-head ${centered ? "" : "section-head--left"}`}>
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h2 style={{ marginTop: eyebrow ? 16 : 0, fontSize: "clamp(1.8rem, 3.6vw, 2.6rem)" }}>
        {title}
      </h2>
      {text && <p>{text}</p>}
    </div>
  );
}
