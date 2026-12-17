import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { inPreviewFrame } from "../lib/siteContent.js";

// Branded preloader: a calm full-screen intro on first load (logo, name, tagline, thin progress line), and just a
// thin progress line at the top on every page change. Progress eases towards the real load state (page + fonts),
// never past 90% until both are ready. index.html carries a static copy of the first frame (#boot) so nothing
// flashes before React starts.
const MIN_MS = 1300;
const MIN_REDUCED_MS = 400;
const ROUTE_MS = 520;
// The app remounts when CMS content changes: the intro belongs to the page load, so it must not play again.
let introDone = false;

export default function Preloader() {
  const { pathname } = useLocation();
  const [phase, setPhase] = useState(() => (introDone || inPreviewFrame() ? "off" : "on")); // on → leaving → off
  const [pct, setPct] = useState(0);
  const [route, setRoute] = useState(false);
  const first = useRef(true);

  // the intro: eased progress, finishes when the page and fonts are ready and the minimum time has passed
  useEffect(() => {
    document.getElementById("boot")?.remove();
    if (introDone || inPreviewFrame()) return undefined;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const min = reduced ? MIN_REDUCED_MS : MIN_MS;
    const start = performance.now();
    let loaded = document.readyState === "complete";
    let fonts = !document.fonts;
    const onLoad = () => { loaded = true; };
    if (!loaded) window.addEventListener("load", onLoad, { once: true });
    document.fonts?.ready.then(() => { fonts = true; });
    // never trap a visitor behind a stalled image or font request
    const cap = setTimeout(() => { loaded = true; fonts = true; }, 5000);
    let value = 0;
    let raf;
    const tick = (now) => {
      const t = now - start;
      const ready = loaded && fonts && t >= min;
      const target = ready ? 100 : Math.min(90, (t / min) * 90);
      value += (target - value) * 0.12;
      if (target === 100 && value > 99.4) value = 100;
      setPct(value);
      if (value >= 100) { introDone = true; setPhase("leaving"); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); clearTimeout(cap); window.removeEventListener("load", onLoad); };
  }, []);

  useEffect(() => {
    if (phase !== "leaving") return;
    const t = setTimeout(() => setPhase("off"), 650);
    return () => clearTimeout(t);
  }, [phase]);

  // no scrolling behind the intro
  useEffect(() => {
    if (phase === "off") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [phase]);

  // page changes after the intro
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (phase !== "off") return;
    setRoute(true);
    const t = setTimeout(() => setRoute(false), ROUTE_MS);
    return () => clearTimeout(t);
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {phase !== "off" && (
        <div
          className={`pl${phase === "leaving" ? " pl--leaving" : ""}`}
          role="status"
          aria-live="polite"
          aria-label="Loading Alkhidmat Khawateen"
        >
          <div className="pl__core">
            <span className="pl__mark">
              <img src="/images/logo-mark.png" alt="" width="92" height="92" draggable="false" />
            </span>
            <p className="pl__name">Alkhidmat <em>Khawateen</em></p>
            <p className="pl__line">Empowering Women · Uplifting Communities</p>
            <span className="pl__meter" aria-hidden="true"><i style={{ transform: `scaleX(${(pct / 100).toFixed(3)})` }} /></span>
          </div>
        </div>
      )}
      <div className={`pl-route${route ? " pl-route--on" : ""}`} aria-hidden="true">
        <span className="pl-route__bar" />
      </div>
    </>
  );
}
