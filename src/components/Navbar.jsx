import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { navGroups } from "../data/content.js";

const Chevron = ({ className }) => (
  <svg
    className={`nav__chev ${className || ""}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
);

export default function Navbar() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false); // mobile drawer
  const [mega, setMega] = useState(null); // open mega group label
  const closeTimer = useRef(null);

  const enter = (g) => {
    clearTimeout(closeTimer.current);
    setMega(g.mega ? g.label : null);
  };
  const leave = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMega(null), 150);
  };
  const keepOpen = () => clearTimeout(closeTimer.current);

  useEffect(() => {
    setMega(null);
    setOpen(false);
  }, [pathname]);

  // Compact bar + reading-progress line once the page scrolls
  const [scrolled, setScrolled] = useState(false);
  const progress = useRef(null);
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setScrolled(y > 12);
        if (progress.current) progress.current.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        setMega(null);
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isActive = (href) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const openGroup = navGroups.find((g) => g.label === mega);

  return (
    <>
    {/* Outside <header>: its backdrop-filter would trap a fixed-position child */}
    {openGroup && <div className="nav__scrim" aria-hidden="true" onClick={() => setMega(null)} />}
    <header className={`nav ${scrolled ? "is-scrolled" : ""} ${openGroup ? "has-mega" : ""}`}>
      <span className="nav__progress" ref={progress} aria-hidden="true" />
      <div className="container nav__inner" onMouseLeave={leave}>
        <Link
          to="/"
          className="nav__brand"
          aria-label="Alkhidmat Khawateen Trust Pakistan — home"
          onClick={() => setOpen(false)}
        >
          <img
            className="nav__brand-logo"
            src="/images/logo.png"
            alt="Alkhidmat Khawateen Trust Pakistan"
          />
        </Link>

        <nav className="nav__links" aria-label="Primary">
          {navGroups.map((g) =>
            g.mega ? (
              <div
                key={g.label}
                className={`nav__item ${mega === g.label ? "is-open" : ""}`}
                onMouseEnter={() => enter(g)}
              >
                <button
                  type="button"
                  className={`nav__link ${isActive(g.href) ? "is-active" : ""}`}
                  aria-expanded={mega === g.label}
                  onClick={() => setMega(mega === g.label ? null : g.label)}
                >
                  {g.label}
                  <Chevron />
                </button>
              </div>
            ) : (
              <div key={g.label} className="nav__item" onMouseEnter={() => enter(g)}>
                <Link
                  to={g.href}
                  className={`nav__link ${isActive(g.href) ? "is-active" : ""}`}
                >
                  {g.label}
                </Link>
              </div>
            )
          )}
        </nav>

        <div className="nav__actions">
          <Link to="/donate" className="btn btn--primary btn--sm">
            Donate
          </Link>
          <button
            className="nav__burger"
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Desktop mega panel */}
      {openGroup && (
        <div className="container nav__mega-wrap" onMouseEnter={keepOpen} onMouseLeave={leave}>
        <div className="nav__mega">
          <div className={`nav__mega-grid ${openGroup.feature ? "has-feature" : ""}`}>
            {openGroup.mega.map((col) => (
              <div className={`nav__mega-col ${col.wide ? "is-wide" : ""}`} key={col.title}>
                <span className="nav__mega-title">{col.title}</span>
                <div className="nav__mega-links">
                  {col.links.map((l) => (
                    <Link
                      key={l.label}
                      to={l.to}
                      className={`nav__mega-link ${l.icon ? "has-icon" : ""}`}
                      onClick={() => setMega(null)}
                    >
                      {l.icon && (
                        <span className="nav__mega-ic">
                          <img src={l.icon} alt="" />
                        </span>
                      )}
                      <span className="nav__mega-text">
                        <b>{l.label}</b>
                        {l.desc && <span>{l.desc}</span>}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
            {openGroup.feature && (
              <Link
                to={openGroup.feature.to}
                className="nav__mega-feature"
                onClick={() => setMega(null)}
              >
                <img src={openGroup.feature.image} alt="" />
                <div>
                  <b>{openGroup.feature.title}</b>
                  <span>{openGroup.feature.text}</span>
                </div>
              </Link>
            )}
          </div>
        </div>
        </div>
      )}

      {/* Mobile drawer */}
      <div className={`nav__drawer ${open ? "is-open" : ""}`}>
        {navGroups.map((g) => (
          <div className="nav__drawer-group" key={g.label}>
            <Link to={g.href} className="nav__drawer-head" onClick={() => setOpen(false)}>
              {g.label}
            </Link>
            {g.mega?.map((col) =>
              col.links.map((l) => (
                <Link
                  key={l.label}
                  to={l.to}
                  className="nav__drawer-sub"
                  onClick={() => setOpen(false)}
                >
                  {l.label}
                </Link>
              ))
            )}
          </div>
        ))}
        <Link
          to="/donate"
          className="nav__drawer-cta"
          onClick={() => setOpen(false)}
        >
          Donate
        </Link>
      </div>
    </header>
    </>
  );
}
