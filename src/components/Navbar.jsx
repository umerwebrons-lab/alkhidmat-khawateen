import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { navGroups, menuLinks, menuFeature } from "../data/content.js";
import { useAuth } from "../lib/auth.jsx";
import { initials } from "../lib/format.js";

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

const UserIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="8.5" r="3.8" />
    <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
  </svg>
);

function AccountMenu({ user, logout }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const away = (e) => !box.current?.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div className="acct-menu" ref={box}>
      <button
        type="button"
        className="acct-menu__btn"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
        <span className="acct-menu__name">{user.name.split(" ")[0]}</span>
        <Chevron />
        <span className="sr-only">Account menu</span>
      </button>
      {open && (
        <div className="acct-menu__panel">
          <div className="acct-menu__who">
            <b>{user.name}</b>
            <small>{user.email}</small>
          </div>
          <Link to="/account">My donations</Link>
          <Link to="/account?tab=profile">Profile &amp; security</Link>
          <button
            type="button"
            onClick={async () => {
              setOpen(false);
              await logout();
              navigate("/");
            }}
          >
            Log out
          </button>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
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
  const feature = openGroup ? menuFeature(openGroup) : null;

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
          {user ? (
            <AccountMenu user={user} logout={logout} />
          ) : (
            <>
              <Link to="/login" className="nav__login">
                <UserIcon />
                <span>Log in</span>
              </Link>
              <Link to="/register" className="btn btn--outline btn--sm nav__register">
                Register
              </Link>
            </>
          )}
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
          <div className={`nav__mega-grid ${feature ? "has-feature" : ""}`}>
            {openGroup.mega.map((col) => (
              <div className={`nav__mega-col ${col.wide ? "is-wide" : ""} ${col.auto === "posts" ? "is-posts" : ""}`} key={col.title + (col.auto || "")}>
                <span className="nav__mega-title">{col.title}</span>
                <div className="nav__mega-links">
                  {menuLinks(col).map((l) => (
                    <Link
                      key={l.label + l.to}
                      to={l.to}
                      className={`nav__mega-link ${l.icon ? "has-icon" : ""} ${l.post ? "is-post" : ""}`}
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
            {feature && (
              <Link
                to={feature.to || "/"}
                className="nav__mega-feature"
                onClick={() => setMega(null)}
              >
                {feature.image && <img src={feature.image} alt="" />}
                <div>
                  {feature.eyebrow && <small className="nav__mega-eyebrow">{feature.eyebrow}</small>}
                  <b>{feature.title}</b>
                  <span>{feature.text}</span>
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
            {/* the phone menu keeps to page links; the newest posts are one tap away on Latest Activity */}
            {g.mega?.filter((col) => col.auto !== "posts").map((col) =>
              menuLinks(col).map((l) => (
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
        <div className="nav__drawer-account">
          {user ? (
            <>
              <div className="nav__drawer-user">
                <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
                <span>
                  <b>{user.name}</b>
                  <small>{user.email}</small>
                </span>
              </div>
              <Link to="/account" className="nav__drawer-sub" onClick={() => setOpen(false)}>My donations</Link>
              <Link to="/account?tab=profile" className="nav__drawer-sub" onClick={() => setOpen(false)}>Profile &amp; security</Link>
              <button
                type="button"
                className="nav__drawer-sub nav__drawer-logout"
                onClick={async () => {
                  setOpen(false);
                  await logout();
                  navigate("/");
                }}
              >
                Log out
              </button>
            </>
          ) : (
            <div className="nav__drawer-auth">
              <Link to="/login" className="btn btn--outline" onClick={() => setOpen(false)}>Log in</Link>
              <Link to="/register" className="btn btn--outline" onClick={() => setOpen(false)}>Register</Link>
            </div>
          )}
        </div>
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
