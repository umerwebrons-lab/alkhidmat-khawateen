import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { heroSlides } from "../data/content.js";
import DonateCard from "./DonateCard.jsx";

const DELAY = 6000;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const pad = (n) => String(n).padStart(2, "0");
// Fixed (not random) so server and client render the same sparkles.
const sparks = Array.from({ length: 16 }, (_, n) => ({
  left: `${(n * 37 + 11) % 100}%`,
  top: `${(n * 53 + 23) % 100}%`,
  size: 2 + (n % 3),
  delay: `${-(n * 1.3) % 9}s`,
  dur: `${7 + (n % 5) * 1.6}s`,
}));

const Arrow = ({ dir }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={dir === "prev" ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} />
  </svg>
);

// Full-width hero: framed campaign slider (artwork never cropped or covered) on the
// left, donate box on the right, over an animated navy backdrop.
export default function Hero() {
  const count = heroSlides.length;
  const [i, setI] = useState(0);
  const [hover, setHover] = useState(false);
  const [stopped, setStopped] = useState(false);
  const startX = useRef(null);
  const swiped = useRef(false);

  const go = (n) => setI((n + count) % count);
  const paused = hover || stopped;

  useEffect(() => {
    if (paused || reducedMotion()) return;
    const t = setTimeout(() => go(i + 1), DELAY);
    return () => clearTimeout(t);
  }, [i, paused]);

  const down = (e) => {
    startX.current = e.clientX;
    swiped.current = false;
  };
  const up = (e) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > 45) {
      swiped.current = true;
      go(i + (dx < 0 ? 1 : -1));
    }
  };
  // Soft spotlight that trails the pointer (CSS vars, no re-render)
  const hero = useRef(null);
  const spot = (e) => {
    const el = hero.current;
    if (!el || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  const key = (e) => {
    if (e.key === "ArrowRight") go(i + 1);
    if (e.key === "ArrowLeft") go(i - 1);
  };

  if (!count) return null;

  return (
    <section className="hero" aria-label="Campaigns" ref={hero} onPointerMove={spot}>
      <h1 className="sr-only">Alkhidmat Khawateen Trust Pakistan</h1>
      <div key={heroSlides[i]?.image} className="hero__bg" style={{ backgroundImage: `url(${heroSlides[i]?.image})` }} aria-hidden="true" />
      <div className="hero__fx" aria-hidden="true">
        <span className="hero__orb hero__orb--a" />
        <span className="hero__orb hero__orb--b" />
        <span className="hero__orb hero__orb--c" />
        <span className="hero__spot" />
        {sparks.map((s, n) => (
          <span
            key={n}
            className="hero__spark"
            style={{ left: s.left, top: s.top, width: s.size, height: s.size, animationDelay: s.delay, animationDuration: s.dur }}
          />
        ))}
      </div>

      <div className="hero__grid">
        <div
          className={`slider ${paused ? "is-paused" : ""}`}
          aria-roledescription="carousel"
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
          onFocus={() => setHover(true)}
          onBlur={() => setHover(false)}
          onKeyDown={key}
        >
          <div className="slider__frame">
            <div className="slider__window">
              <div
                className="slider__track"
                style={{ transform: `translateX(-${i * 100}%)` }}
                onPointerDown={down}
                onPointerUp={up}
                onPointerCancel={() => (startX.current = null)}
              >
                {heroSlides.map((s, n) => (
                  <Link
                    key={s.image}
                    to={s.to}
                    className={`slider__slide ${n === i ? "is-active" : ""}`}
                    draggable="false"
                    tabIndex={n === i ? 0 : -1}
                    aria-hidden={n !== i}
                    style={{ "--bg": `url(${s.image})` }}
                    onClick={(e) => swiped.current && e.preventDefault()}
                  >
                    <img src={s.image} alt={s.alt} draggable="false" />
                  </Link>
                ))}
              </div>
              <button type="button" className="slider__arrow slider__arrow--prev" aria-label="Previous slide" onClick={() => go(i - 1)}>
                <Arrow dir="prev" />
              </button>
              <button type="button" className="slider__arrow slider__arrow--next" aria-label="Next slide" onClick={() => go(i + 1)}>
                <Arrow dir="next" />
              </button>
            </div>
          </div>

          <div className="slider__controls">
            <span className="slider__count" aria-hidden="true">
              <b>{pad(i + 1)}</b> / {pad(count)}
            </span>
            {/* Thumbnails on wider screens, dots on phones (CSS swaps the look) */}
            <div className="slider__dots">
              {heroSlides.map((s, n) => (
                <button
                  key={s.image}
                  type="button"
                  className={`slider__dot ${n === i ? "is-active" : ""}`}
                  aria-label={`Show slide ${n + 1}: ${s.alt}`}
                  aria-current={n === i}
                  onClick={() => go(n)}
                >
                  <img className="slider__thumb" src={s.image} alt="" loading="lazy" draggable="false" />
                  {/* key restarts the progress fill whenever the slide changes */}
                  {n === i && <span key={i} className="slider__progress" style={{ animationDuration: `${DELAY}ms` }} />}
                </button>
              ))}
            </div>
            <button type="button" className="slider__pause" aria-label={stopped ? "Play slideshow" : "Pause slideshow"} onClick={() => setStopped(!stopped)}>
              {stopped ? (
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /></svg>
              )}
            </button>
          </div>
        </div>

        <div className="hero__donate">
          <DonateCard />
        </div>
      </div>
    </section>
  );
}
