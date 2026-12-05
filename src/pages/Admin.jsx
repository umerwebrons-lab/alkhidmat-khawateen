import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../lib/auth.jsx";
import { api, apiUrl, post } from "../lib/api.js";
import { pkr, shortDate, statusLabel, today } from "../lib/format.js";
import { Field, FormError } from "../components/AuthShell.jsx";
import { DownloadIcon } from "./Account.jsx";
import { donateCauses } from "../data/content.js";

const METHODS = [
  ["bank", "Bank Transfer"],
  ["jazzcash", "JazzCash"],
  ["easypaisa", "EasyPaisa"],
  ["card", "Debit / Credit Card"],
  ["cash", "Cash"],
  ["cheque", "Cheque"],
];
const STATUS_TABS = [
  ["", "All"],
  ["pledged", "Awaiting payment"],
  ["received", "Received"],
  ["cancelled", "Cancelled"],
];

export default function Admin() {
  const { status, user } = useAuth();
  const { pathname } = useLocation();
  const [tab, setTab] = useState("donations");

  if (status === "loading") return <div className="acct-loading"><span className="spinner" /> Loading…</div>;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />;
  if (!user.isAdmin)
    return (
      <section className="section">
        <div className="container acct-narrow">
          <FormError>This page is for Alkhidmat Khawateen staff. If you work with us, ask the site admin to add your (confirmed) email.</FormError>
          <Link className="btn btn--outline" to="/account">Go to my account</Link>
        </div>
      </section>
    );

  return (
    <>
      <section className="acct-hero acct-hero--admin">
        <div className="container acct-hero__inner">
          <div>
            <p className="acct-hero__hello">Staff</p>
            <h1>Donations admin</h1>
            <p className="acct-hero__meta">Confirm payments, issue receipts and record office donations.</p>
          </div>
          <div className="acct-hero__actions">
            <Link className="btn btn--outline-light" to="/account">My account</Link>
          </div>
        </div>
        <div className="container">
          <div className="acct-tabs" role="tablist">
            <button role="tab" aria-selected={tab === "donations"} className={tab === "donations" ? "is-active" : ""} onClick={() => setTab("donations")}>Donations</button>
            <button role="tab" aria-selected={tab === "messages"} className={tab === "messages" ? "is-active" : ""} onClick={() => setTab("messages")}>Messages</button>
          </div>
        </div>
      </section>
      <section className="section acct-body">
        <div className="container">{tab === "donations" ? <AdminDonations /> : <Messages />}</div>
      </section>
    </>
  );
}

