import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { site } from "../data/content.js";
import { useAuth } from "../lib/auth.jsx";
import { DEMO } from "../lib/demo.js";

const perks = [
  "Every gift in one place, from your first pledge onwards",
  "Download official PDF receipts for your records",
  "Your details filled in for you next time you give",
];

/** Two-panel page for login, register and password pages. */
export default function AuthShell({ title, intro, children, aside = true }) {
  return (
    <section className="auth">
      <div className="container auth__inner">
        {aside && (
          <div className="auth__aside">
            <img className="auth__photo" src="/images/work/education/g2.jpg" alt="" />
            <div className="auth__aside-body">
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
              <p className="auth__help">
                Need help? Call <a href={`tel:${site.phone.replace(/\D/g, "")}`}>{site.phone}</a>
              </p>
            </div>
          </div>
        )}
        <div className="auth__card">
          <h1 className="auth__title">{title}</h1>
          {intro && <p className="auth__intro">{intro}</p>}
          <Unavailable>{children}</Unavailable>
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
