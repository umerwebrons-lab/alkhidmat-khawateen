import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../lib/auth.jsx";
import { api, apiUrl, post } from "../lib/api.js";
import { donationDate, initials, pkr, shortDate, statusLabel, toDate } from "../lib/format.js";
import { Field, FormError, PasswordField, Tick } from "../components/AuthShell.jsx";
import { donateCauses, site } from "../data/content.js";

const filters = [
  { id: "all", label: "All" },
  { id: "received", label: "Received" },
  { id: "pledged", label: "Awaiting payment" },
  { id: "cancelled", label: "Cancelled" },
];

export default function Account() {
  const { status, user, logout } = useAuth();
  const { pathname, search } = useLocation();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const tab = params.get("tab") === "profile" ? "profile" : "donations";

  if (status === "loading") return <div className="acct-loading"><span className="spinner" /> Loading your account…</div>;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />;

  const first = user.name.split(" ")[0];
  const setTab = (t) => setParams(t === "profile" ? { tab: "profile" } : {}, { replace: true });

  return (
    <>
      <section className="acct-hero">
        <div className="container acct-hero__inner">
          <div className="acct-hero__who">
            <span className="avatar avatar--lg" aria-hidden="true">{initials(user.name)}</span>
            <div>
              <p className="acct-hero__hello">Assalam-o-Alaikum,</p>
              <h1>{first}</h1>
              <p className="acct-hero__meta">
                {user.email}
                {user.verified ? <span className="pill pill--ok"><Tick /> Verified</span> : <span className="pill pill--warn">Not confirmed</span>}
                <span className="acct-hero__since">Donor since {shortDate(user.createdAt)}</span>
              </p>
            </div>
          </div>
          <div className="acct-hero__actions">
            <Link className="btn btn--gold" to="/donate">Donate again</Link>
            <button
              className="btn btn--outline-light"
              onClick={async () => {
                await logout();
                navigate("/", { replace: true });
              }}
            >
              Log out
            </button>
          </div>
        </div>
        <div className="container">
          <div className="acct-tabs" role="tablist" aria-label="Account sections">
            <button role="tab" aria-selected={tab === "donations"} className={tab === "donations" ? "is-active" : ""} onClick={() => setTab("donations")}>
              My donations
            </button>
            <button role="tab" aria-selected={tab === "profile"} className={tab === "profile" ? "is-active" : ""} onClick={() => setTab("profile")}>
              Profile &amp; security
            </button>
          </div>
        </div>
      </section>

      <section className="section acct-body">
        <div className="container">
          {params.get("welcome") && <Banner tone="ok">Welcome, {first}! Your account is ready. We've sent you an email to confirm your address.</Banner>}
          {params.get("reset") && <Banner tone="ok">Your new password is saved.</Banner>}
          {!user.verified && <VerifyBanner />}
          {tab === "donations" ? <Donations /> : <Profile />}
        </div>
      </section>
    </>
  );
}

function Banner({ tone = "info", children }) {
  return (
    <div className={`notice notice--${tone}`} role="status">
      {children}
    </div>
  );
}

function VerifyBanner() {
  const [state, setState] = useState({ phase: "idle", text: "" });
  const resend = async () => {
    setState({ phase: "busy", text: "" });
    try {
      await post("auth/resend.php");
      setState({ phase: "sent", text: "Sent. The link works for 3 days; check your spam folder if you can't see it." });
    } catch (e) {
      setState({ phase: "error", text: e.message });
    }
  };
  return (
    <div className="notice notice--warn verify-banner" role="status">
      <div>
        <b>Please confirm your email address.</b>
        <p>
          Once it's confirmed, donations made with this email (including any recorded at our office) show up here
          automatically.
        </p>
        {state.text && <p className={state.phase === "error" ? "fld__error" : ""}>{state.text}</p>}
      </div>
      {state.phase !== "sent" && (
        <button className="btn btn--outline btn--sm" onClick={resend} disabled={state.phase === "busy"}>
          {state.phase === "busy" ? "Sending…" : "Resend email"}
        </button>
      )}
    </div>
  );
}

/* ---------------- donations ---------------- */

function Donations() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [year, setYear] = useState("all");
  const [q, setQ] = useState("");

  useEffect(() => {
    const ctl = new AbortController();
    api("donations/list.php", { signal: ctl.signal })
      .then((d) => setRows(d.donations))
      .catch((e) => e.name !== "AbortError" && setError(e.message));
    return () => ctl.abort();
  }, []);

  const stats = useMemo(() => {
    const list = rows || [];
    const received = list.filter((d) => d.status === "received");
    const pledged = list.filter((d) => d.status === "pledged");
    const byCause = {};
    for (const d of received) byCause[d.cause] = (byCause[d.cause] || 0) + d.amount;
    const thisYear = String(new Date().getFullYear());
    return {
      total: received.reduce((s, d) => s + d.amount, 0),
      count: received.length,
      yearTotal: received.filter((d) => (d.receivedAt || "").startsWith(thisYear)).reduce((s, d) => s + d.amount, 0),
      thisYear,
      pledgedTotal: pledged.reduce((s, d) => s + d.amount, 0),
      pledgedCount: pledged.length,
      causes: Object.entries(byCause).sort((a, b) => b[1] - a[1]),
      years: [...new Set(list.map((d) => String(toDate(donationDate(d)).getFullYear())))].sort().reverse(),
      counts: Object.fromEntries(filters.map((f) => [f.id, f.id === "all" ? list.length : list.filter((d) => d.status === f.id).length])),
    };
  }, [rows]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (rows || []).filter(
      (d) =>
        (filter === "all" || d.status === filter) &&
        (year === "all" || String(toDate(donationDate(d)).getFullYear()) === year) &&
        (!needle || [d.ref, d.receiptNo, d.cause, d.gift].some((v) => v && v.toLowerCase().includes(needle)))
    );
  }, [rows, filter, year, q]);

  if (error) return <FormError>{error}</FormError>;
  if (!rows)
    return (
      <div className="acct-loading">
        <span className="spinner" /> Loading your donations…
      </div>
    );
  if (!rows.length) return <EmptyState />;

  const top = stats.causes[0]?.[1] || 1;

  return (
    <>
      <div className="acct-stats">
        <Stat label="Total given" value={pkr(stats.total)} note={`${stats.count} donation${stats.count === 1 ? "" : "s"} received`} accent />
        <Stat label={`Given in ${stats.thisYear}`} value={pkr(stats.yearTotal)} note="Received this calendar year" />
        <Stat
          label="Awaiting payment"
          value={pkr(stats.pledgedTotal)}
          note={stats.pledgedCount ? `${stats.pledgedCount} pledge${stats.pledgedCount === 1 ? "" : "s"} to complete` : "Nothing outstanding"}
        />
        <Stat label="Causes supported" value={stats.causes.length} note={stats.causes[0] ? `Most to ${stats.causes[0][0]}` : "Your first receipt will show here"} />
      </div>

      {stats.causes.length > 1 && (
        <div className="acct-card acct-split">
          <h2 className="acct-card__title">Where your giving went</h2>
          <ul className="cause-bars">
            {stats.causes.map(([name, amt]) => (
              <li key={name}>
                <span className="cause-bars__name">{name}</span>
                <span className="cause-bars__track">
                  <span style={{ width: `${Math.max(4, (amt / top) * 100)}%` }} />
                </span>
                <b>{pkr(amt)}</b>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="acct-card">
        <div className="acct-toolbar">
          <h2 className="acct-card__title">Donation history</h2>
          <div className="seg" role="group" aria-label="Filter by status">
            {filters.map((f) => (
              <button key={f.id} className={filter === f.id ? "is-active" : ""} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                {f.label} <span>{stats.counts[f.id]}</span>
              </button>
            ))}
          </div>
          <div className="acct-toolbar__search">
            <select className="field" aria-label="Year" value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="all">All years</option>
              {stats.years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
            <input className="field" type="search" placeholder="Search reference or cause" aria-label="Search donations" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>

        {shown.length ? (
          <div className="dtable" role="table" aria-label="Your donations">
            <div className="dtable__head" role="row">
              <span role="columnheader">Date</span>
              <span role="columnheader">Cause</span>
              <span role="columnheader">Reference</span>
              <span role="columnheader">Method</span>
              <span role="columnheader" className="num">Amount</span>
              <span role="columnheader">Status</span>
              <span role="columnheader"><span className="sr-only">Actions</span></span>
            </div>
            {shown.map((d) => (
              <DonationRow key={d.id} d={d} />
            ))}
          </div>
        ) : (
          <p className="muted acct-none">No donations match these filters.</p>
        )}
        <p className="acct-foot muted">
          Made a donation that isn't listed? Gifts made with another email, or recorded before you registered, can be added
          by our team: call {site.phone} with your reference or bank slip.
        </p>
      </div>
    </>
  );
}

function Stat({ label, value, note, accent }) {
  return (
    <div className={`acct-stat ${accent ? "is-accent" : ""}`}>
      <span className="acct-stat__label">{label}</span>
      <b className="acct-stat__value">{value}</b>
      <span className="acct-stat__note">{note}</span>
    </div>
  );
}

function DonationRow({ d }) {
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");
  // Finish the card payment of an unpaid donation on the bank's page (the bank is asked first, so nobody pays twice)
  const complete = async () => {
    setPaying(true);
    setPayError("");
    try {
      const r = await post("donations/pay.php", { ref: d.ref });
      if (r.payUrl) return window.location.assign(r.payUrl);
      window.location.reload(); // the earlier attempt had gone through: show it as received
    } catch (e) {
      setPayError(e.message);
      setPaying(false);
    }
  };
  const again = donateCauses.some((c) => c.id === d.causeId) ? `/donate?cause=${d.causeId}&amount=${d.amount}` : "/donate";
  return (
    <div className={`dtable__row is-${d.status}${d.payable ? " is-payable" : ""}`} role="row">
      <span role="cell" className="dtable__date" data-label="Date">{shortDate(donationDate(d))}</span>
      <span role="cell" className="dtable__cause" data-label="Cause">
        <b>{d.cause}</b>
        {d.gift && <small>{d.gift}</small>}
      </span>
      <span role="cell" className="dtable__ref" data-label="Reference">
        {d.receiptNo ? (
          <>
            <b>{d.receiptNo}</b>
            <small>{d.ref}</small>
          </>
        ) : (
          <b>{d.ref}</b>
        )}
      </span>
      <span role="cell" data-label="Method">{d.methodLabel}</span>
      <span role="cell" className="num dtable__amt" data-label="Amount">{pkr(d.amount)}</span>
      <span role="cell" data-label="Status">
        <span className={`status status--${d.status}`}>{statusLabel[d.status]}</span>
        {d.payable && d.paymentState === "declined" && <small className="muted" style={{ display: "block" }}>{d.paymentNote ? `Bank: ${d.paymentNote}` : "The last card attempt did not go through"}</small>}
        {payError && <small className="fld__error" role="alert" style={{ display: "block" }}>{payError}</small>}
      </span>
      <span role="cell" className="dtable__actions">
        {d.payable && (
          <button type="button" className="btn btn--sm btn--primary" disabled={paying} onClick={complete}>
            {paying ? "Opening…" : "Complete payment"}
          </button>
        )}
        {d.status !== "cancelled" && (
          <a className="btn btn--sm btn--outline dl-btn" href={apiUrl(`donations/pdf.php?id=${d.id}`)} download>
            <DownloadIcon />
            {d.status === "received" ? "Receipt" : "Pledge"} <span className="sr-only">PDF for {d.ref}</span>
          </a>
        )}
        <Link className="btn btn--sm btn--ghost" to={again}>
          Give again
        </Link>
      </span>
    </div>
  );
}

export const DownloadIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14" />
  </svg>
);

function EmptyState() {
  return (
    <div className="acct-card acct-empty">
      <span className="acct-empty__ic" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z" />
        </svg>
      </span>
      <h2>No donations here yet</h2>
      <p className="muted">
        Pledges you make while logged in appear here straight away, and receipts follow once your payment reaches us.
        Gave before with this email? Confirm your address and those gifts will join your account.
      </p>
      <div className="flex-wrap-gap" style={{ justifyContent: "center" }}>
        <Link className="btn btn--primary" to="/donate">Make a donation</Link>
        <Link className="btn btn--outline" to="/zakat">Calculate Zakat</Link>
      </div>
    </div>
  );
}

/* ---------------- profile ---------------- */

function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || "" });
  const [msg, setMsg] = useState({ text: "", field: null, ok: false });
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const data = await post("account/update.php", form);
      setUser(data.user);
      setMsg({ text: "Saved.", ok: true });
    } catch (err) {
      setMsg({ text: err.message, field: err.field });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="acct-profile">
      <form className="acct-card" onSubmit={save} noValidate>
        <h2 className="acct-card__title">Your details</h2>
        <p className="muted acct-card__sub">These appear on your receipts.</p>
        <div className="form-grid form-grid--2">
          <Field label="Full name" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={msg.field === "name" ? msg.text : ""} />
          <Field label="Phone" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <Field label="Email" value={user.email} readOnly disabled hint="To change your email, contact us; your receipts are tied to it." />
        <div className="acct-form-foot">
          {msg.text && !msg.field && <span className={msg.ok ? "ok-text" : "fld__error"} role="status">{msg.text}</span>}
          <button className="btn btn--primary" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
        </div>
      </form>

      <div className="acct-card">
        <h2 className="acct-card__title">Sign-in methods</h2>
        <ul className="signin-list">
          <li>
            <span className="signin-list__ic"><GoogleG /></span>
            <span>
              <b>Google</b>
              <small>{user.google ? "Connected: you can sign in with Google." : "Not connected. Use \"Continue with Google\" on the login page with this email to connect it."}</small>
            </span>
            <span className={`pill ${user.google ? "pill--ok" : ""}`}>{user.google ? "On" : "Off"}</span>
          </li>
          <li>
            <span className="signin-list__ic">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
                <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
              </svg>
            </span>
            <span>
              <b>Password</b>
              <small>{user.hasPassword ? "Set." : "Not set yet: add one below to log in with your email too."}</small>
            </span>
            <span className={`pill ${user.hasPassword ? "pill--ok" : ""}`}>{user.hasPassword ? "On" : "Off"}</span>
          </li>
        </ul>
        <PasswordForm />
      </div>
    </div>
  );
}

