// The CMS app: sign-in, then a sidebar with every tool. Served only at the secret address (see api/cms/app.php).
import { useCallback, useEffect, useRef, useState } from "react";
import { HashRouter, NavLink, Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import { CmsError, get, post, setSignedOutHandler, siteUrl } from "./api.js";
import { CmsDataProvider, useCmsData } from "./data.jsx";
import { Icon, Notice, Spinner, UiProvider } from "./ui.jsx";
import { MediaLibrary } from "./Media.jsx";
import { LinkSuggestions } from "./fields.jsx";
import Pages from "./Pages.jsx";
import Builder from "./Builder.jsx";
import ContentEditor, { ContentIndex } from "./ContentEditor.jsx";
import { Categories, PostEditor, Posts } from "./Blog.jsx";
import { Account, Activity, Dashboard, Donations, Messages, SessionContext, Users } from "./Office.jsx";

// ------------------------------------------------------------------------------------------------ Sign in

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => resolve(window.turnstile);
    s.onerror = () => reject(new Error("The security check could not load."));
    document.head.appendChild(s);
  });
}

function Login({ siteKey, onSignedIn, notice }) {
  const [f, setF] = useState({ username: "", password: "", code: "", website: "" });
  const [step, setStep] = useState("password");
  const [error, setError] = useState(notice || "");
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState("");
  const box = useRef(null);
  const widget = useRef(null);
  const codeInput = useRef(null);

  useEffect(() => {
    if (!siteKey) return;
    let off = false;
    loadTurnstile()
      .then((t) => {
        if (off || !box.current) return;
        widget.current = t.render(box.current, { sitekey: siteKey, callback: setToken, "expired-callback": () => setToken(""), theme: "light" });
      })
      .catch((e) => setError(e.message));
    return () => {
      off = true;
    };
  }, [siteKey]);
  useEffect(() => {
    if (step === "code") codeInput.current?.focus();
  }, [step]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await post("login", { ...f, turnstile: token });
      if (r.needCode) {
        setStep("code");
      } else {
        onSignedIn(r);
        return;
      }
    } catch (err) {
      setError(err.message);
      if (err.field === "code") setF((x) => ({ ...x, code: "" }));
      else if (step === "password") setF((x) => ({ ...x, password: "" }));
      if (widget.current != null) {
        window.turnstile?.reset(widget.current);
        setToken("");
      }
    }
    setBusy(false);
  };

  return (
    <main className="c-login">
      <form className="c-login__box" onSubmit={submit} noValidate>
        <img src="/images/logo.png" alt="Alkhidmat Khawateen Trust" className="c-login__logo" />
        <h1>Website CMS</h1>
        <Notice kind="error">{error}</Notice>
        {step === "password" ? (
          <>
            <label className="c-field"><span className="c-field__label">Username</span>
              <input className="c-input" autoComplete="username" autoCapitalize="none" spellCheck={false} value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} required autoFocus />
            </label>
            <label className="c-field"><span className="c-field__label">Password</span>
              <input className="c-input" type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required />
            </label>
          </>
        ) : (
          <label className="c-field"><span className="c-field__label">6-digit code from your authenticator app</span>
            <input ref={codeInput} className="c-input c-input--code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.replace(/\D/g, "") })} required />
          </label>
        )}
        {/* Left empty by people; filled in by bots */}
        <div className="c-hp" aria-hidden="true">
          <label>Website <input tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} /></label>
        </div>
        {siteKey && <div ref={box} className="c-turnstile" />}
        <button className="btn btn--primary c-login__btn" disabled={busy || (step === "password" ? !f.username || !f.password : f.code.length < 6) || (siteKey && !token)}>
          {busy ? "Checking…" : step === "code" ? "Confirm" : "Sign in"}
        </button>
        {step === "code" && <button type="button" className="c-linkbtn" onClick={() => { setStep("password"); setF({ ...f, password: "", code: "" }); }}>Back</button>}
        <p className="c-login__note">For Alkhidmat Khawateen staff only. Every sign-in is recorded.</p>
      </form>
    </main>
  );
}

// ------------------------------------------------------------------------------------------------ Shell

const NAV = [
  { to: "/", icon: "dashboard", label: "Dashboard", end: true },
  { to: "/pages", icon: "pages", label: "Pages" },
  { to: "/blog", icon: "blog", label: "Blog" },
  { to: "/blog/categories", icon: "tag", label: "Categories", sub: true },
  { to: "/content", icon: "content", label: "Content" },
  { to: "/content/navGroups", icon: "menu", label: "Main menu", sub: true },
  { to: "/content/donateCauses", icon: "donations", label: "Causes and prices", sub: true },
  { to: "/media", icon: "media", label: "Media" },
  { to: "/donations", icon: "donations", label: "Donations", admin: true },
  { to: "/messages", icon: "messages", label: "Messages" },
  { to: "/users", icon: "users", label: "Staff accounts", admin: true },
  { to: "/activity", icon: "activity", label: "Activity" },
  { to: "/account", icon: "account", label: "My account" },
];

