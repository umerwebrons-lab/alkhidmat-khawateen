import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { reachStats, site } from "../data/content.js";
import { useAuth } from "../lib/auth.jsx";
import { DEMO } from "../lib/demo.js";

const perks = [
  "Every gift in one place, from your first pledge onwards",
  "Download official PDF receipts for your records",
  "Your details filled in for you next time you give",
];

const stats = reachStats.slice(0, 3);

const trust = [
  { label: "Private & secure", d: "M12 3 5 6v5.5c0 4.2 2.9 7.6 7 9.5 4.1-1.9 7-5.3 7-9.5V6l-7-3Zm-1.2 11.4-2.6-2.6 1.1-1.1 1.5 1.5 3.6-3.6 1.1 1.1-4.7 4.7Z" },
  { label: "Official receipts", d: "M7 3h10a1 1 0 0 1 1 1v17l-3-2-3 2-3-2-3 2V4a1 1 0 0 1 1-1Zm2 5v1.6h6V8H9Zm0 3.5v1.6h6v-1.6H9Z" },
  { label: "Meezan Bank payments", d: "M3 9.5 12 4l9 5.5V11H3V9.5ZM5 12h2v6H5v-6Zm4 0h2v6H9v-6Zm4 0h2v6h-2v-6Zm4 0h2v6h-2v-6ZM3 19h18v2H3v-2Z" },
];

/** Two-panel page for login, register and password pages. */
export default function AuthShell({ title, intro, children, aside = true }) {
  return (
    <section className="auth">
      <div className="auth__deco" aria-hidden="true">
        <span className="auth__deco-star auth__deco-star--tl" />
        <span className="auth__deco-star auth__deco-star--br" />
        <span className="auth__deco-ring auth__deco-ring--bl" />
        <span className="auth__deco-ring auth__deco-ring--tr" />
      </div>
      <div className="container auth__inner">
        {aside && (
          <div className="auth__aside">
            <img className="auth__photo" src="/images/work/education/g2.jpg" alt="" />
            <span className="auth__pattern" aria-hidden="true" />
            <div className="auth__aside-body">
              <Link to="/" className="auth__brand" aria-label="Alkhidmat Khawateen home">
                <img src="/images/logo-mark.png" alt="" width="40" height="40" />
                <span>
                  <b>Alkhidmat <em>Khawateen</em></b>
                  <small>Trust Pakistan</small>
                </span>
              </Link>
              <div className="auth__aside-main">
                <span className="eyebrow">Donor account</span>
                <h2>
                  Your giving, <em>all in one place</em>
                </h2>
                <ul className="auth__perks">
                  {perks.map((p) => (
                    <li key={p}>
                      <Tick />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
              <dl className="auth__stats">
                {stats.map((s) => (
                  <div key={s.label}>
                    <dt>{s.value}</dt>
                    <dd>{s.label}</dd>
                  </div>
                ))}
              </dl>
              <figure className="auth__quote">
                <blockquote>Women helping women, with dignity, transparency and care.</blockquote>
                <figcaption>Our promise to every donor</figcaption>
              </figure>
              <p className="auth__help">
                Need help? Call <a href={`tel:${site.phone.replace(/\D/g, "")}`}>{site.phone}</a>
              </p>
            </div>
          </div>
        )}
        <div className="auth__card">
          <div className="auth__card-top">
            <span className="auth__badge" aria-hidden="true">
              <img src="/images/logo-mark.png" alt="" width="28" height="28" />
            </span>
            <Link to="/" className="auth__back">
              ← Back to website
            </Link>
          </div>
          <h1 className="auth__title">{title}</h1>
          {intro && <p className="auth__intro">{intro}</p>}
          <Unavailable>{children}</Unavailable>
          <ul className="auth__trust">
            {trust.map((x) => (
              <li key={x.label}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                  <path d={x.d} />
                </svg>
                {x.label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** On hosts without the PHP API (GitHub Pages, the offline single file) accounts can't work. */
function Unavailable({ children }) {
  const { status } = useAuth();
  if (status === "loading") return <div className="auth__loading" aria-busy="true"><span className="spinner" /> Loading…</div>;
  if (status === "offline" && DEMO)
    return (
      <>
        <p className="preview-tag" role="status">
          <b>Preview</b> You can try these screens. Accounts only work on the live server, so nothing is sent or saved.
        </p>
        {children}
      </>
    );
  if (status === "offline")
    return (
      <div className="notice notice--info" role="status">
        <b>Donor accounts are not available on this copy of the site.</b>
        <p>
          They work on the live site. You can still <Link to="/donate">make a pledge</Link> or call {site.phone} about a
          past donation.
        </p>
      </div>
    );
  return children;
}

export const Tick = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m5 12.5 4.2 4.2L19 7" />
  </svg>
);

export function FormError({ children }) {
  if (!children) return null;
  return (
    <div className="form-error" role="alert">
      {children}
    </div>
  );
}

export function Divider({ children = "or" }) {
  return (
    <div className="auth__divider">
      <span>{children}</span>
    </div>
  );
}

/** Text input with label, error text tied to it via aria-describedby. */
export function Field({ label, error, hint, id, ...props }) {
  const auto = useId();
  const fid = id || auto;
  return (
    <div className={`fld ${error ? "has-error" : ""}`}>
      <label className="label" htmlFor={fid}>
        {label}
      </label>
      <input
        id={fid}
        className="field"
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error || hint ? `${fid}-msg` : undefined}
        {...props}
      />
      {(error || hint) && (
        <span id={`${fid}-msg`} className={error ? "fld__error" : "fld__hint"}>
          {error || hint}
        </span>
      )}
    </div>
  );
}

export function passwordScore(p) {
  if (!p) return 0;
  if (p.length < 8 || /^\d+$/.test(p)) return 1; // the server refuses these
  let s = 0;
  if (p.length >= 8) s++;
  if (p.length >= 12) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) s++;
  return Math.max(1, s);
}
const strengthWords = ["", "Too weak", "Fair", "Good", "Strong"];

export function PasswordField({ label = "Password", error, meter = false, value, ...props }) {
  const [show, setShow] = useState(false);
  const fid = useId();
  const score = meter ? passwordScore(value) : 0;
  return (
    <div className={`fld ${error ? "has-error" : ""}`}>
      <label className="label" htmlFor={fid}>
        {label}
      </label>
      <div className="pw">
        <input
          id={fid}
          className="field"
          type={show ? "text" : "password"}
          value={value}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={`${fid}-msg`}
          {...props}
        />
        <button type="button" className="pw__toggle" onClick={() => setShow((s) => !s)} aria-pressed={show}>
          {show ? "Hide" : "Show"}
        </button>
      </div>
      {meter && value && (
        <div className={`pw-meter pw-meter--${score}`} aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <b>{strengthWords[score]}</b>
        </div>
      )}
      <span id={`${fid}-msg`} className={error ? "fld__error" : "fld__hint"}>
        {error || (meter ? "At least 8 characters. A short phrase is easy to remember and hard to guess." : "")}
      </span>
    </div>
  );
}

/** Keeps redirects inside the site (no "//evil.com" or absolute URLs). */
export function safeNext(next, fallback = "/account") {
  // Browsers read "\\" as "/" and drop tabs and newlines, so any of those could turn a path into another site
  return next && /^\/(?!\/)[^\\\x00-\x20]*$/.test(next) ? next : fallback;
}