function PasswordForm() {
  const { user, setUser } = useAuth();
  const [f, setF] = useState({ current: "", password: "", confirm: "" });
  const [msg, setMsg] = useState({ text: "", field: null, ok: false });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (f.password !== f.confirm) return setMsg({ text: "The two new passwords don't match.", field: "confirm" });
    setBusy(true);
    try {
      const data = await post("account/password.php", { current: f.current, password: f.password });
      setUser(data.user);
      setF({ current: "", password: "", confirm: "" });
      setMsg({ text: user.hasPassword ? "Password changed." : "Password added.", ok: true });
    } catch (err) {
      setMsg({ text: err.message, field: err.field });
    } finally {
      setBusy(false);
    }
  };
  const err = (k) => (msg.field === k ? msg.text : "");

  return (
    <form onSubmit={submit} noValidate className="pw-form">
      <h3>{user.hasPassword ? "Change password" : "Add a password"}</h3>
      {user.hasPassword && (
        <PasswordField label="Current password" autoComplete="current-password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} error={err("current")} />
      )}
      <div className="form-grid form-grid--2">
        <PasswordField label="New password" autoComplete="new-password" meter value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} error={err("password")} />
        <PasswordField label="Type it again" autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} error={err("confirm")} />
      </div>
      <div className="acct-form-foot">
        {msg.text && !msg.field && <span className={msg.ok ? "ok-text" : "fld__error"} role="status">{msg.text}</span>}
        <button className="btn btn--outline" disabled={busy || !f.password}>{busy ? "Saving…" : user.hasPassword ? "Change password" : "Add password"}</button>
      </div>
    </form>
  );
}

export const GoogleG = () => (
  <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);