function Shell({ session, onSignOut, children }) {
  const { staff, warnings } = session;
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  const pwWarning = warnings.find((w) => w.id === "password");
  return (
    <div className={`c-shell ${open ? "is-open" : ""}`}>
      <aside className="c-side">
        <div className="c-side__brand">
          <img src="/images/logo-mark.png" alt="" />
          <span><b>Alkhidmat Khawateen</b><small>Website CMS</small></span>
        </div>
        <nav aria-label="CMS">
          {NAV.filter((n) => !n.admin || staff.role === "admin").map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end || n.sub} className={({ isActive }) => `c-nav ${n.sub ? "is-sub" : ""} ${isActive ? "is-on" : ""}`}>
              <Icon name={n.icon} size={n.sub ? 16 : 18} /> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="c-side__foot">
          <a className="c-nav" href={siteUrl("/")} target="_blank" rel="noreferrer"><Icon name="globe" /> View website</a>
          <button type="button" className="c-nav" onClick={onSignOut}><Icon name="logout" /> Sign out</button>
          <small className="muted">{staff.name} · {staff.role === "admin" ? "Administrator" : "Editor"}</small>
        </div>
      </aside>
      <div className="c-main">
        <header className="c-topbar">
          <button type="button" className="c-icon-btn" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}><Icon name="menu" /></button>
          <b>Website CMS</b>
        </header>
        {pwWarning && loc.pathname !== "/account" && (
          <div className="c-banner" role="status">
            <Icon name="shield" size={18} /> {pwWarning.text} <NavLink to="/account">Change it now</NavLink>
          </div>
        )}
        <div className="c-page">{children}</div>
      </div>
      {open && <div className="c-scrim" onClick={() => setOpen(false)} />}
    </div>
  );
}

function Ready({ children }) {
  const data = useCmsData();
  if (data.error && !data.ready) return <div className="c-page"><Notice kind="error" action={<button type="button" className="c-linkbtn" onClick={data.reload}>Try again</button>}>{data.error}</Notice></div>;
  if (!data.ready) return <Spinner label="Loading the website content…" />;
  return children;
}

function AdminOnly({ staff, children }) {
  return staff.role === "admin" ? children : <Navigate to="/" replace />;
}

function KeyedContent() {
  const { key } = useParams();
  return <ContentEditor key={key} />;
}

/** Signs out after the server's idle time with no clicks or typing (a warning a minute before). */
function useIdle(seconds, onIdle) {
  const last = useRef(Date.now());
  const [warn, setWarn] = useState(false);
  useEffect(() => {
    if (!seconds) return undefined;
    const bump = () => {
      last.current = Date.now();
      setWarn(false);
    };
    const events = ["mousedown", "keydown", "touchstart", "wheel"];
    events.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    const t = setInterval(() => {
      const idle = (Date.now() - last.current) / 1000;
      if (idle > seconds) onIdle();
      else setWarn(idle > seconds - 60);
    }, 5000);
    return () => {
      events.forEach((e) => window.removeEventListener(e, bump));
      clearInterval(t);
    };
  }, [seconds, onIdle]);
  return warn;
}

export default function CmsApp() {
  const [session, setSession] = useState(null); // { staff, warnings }
  const [boot, setBoot] = useState(null); // { turnstile, idleSeconds } or { error }
  const [notice, setNotice] = useState("");

  useEffect(() => {
    get("me")
      .then((r) => {
        setBoot({ turnstile: r.turnstile, idle: r.idleSeconds });
        if (r.staff) setSession({ staff: r.staff, warnings: r.warnings || [] });
      })
      .catch((e) => setBoot({ error: e instanceof CmsError ? e.message : String(e) }));
  }, []);

  const signedOut = useCallback((why) => {
    setSession(null);
    setNotice(why || "You were signed out. Please sign in again.");
  }, []);
  useEffect(() => {
    setSignedOutHandler(() => signedOut("Your session ended. Please sign in again."));
  }, [signedOut]);

  const signOut = useCallback(async () => {
    try {
      await post("logout");
    } catch {
      /* signed out on this side anyway */
    }
    signedOut("You are signed out.");
  }, [signedOut]);
  const idleOut = useCallback(() => {
    post("logout").catch(() => {});
    signedOut("You were signed out after a while without activity.");
  }, [signedOut]);
  const warnIdle = useIdle(session ? boot?.idle : 0, idleOut);

  if (!boot) return <Spinner label="Opening the CMS…" />;
  if (boot.error) return <main className="c-login"><div className="c-login__box"><Notice kind="error">{boot.error}</Notice></div></main>;
  if (!session) {
    return <Login siteKey={boot.turnstile} notice={notice} onSignedIn={(r) => { setNotice(""); setSession({ staff: r.staff, warnings: r.warnings || [] }); }} />;
  }

  const { staff } = session;
  const framed = (el) => <Shell session={session} onSignOut={signOut}><Ready>{el}</Ready></Shell>;
  return (
    <SessionContext.Provider value={{ ...session, setSession }}>
      <UiProvider>
        <CmsDataProvider key={staff.id}>
          <HashRouter>
            <LinkSuggestions />
            {warnIdle && <div className="c-idle" role="alert">You will be signed out in a minute because nothing has happened for a while. Move the mouse or press a key to stay.</div>}
            <Routes>
              <Route path="/" element={framed(<Dashboard />)} />
              <Route path="/pages" element={framed(<Pages />)} />
              <Route path="/pages/edit/:slug" element={<Ready><Builder /></Ready>} />
              <Route path="/blog" element={framed(<Posts />)} />
              <Route path="/blog/categories" element={framed(<Categories />)} />
              <Route path="/blog/edit/:id" element={framed(<PostEditor />)} />
              <Route path="/content" element={framed(<ContentIndex />)} />
              <Route path="/content/:key" element={framed(<KeyedContent />)} />
              <Route path="/media" element={framed(<MediaLibrary />)} />
              <Route path="/donations" element={framed(<AdminOnly staff={staff}><Donations /></AdminOnly>)} />
              <Route path="/messages" element={framed(<Messages />)} />
              <Route path="/users" element={framed(<AdminOnly staff={staff}><Users /></AdminOnly>)} />
              <Route path="/activity" element={framed(<Activity />)} />
              <Route path="/account" element={framed(<Account />)} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </HashRouter>
        </CmsDataProvider>
      </UiProvider>
    </SessionContext.Provider>
  );
}