function AdminDonations() {
  const [status, setStatus] = useState("pledged");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null); // donation being edited
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => {
    const p = new URLSearchParams({ status, q: query, page: String(page) });
    return api(`admin/donations.php?${p}`)
      .then((d) => {
        setData(d);
        setError("");
      })
      .catch((e) => setError(e.message));
  }, [status, query, page]);

  useEffect(() => {
    load();
  }, [load]);

  // search after typing stops
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(q.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const s = data?.summary || {};
  const sum = (k) => s[k] || { count: 0, total: 0 };

  return (
    <>
      <div className="acct-stats">
        <div className="acct-stat is-accent">
          <span className="acct-stat__label">Received</span>
          <b className="acct-stat__value">{pkr(sum("received").total)}</b>
          <span className="acct-stat__note">{sum("received").count} donations with receipts</span>
        </div>
        <div className="acct-stat">
          <span className="acct-stat__label">Awaiting payment</span>
          <b className="acct-stat__value">{pkr(sum("pledged").total)}</b>
          <span className="acct-stat__note">{sum("pledged").count} pledges to check</span>
        </div>
        <div className="acct-stat">
          <span className="acct-stat__label">Cancelled</span>
          <b className="acct-stat__value">{sum("cancelled").count}</b>
          <span className="acct-stat__note">{pkr(sum("cancelled").total)} not received</span>
        </div>
        <button className="acct-stat acct-stat--action" onClick={() => setAdding(true)}>
          <span className="acct-stat__plus" aria-hidden="true">+</span>
          <b>Record office donation</b>
          <span className="acct-stat__note">Cash, cheque or a transfer without a pledge</span>
        </button>
      </div>

      <div className="acct-card">
        <div className="acct-toolbar">
          <h2 className="acct-card__title">All donations</h2>
          <div className="seg" role="group" aria-label="Filter by status">
            {STATUS_TABS.map(([id, label]) => (
              <button
                key={id}
                className={status === id ? "is-active" : ""}
                aria-pressed={status === id}
                onClick={() => {
                  setStatus(id);
                  setPage(1);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="acct-toolbar__search">
            <input className="field" type="search" placeholder="Search name, email, reference, receipt or cause" aria-label="Search donations" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <FormError>{error}</FormError>
        {!data ? (
          <div className="acct-loading"><span className="spinner" /> Loading…</div>
        ) : data.donations.length ? (
          <div className="dtable dtable--admin" role="table" aria-label="Donations">
            <div className="dtable__head" role="row">
              <span role="columnheader">Date</span>
              <span role="columnheader">Donor</span>
              <span role="columnheader">Cause</span>
              <span role="columnheader">Reference</span>
              <span role="columnheader" className="num">Amount</span>
              <span role="columnheader">Status</span>
              <span role="columnheader"><span className="sr-only">Actions</span></span>
            </div>
            {data.donations.map((d) => (
              <div className={`dtable__row is-${d.status}`} role="row" key={d.id}>
                <span role="cell" className="dtable__date" data-label="Date">{shortDate(d.status === "received" ? d.receivedAt : d.createdAt)}</span>
                <span role="cell" className="dtable__cause" data-label="Donor">
                  <b>{d.donorName}{d.anonymous && <em className="tag">anonymous</em>}</b>
                  <small>{d.donorEmail}</small>
                </span>
                <span role="cell" className="dtable__cause" data-label="Cause">
                  <b>{d.cause}</b>
                  <small>{d.gift || d.methodLabel}</small>
                </span>
                <span role="cell" className="dtable__ref" data-label="Reference">
                  <b>{d.receiptNo || d.ref}</b>
                  <small>{d.receiptNo ? d.ref : d.source === "office" ? "Office" : "Website pledge"}</small>
                </span>
                <span role="cell" className="num dtable__amt" data-label="Amount">{pkr(d.amount)}</span>
                <span role="cell" data-label="Status"><span className={`status status--${d.status}`}>{statusLabel[d.status]}</span></span>
                <span role="cell" className="dtable__actions">
                  <button className={`btn btn--sm ${d.status === "pledged" ? "btn--primary" : "btn--outline"}`} onClick={() => setOpen(d)}>
                    {d.status === "pledged" ? "Confirm payment" : "Manage"}
                  </button>
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted acct-none">No donations found.</p>
        )}
        {data && data.pages > 1 && (
          <div className="pager">
            <button className="btn btn--sm btn--ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Newer</button>
            <span>Page {data.page} of {data.pages} · {data.total} donations</span>
            <button className="btn btn--sm btn--ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Older →</button>
          </div>
        )}
      </div>

      {open && (
        <ManageDonation
          key={`${open.id}-${open.status}`}
          d={open}
          onClose={() => setOpen(null)}
          onSaved={(d) => {
            setOpen(d);
            load();
          }}
        />
      )}
      {adding && (
        <RecordDonation
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            setStatus("received");
            setPage(1);
            load();
          }}
        />
      )}
    </>
  );
}

/** Accessible modal: focus moves in, Escape closes, page behind doesn't scroll. */
function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const prev = document.activeElement;
    ref.current?.focus();
    const onKey = (e) => e.key === "Escape" && close.current();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus?.();
    };
  }, []);
  // Portal: the page wrapper animates (transform), which would trap a fixed overlay inside it
  return createPortal(
    <div className="dialog" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog__box" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <div className="dialog__head">
          <h2>{title}</h2>
          <button className="dialog__close" onClick={onClose} aria-label="Close">×</button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}

function ManageDonation({ d, onClose, onSaved }) {
  const [f, setF] = useState({ receivedAt: d.receivedAt || today(), method: d.method, paymentRef: d.paymentRef || "", staffNote: d.staffNote || "", notify: d.status !== "received" });
  const [err, setErr] = useState({ text: "", field: null });
  const [busy, setBusy] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const act = async (action) => {
    if (action === "cancel" && !window.confirm(`Cancel pledge ${d.ref}? The donor will see it as cancelled.`)) return;
    setBusy(action);
    setErr({ text: "", field: null });
    try {
      const body = action === "receive" ? { id: d.id, action, ...f } : { id: d.id, action, staffNote: f.staffNote };
      const res = await post("admin/update.php", body);
      onSaved(res.donation);
    } catch (e) {
      setErr({ text: e.message, field: e.field });
    } finally {
      setBusy("");
    }
  };

  return (
    <Dialog title={`${d.status === "pledged" ? "Confirm payment" : "Donation"} · ${d.ref}`} onClose={onClose}>
      <dl className="dl-grid">
        <div><dt>Donor</dt><dd>{d.donorName}{d.anonymous ? " (anonymous)" : ""}</dd></div>
        <div><dt>Email</dt><dd><a href={`mailto:${d.donorEmail}`}>{d.donorEmail}</a></dd></div>
        <div><dt>Phone</dt><dd>{d.donorPhone ? <a href={`tel:${d.donorPhone}`}>{d.donorPhone}</a> : "—"}</dd></div>
        <div><dt>Account</dt><dd>{d.userId ? "Linked to a donor account" : "Not linked yet"}</dd></div>
        <div><dt>Cause</dt><dd>{d.cause}{d.gift ? ` · ${d.gift}` : ""}</dd></div>
        <div><dt>Amount</dt><dd><b>{pkr(d.amount)}</b></dd></div>
        <div><dt>{d.source === "office" ? "Recorded" : "Pledged"}</dt><dd>{shortDate(d.createdAt)} · {d.methodLabel}</dd></div>
        <div><dt>Status</dt><dd><span className={`status status--${d.status}`}>{statusLabel[d.status]}</span>{d.receiptNo && ` · ${d.receiptNo}`}</dd></div>
        {d.message && <div className="is-wide"><dt>Donor message</dt><dd>{d.message}</dd></div>}
      </dl>

      <FormError>{!err.field && err.text}</FormError>

      {d.status !== "cancelled" && (
        <div className="dialog__section">
          <h3>{d.status === "received" ? "Payment details" : "Mark as received"}</h3>
          <p className="muted">
            {d.status === "received"
              ? "Correct the details if needed. The receipt number stays the same."
              : "Do this once the money is in our account. A receipt number is issued and the donor can download the receipt."}
          </p>
          <div className="form-grid form-grid--2">
            <Field label="Date received" type="date" max={today()} value={f.receivedAt} onChange={set("receivedAt")} error={err.field === "receivedAt" ? err.text : ""} />
            <div className="fld">
              <label className="label" htmlFor="m-method">Paid by</label>
              <select id="m-method" className="field" value={f.method} onChange={set("method")}>
                {METHODS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </div>
            <Field label="Bank / transaction reference (optional)" value={f.paymentRef} onChange={set("paymentRef")} placeholder="e.g. FT2612050042" />
            <Field label="Staff note (not shown to donor)" value={f.staffNote} onChange={set("staffNote")} />
          </div>
          <label className="check">
            <input type="checkbox" checked={f.notify} onChange={set("notify")} />
            <span>Email the donor that their receipt is ready</span>
          </label>
          <div className="dialog__actions">
            <button className="btn btn--primary" onClick={() => act("receive")} disabled={!!busy}>
              {busy === "receive" ? "Saving…" : d.status === "received" ? "Save changes" : "Mark received & issue receipt"}
            </button>
            <a className="btn btn--outline dl-btn" href={apiUrl(`donations/pdf.php?id=${d.id}`)} download>
              <DownloadIcon /> {d.status === "received" ? "Receipt PDF" : "Pledge PDF"}
            </a>
          </div>
        </div>
      )}

      <div className="dialog__danger">
        {d.status === "cancelled" ? (
          <button className="btn btn--outline btn--sm" onClick={() => act("reopen")} disabled={!!busy}>Reopen as pledge</button>
        ) : d.status === "received" ? (
          <button className="btn btn--ghost btn--sm" onClick={() => act("reopen")} disabled={!!busy}>Undo: back to awaiting payment</button>
        ) : (
          <button className="btn btn--ghost btn--sm danger-text" onClick={() => act("cancel")} disabled={!!busy}>Cancel this pledge</button>
        )}
      </div>
    </Dialog>
  );
}

function RecordDonation({ onClose, onSaved }) {
  const [f, setF] = useState({ name: "", email: "", phone: "", causeId: donateCauses[0].id, gift: "", amount: "", method: "cash", receivedAt: today(), paymentRef: "", staffNote: "" });
  const [err, setErr] = useState({ text: "", field: null });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: k === "amount" ? e.target.value.replace(/\D/g, "") : e.target.value });
  const fe = (k) => (err.field === k ? err.text : "");
  const cause = donateCauses.find((c) => c.id === f.causeId);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr({ text: "", field: null });
    try {
      await post("admin/create.php", { ...f, cause: cause.name });
      onSaved();
    } catch (e2) {
      setErr({ text: e2.message, field: e2.field });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog title="Record an office donation" onClose={onClose}>
      <p className="muted">
        For money that reached us without a website pledge. It is saved as received with a new receipt number, and shows in
        the donor's account once they register with this email.
      </p>
      <form onSubmit={submit} noValidate>
        <FormError>{err.field && !["name", "email", "amount", "receivedAt"].includes(err.field) ? err.text : !err.field && err.text}</FormError>
        <div className="form-grid form-grid--2">
          <Field label="Donor name" value={f.name} onChange={set("name")} error={fe("name")} />
          <Field label="Donor email" type="email" value={f.email} onChange={set("email")} error={fe("email")} />
          <Field label="Phone (optional)" type="tel" value={f.phone} onChange={set("phone")} />
          <div className="fld">
            <label className="label" htmlFor="r-cause">Cause</label>
            <select id="r-cause" className="field" value={f.causeId} onChange={(e) => setF({ ...f, causeId: e.target.value, gift: "" })}>
              {donateCauses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          {cause.options.some((o) => o.label) && (
            <div className="fld">
              <label className="label" htmlFor="r-gift">Package (optional)</label>
              <select
                id="r-gift"
                className="field"
                value={f.gift}
                onChange={(e) => {
                  const o = cause.options.find((x) => x.label === e.target.value);
                  setF({ ...f, gift: e.target.value, amount: o ? String(o.amount) : f.amount });
                }}
              >
                <option value="">None</option>
                {cause.options.filter((o) => o.label).map((o) => <option key={o.label} value={o.label}>{o.label} ({pkr(o.amount)})</option>)}
              </select>
            </div>
          )}
          <Field label="Amount (PKR)" inputMode="numeric" value={f.amount} onChange={set("amount")} error={fe("amount")} />
          <div className="fld">
            <label className="label" htmlFor="r-method">Paid by</label>
            <select id="r-method" className="field" value={f.method} onChange={set("method")}>
              {METHODS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </div>
          <Field label="Date received" type="date" max={today()} value={f.receivedAt} onChange={set("receivedAt")} error={fe("receivedAt")} />
          <Field label="Cheque / transaction reference (optional)" value={f.paymentRef} onChange={set("paymentRef")} />
          <Field label="Staff note (optional)" value={f.staffNote} onChange={set("staffNote")} />
        </div>
        <div className="dialog__actions">
          <button className="btn btn--primary" disabled={busy}>{busy ? "Saving…" : "Save and issue receipt"}</button>
          <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </Dialog>
  );
}

function Messages() {
  const [kind, setKind] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api(`admin/messages.php?${new URLSearchParams({ kind, page: String(page) })}`).then(setData).catch((e) => setError(e.message));
  }, [kind, page]);

  return (
    <div className="acct-card">
      <div className="acct-toolbar">
        <h2 className="acct-card__title">Messages from the website</h2>
        <div className="seg" role="group" aria-label="Filter messages">
          {[["", "All"], ["contact", "Contact"], ["volunteer", "Volunteers"]].map(([id, label]) => (
            <button key={id} className={kind === id ? "is-active" : ""} aria-pressed={kind === id} onClick={() => { setKind(id); setPage(1); }}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <FormError>{error}</FormError>
      {!data ? (
        <div className="acct-loading"><span className="spinner" /> Loading…</div>
      ) : data.messages.length ? (
        <ul className="msg-list">
          {data.messages.map((m) => (
            <li key={m.id}>
              <div className="msg-list__head">
                <span className={`tag tag--${m.kind}`}>{m.kind === "volunteer" ? "Volunteer" : "Contact"}</span>
                <b>{m.subject}</b>
                <span className="muted">{shortDate(m.created_at)}</span>
              </div>
              <p className="msg-list__from">
                {m.name} · <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}>{m.email}</a>
                {m.phone && <> · <a href={`tel:${m.phone}`}>{m.phone}</a></>}
              </p>
              <p className="msg-list__body">{m.body}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted acct-none">No messages yet.</p>
      )}
      {data && data.pages > 1 && (
        <div className="pager">
          <button className="btn btn--sm btn--ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Newer</button>
          <span>Page {data.page} of {data.pages}</span>
          <button className="btn btn--sm btn--ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Older →</button>
        </div>
      )}
    </div>
  );
}
