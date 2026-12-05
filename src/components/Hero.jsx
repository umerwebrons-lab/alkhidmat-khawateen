import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { heroSlides } from "../data/content.js";
import DonateCard from "./DonateCard.jsx";

const count = heroSlides.length;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Full-width hero: donate box on the left, campaign slider (artwork never cropped
// or covered) on the right, over a blurred copy of the current banner.
export default function Hero() {
  const [i, setI] = useState(0);
  const [hover, setHover] = useState(false);
  const [stopped, setStopped] = useState(false);
  const startX = useRef(null);
  const swiped = useRef(false);

  const go = (n) => setI((n + count) % count);

  useEffect(() => {
    if (hover || stopped || reducedMotion()) return;
    const t = setTimeout(() => go(i + 1), 6000);
    return () => clearTimeout(t);
  }, [i, hover, stopped]);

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
  const key = (e) => {
    if (e.key === "ArrowRight") go(i + 1);
    if (e.key === "ArrowLeft") go(i - 1);
  };

  return (
    <section className="hero" aria-label="Campaigns">
      <h1 className="sr-only">Alkhidmat Khawateen Trust Pakistan</h1>
      <div key={heroSlides[i].image} className="hero__bg" style={{ backgroundImage: `url(${heroSlides[i].image})` }} aria-hidden="true" />
      <div className="hero__grid">
      <div className="hero__donate">
        <DonateCard />
      </div>

      <div
        className="slider"
        aria-roledescription="carousel"
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        onKeyDown={key}
      >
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
                className="slider__slide"
                draggable="false"
                tabIndex={n === i ? 0 : -1}
                aria-hidden={n !== i}
                onClick={(e) => swiped.current && e.preventDefault()}
              >
                <img src={s.image} alt={s.alt} draggable="false" />
              </Link>
            ))}
          </div>
          <button type="button" className="slider__arrow slider__arrow--prev" aria-label="Previous slide" onClick={() => go(i - 1)}>‹</button>
          <button type="button" className="slider__arrow slider__arrow--next" aria-label="Next slide" onClick={() => go(i + 1)}>›</button>
        </div>

        <div className="slider__controls">
          {heroSlides.map((s, n) => (
            <button
              key={s.image}
              type="button"
              className={`slider__dot ${n === i ? "is-active" : ""}`}
              aria-label={`Show slide ${n + 1}`}
              aria-current={n === i}
              onClick={() => go(n)}
            />
          ))}
          <button type="button" className="slider__pause" aria-label={stopped ? "Play slideshow" : "Pause slideshow"} onClick={() => setStopped(!stopped)}>
            {stopped ? "▶" : "❚❚"}
          </button>
        </div>
      </div>

      </div>
    </section>
  );
}
