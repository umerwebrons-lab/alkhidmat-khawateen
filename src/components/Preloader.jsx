import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { inPreviewFrame } from "../lib/siteContent.js";

// Branded preloader: a full-screen intro on first load, then a short light veil on every page change.
// The intro reacts to the pointer (the logo tile tilts, the glow follows), a click on the logo sends out a ripple,
// and "Skip" lets a visitor in at once. Progress eases towards the real load state (page + fonts), never past 90%
// until both are ready. index.html carries a static copy of the first frame (#boot) so nothing flashes before React.
const MIN_MS = 1700;
const MIN_REDUCED_MS = 500;
const ROUTE_MS = 520;
// The app remounts when CMS content changes: the intro belongs to the page load, so it must not play again.
let introDone = false;
const messages = ["Empowering women", "Uplifting communities", "Serving with dignity"];

export default function Preloader() {
  const { pathname } = useLocation();
  const [phase, setPhase] = useState(() => (introDone || inPreviewFrame() ? "off" : "on")); // on → leaving → off
  const [pct, setPct] = useState(0);
  const [route, setRoute] = useState(false);
  const [msg, setMsg] = useState(0);
  const [ripples, setRipples] = useState([]);
  const root = useRef(null);
  const skip = useRef(false);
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
    const cap = setTimeout(() => { loaded = true; fonts = true; }, 6000);
    let value = 0;
    let raf;
    const tick = (now) => {
      const t = now - start;
      const ready = loaded && fonts && t >= min;
      const target = skip.current || ready ? 100 : Math.min(90, (t / min) * 90);
      value += (target - value) * (skip.current ? 0.4 : 0.1);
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
    const t = setTimeout(() => setPhase("off"), 1100);
    return () => clearTimeout(t);
  }, [phase]);

  // no scrolling behind the intro
  useEffect(() => {
    if (phase === "off") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [phase]);

  // rotating line under the wordmark
  useEffect(() => {
    if (phase !== "on") return;
    const t = setInterval(() => setMsg((m) => (m + 1) % messages.length), 900);
    return () => clearInterval(t);
  }, [phase]);

  // page changes after the intro
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (phase !== "off") return;
    setRoute(true);
    const t = setTimeout(() => setRoute(false), ROUTE_MS);
    return () => clearTimeout(t);
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  const onMove = (e) => {
    const el = root.current;
    if (!el) return;
    const x = e.clientX / window.innerWidth - 0.5;
    const y = e.clientY / window.innerHeight - 0.5;
    el.style.setProperty("--px", x.toFixed(3));
    el.style.setProperty("--py", y.toFixed(3));
    el.style.setProperty("--gx", `${((x + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty("--gy", `${((y + 0.5) * 100).toFixed(1)}%`);
  };

  const ripple = () => {
    const id = performance.now();
    setRipples((r) => [...r, id]);
    setTimeout(() => setRipples((r) => r.filter((x) => x !== id)), 1200);
  };

  return (
    <>
      {phase !== "off" && (
        <div
          ref={root}
          className={`pl${phase === "leaving" ? " pl--leaving" : ""}`}
          role="status"
          aria-live="polite"
          aria-label="Loading Alkhidmat Khawateen"
          onPointerMove={onMove}
        >
          <div className="pl__grid" aria-hidden="true" />
          <div className="pl__glow" aria-hidden="true" />
          <span className="pl__orb pl__orb--a" aria-hidden="true" />
          <span className="pl__orb pl__orb--b" aria-hidden="true" />

          <div className="pl__core">
            <button type="button" className="pl__mark" onClick={ripple} aria-label="Alkhidmat Khawateen logo">
              <span className="pl__ring" aria-hidden="true" />
              <span className="pl__orbit pl__orbit--1" aria-hidden="true"><i /></span>
              <span className="pl__orbit pl__orbit--2" aria-hidden="true"><i /></span>
              {ripples.map((id) => <span key={id} className="pl__ripple" aria-hidden="true" />)}
              <span className="pl__tile">
                <img src="/images/logo-mark.png" alt="" width="104" height="104" draggable="false" />
                <span className="pl__shine" aria-hidden="true" />
              </span>
            </button>

            <p className="pl__name">Alkhidmat <em>Khawateen</em></p>
            <p className="pl__line" key={msg}>{messages[msg]}</p>

            <div className="pl__meter" aria-hidden="true">
              <span className="pl__bar"><i style={{ width: `${pct}%` }} /></span>
              <span className="pl__pct">{Math.round(pct)}<small>%</small></span>
            </div>
          </div>

          <button type="button" className="pl__skip" onClick={() => { skip.current = true; }}>Skip intro</button>
        </div>
      )}
      <div className={`pl-route${route ? " pl-route--on" : ""}`} aria-hidden="true">
        <span className="pl-route__bar" />
        <span className="pl-route__badge">
          <span className="pl-route__ring" />
          <img src="/images/logo-mark.png" alt="" width="44" height="44" draggable="false" />
        </span>
      </div>
    </>
  );
}
