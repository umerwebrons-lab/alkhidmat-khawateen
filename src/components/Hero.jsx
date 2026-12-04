import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { heroSlides } from "../data/content.js";
import DonateCard from "./DonateCard.jsx";

export default function Hero() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  // Gentle pointer parallax on the backdrop (desktop only).
  const parallax = (e) => {
    const el = e.currentTarget;
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      window.matchMedia("(hover: none)").matches
    )
      return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--px", `${(x * 16).toFixed(1)}px`);
    el.style.setProperty("--py", `${(y * 10).toFixed(1)}px`);
  };

  // Rotation pauses while hovered or focused, and never starts for reduced-motion users.
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setI((p) => (p + 1) % heroSlides.length), 6500);
    return () => clearTimeout(t);
  }, [i, paused]);

  const slide = heroSlides[i];

  return (
    <section
      className="hero"
      onMouseMove={parallax}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="hero__slides">
        {heroSlides.map((s, idx) => (
          <div
            key={idx}
            className={`hero__slide ${idx === i ? "is-active" : ""}`}
            style={{ backgroundImage: `url(${s.image})` }}
          />
        ))}
      </div>
      <div className="hero__overlay" />

      <div className="container hero__inner">
        <div className="hero__content" key={i}>
          <div className="hero__copy">
            <span className="eyebrow hero__eyebrow">{slide.eyebrow}</span>
            <h1 className="hero__title" style={{ marginTop: 18 }}>
              {slide.title} <em>{slide.accent}</em>
            </h1>
            <p className="hero__text">{slide.text}</p>
            <div className="hero__cta">
              <Link to={slide.cta.to} className="btn btn--primary btn--lg">
                {slide.cta.label}
              </Link>
              <Link to={slide.secondary.to} className="btn btn--light btn--lg">
                {slide.secondary.label}
              </Link>
            </div>
            <div className="hero__dots">
              {heroSlides.map((_, idx) => (
                <button
                  key={idx}
                  className={`hero__dot ${idx === i ? "is-active" : ""}`}
                  onClick={() => setI(idx)}
                  aria-label={`Show slide ${idx + 1}`}
                  aria-current={idx === i}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="hero__donate">
          <DonateCard />
        </div>
      </div>
    </section>
  );
}
