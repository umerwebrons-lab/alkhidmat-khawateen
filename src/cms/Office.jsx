// Dashboard, donations, form messages, staff accounts, activity log and "My account".
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { download, get, post } from "./api.js";
import { useCmsData } from "./data.jsx";
import { sectionByKey } from "./collections.js";
import { Icon, Modal, Notice, PageHead, Spinner, useUi, when } from "./ui.jsx";

export const SessionContext = createContext(null);
export const useSession = () => useContext(SessionContext);

const pkr = (n) => `PKR ${Number(n || 0).toLocaleString("en-PK")}`;
const today = () => new Date().toISOString().slice(0, 10);
const METHODS = [
  ["bank", "Bank Transfer"], ["cash", "Cash"], ["cheque", "Cheque"], ["jazzcash", "JazzCash"], ["easypaisa", "EasyPaisa"], ["card", "Debit / Credit Card"],
];

function useLoad(action, query) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const q = JSON.stringify(query || {});
  const load = useCallback(() => {
    get(action, JSON.parse(q)).then((d) => { setData(d); setError(""); }).catch((e) => setError(e.message));
  }, [action, q]);
  useEffect(() => {
    load();
  }, [load]);
  return { data, error, load };
}

function Pager({ data, page, setPage }) {
  if (!data || data.pages <= 1) return null;
  return (
    <div className="pager">
      <button type="button" className="btn btn--sm btn--ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Newer</button>
      <span>Page {data.page} of {data.pages}</span>
      <button type="button" className="btn btn--sm btn--ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Older →</button>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ Dashboard

export function Dashboard() {
  const { staff, warnings } = useSession();
  const data = useCmsData();
  const { data: d, error } = useLoad("dashboard");
  const isAdmin = staff.role === "admin";
  return (
    <>
      <PageHead title={`Assalam-o-Alaikum, ${staff.name.split(" ")[0]}`} text="Manage the whole website from here: pages, menus, programmes, appeals, prices and photos." />
      {warnings.map((w) => <Notice key={w.id} kind="warn" action={<Link className="c-linkbtn" to="/account">My account</Link>}>{w.text}</Notice>)}
      <Notice kind="error">{error}</Notice>

      <div className="c-quick">
        <Link to="/blog/edit/new" className="c-quick__item"><Icon name="blog" size={22} /><b>Write a post</b><span>Latest Activity blog</span></Link>
        <Link to="/pages" className="c-quick__item"><Icon name="pages" size={22} /><b>Edit pages</b><span>Page builder</span></Link>
        <Link to="/content/donateCauses" className="c-quick__item"><Icon name="donations" size={22} /><b>Causes and prices</b><span>Donation amounts and packages</span></Link>
        <Link to="/content/appeals" className="c-quick__item"><Icon name="content" size={22} /><b>Appeals</b><span>Add or edit an appeal</span></Link>
        <Link to="/content/programs" className="c-quick__item"><Icon name="grid" size={22} /><b>Programmes</b><span>Our Work pages</span></Link>
        <Link to="/content/navGroups" className="c-quick__item"><Icon name="menu" size={22} /><b>Main menu</b><span>Mega menu columns and links</span></Link>
        <Link to="/media" className="c-quick__item"><Icon name="media" size={22} /><b>Photos</b><span>Upload and describe</span></Link>
      </div>

      {!d ? <Spinner /> : (
        <div className="c-grid2">
          {isAdmin && (
            <section className="c-card">
              <h2 className="c-card__title">Donations</h2>
              <div className="c-stats">
                <div><span>Waiting for payment</span><b>{d.donations?.pledged?.count || 0}</b><small>{pkr(d.donations?.pledged?.total)}</small></div>
                <div><span>Received</span><b>{d.donations?.received?.count || 0}</b><small>{pkr(d.donations?.received?.total)}</small></div>
              </div>
              {d.recentDonations?.length ? (
                <ul className="c-mini">
                  {d.recentDonations.map((x) => (
                    <li key={x.id}><span>{x.donorName} · {x.cause}</span><b>{pkr(x.amount)}</b><Status s={x.status} /></li>
                  ))}
                </ul>
              ) : <p className="c-empty">No donations yet.</p>}
              <Link to="/donations" className="btn btn--sm btn--outline">All donations</Link>
            </section>
          )}
          <section className="c-card">
            <h2 className="c-card__title">Website</h2>
            <div className="c-stats">
              <div><span>Edited pages</span><b>{d.pages}</b><small>{d.drafts} with unpublished changes</small></div>
              <div><span>Published posts</span><b>{d.postsLive ?? 0}</b><small><Link to="/blog">{d.postsWaiting ?? 0} drafts or scheduled</Link></small></div>
              <div><span>Uploaded photos</span><b>{d.media}</b></div>
              <div><span>Messages this week</span><b>{d.messages7d}</b></div>
              {isAdmin && <div><span>Failed sign-ins (24 h)</span><b className={d.failedLogins24h > 10 ? "c-danger-text" : ""}>{d.failedLogins24h}</b></div>}
            </div>
            <h3 className="c-sub">Recently edited content</h3>
            {d.edited.length ? (
              <ul className="c-mini">
                {d.edited.map((e) => (
                  <li key={e.key}><Link to={`/content/${e.key}`}>{sectionByKey(e.key)?.title || e.key}</Link><span className="muted">{when(e.at)}{e.by ? ` · ${e.by}` : ""}</span></li>
                ))}
              </ul>
            ) : <p className="c-empty">Nothing edited yet: the site uses its built-in wording.</p>}
            {!data.ready && <Spinner />}
          </section>
        </div>
      )}
    </>
  );
}

function Status({ s }) {
  const label = { pledged: "Waiting", received: "Received", cancelled: "Cancelled" }[s] || s;
  return <span className={`c-chip c-chip--${s}`}>{label}</span>;
}

// ------------------------------------------------------------------------------------------------ Donations

export function Donations() {
  const [status, setStatus] = useState("pledged");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data, error, load } = useLoad("donations.list", { status, q: search, page: String(page) });
  const [receiving, setReceiving] = useState(null);
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState(null);
  const { toast, confirm } = useUi();
  useEffect(() => {
    const t = setTimeout(() => { setSearch(q); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const update = async (d, action, extra = {}) => {
    try {
      await post("donations.update", { id: d.id, action, ...extra });
      toast({ cancel: "Pledge cancelled", reopen: "Pledge reopened", note: "Note saved" }[action] || "Saved");
      load();
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const tabs = [["pledged", "Waiting for payment"], ["received", "Received"], ["cancelled", "Cancelled"], ["", "All"]];
  return (
    <>
      <PageHead title="Donations" text="Confirm payments when they reach the bank. The donor then gets a receipt number and can download the receipt from their account.">
        <button type="button" className="btn btn--primary" onClick={() => setAdding(true)}><Icon name="plus" size={16} /> Record a donation</button>
      </PageHead>
      {data?.summary && (
        <div className="c-stats c-stats--row">
          <div><span>Waiting</span><b>{data.summary.pledged?.count || 0}</b><small>{pkr(data.summary.pledged?.total)}</small></div>
          <div><span>Received</span><b>{data.summary.received?.count || 0}</b><small>{pkr(data.summary.received?.total)}</small></div>
          <div><span>Cancelled</span><b>{data.summary.cancelled?.count || 0}</b></div>
        </div>
      )}
      <div className="c-toolbar">
        <div className="c-seg" role="tablist">
          {tabs.map(([v, l]) => <button key={v} type="button" role="tab" aria-selected={status === v} className={status === v ? "is-on" : ""} onClick={() => { setStatus(v); setPage(1); }}>{l}</button>)}
        </div>
        <div className="c-search">
          <Icon name="search" size={16} />
          <input type="search" placeholder="Reference, receipt, name, email or cause" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      <Notice kind="error">{error}</Notice>
      {!data ? <Spinner /> : data.donations.length ? (
        <div className="c-table-wrap">
          <table className="c-table">
            <thead><tr><th>Date</th><th>Reference</th><th>Donor</th><th>Cause</th><th className="num">Amount</th><th>Method</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {data.donations.map((d) => (
                <tr key={d.id} className={open === d.id ? "is-open" : ""}>
                  <td className="muted">{when(d.createdAt)}</td>
                  <td><button type="button" className="c-linkbtn" onClick={() => setOpen(open === d.id ? null : d.id)}>{d.ref}</button>{d.receiptNo && <small className="c-block muted">{d.receiptNo}</small>}</td>
                  <td>{d.donorName}<small className="c-block muted">{d.donorEmail}{d.donorPhone ? ` · ${d.donorPhone}` : ""}</small></td>
                  <td>{d.cause}{d.gift && <small className="c-block muted">{d.gift}</small>}</td>
                  <td className="num"><b>{pkr(d.amount)}</b></td>
                  <td>{d.methodLabel}{d.source === "office" && <small className="c-block muted">Office</small>}</td>
                  <td><Status s={d.status} /></td>
                  <td className="c-actions">
                    {d.status === "pledged" && <button type="button" className="btn btn--sm btn--primary" onClick={() => setReceiving(d)}>Payment received</button>}
                    {d.status === "pledged" && d.method === "card" && (
                      <button type="button" className="btn btn--sm btn--ghost" title="Ask the bank whether this card payment went through" onClick={async () => {
                        try {
                          const r = await post("donations.check", { id: d.id });
                          toast(r.state === "paid" ? "The bank confirms it was paid. A receipt has been issued." : r.state === "pending" ? "The bank has not confirmed this payment yet." : "The bank says this payment did not go through.", r.state === "paid" ? "ok" : "error");
                          load();
                        } catch (e) {
                          toast(e.message, "error");
                        }
                      }}>Check with bank</button>
                    )}
                    {d.status !== "cancelled" && (
                      <button type="button" className="c-icon-btn" title={d.status === "received" ? "Download receipt" : "Download pledge summary"} aria-label="Download PDF"
                        onClick={() => download("donations.pdf", { id: String(d.id) }, `${d.ref}.pdf`).catch((e) => toast(e.message, "error"))}>
                        <Icon name="pages" size={16} />
                      </button>
                    )}
                    {d.status === "pledged" && (
                      <button type="button" className="c-icon-btn c-danger-text" title="Cancel pledge" aria-label="Cancel pledge" onClick={async () => {
                        if (await confirm(`Cancel pledge ${d.ref}? Use this when the donor will not pay.`, { yes: "Cancel pledge", danger: true })) update(d, "cancel");
                      }}><Icon name="close" size={16} /></button>
                    )}
                    {d.status === "cancelled" && <button type="button" className="btn btn--sm btn--ghost" onClick={() => update(d, "reopen")}>Reopen</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {open && <DonationDetails d={data.donations.find((x) => x.id === open)} onNote={(d, note) => update(d, "note", { staffNote: note })} />}
        </div>
      ) : <p className="c-empty">No donations here.</p>}
      <Pager data={data} page={page} setPage={setPage} />
      {receiving && <ReceiveModal d={receiving} onClose={() => setReceiving(null)} onDone={() => { setReceiving(null); load(); }} />}
      {adding && <AddDonation onClose={() => setAdding(false)} onDone={() => { setAdding(false); setStatus("received"); load(); }} />}
    </>
  );
}

function DonationDetails({ d, onNote }) {
  const [note, setNote] = useState(d?.staffNote || "");
  if (!d) return null;
  return (
    <section className="c-card c-detail">
      <h3 className="c-sub">{d.ref}</h3>
      <dl className="c-dl">
        {d.message && <div><dt>Donor’s message</dt><dd>{d.message}</dd></div>}
        {d.paymentRef && <div><dt>Payment reference</dt><dd>{d.paymentRef}</dd></div>}
        {d.receivedAt && <div><dt>Received on</dt><dd>{d.receivedAt}</dd></div>}
        {d.payments?.length > 0 && (
          <div><dt>Bank attempts (Meezan)</dt><dd>
            {d.payments.map((p) => (
              <div key={p.orderNo}>
                <b>{p.orderNo}</b> · {p.bankStatusLabel || p.status}
                {p.card ? ` · card ${p.card}` : ""}{p.authRef ? ` · approval ${p.authRef}` : ""}{p.message ? ` · ${p.message}` : ""}
                <small className="c-block muted">Bank order {p.bankOrderId || "not registered"} · {p.at}</small>
              </div>
            ))}
          </dd></div>
        )}
        <div><dt>Anonymous on the site</dt><dd>{d.anonymous ? "Yes" : "No"}</dd></div>
        <div><dt>Linked to a donor account</dt><dd>{d.userId ? "Yes" : "No (joins when they register with this email)"}</dd></div>
      </dl>
      <label className="c-field">
        <span className="c-field__label">Office note (not shown to the donor)</span>
        <textarea className="c-input" rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
      </label>
      <button type="button" className="btn btn--sm btn--outline" onClick={() => onNote(d, note)} disabled={note === (d.staffNote || "") || !note.trim()}>Save note</button>
    </section>
  );
}

function ReceiveModal({ d, onClose, onDone }) {
  const [f, setF] = useState({ receivedAt: today(), method: d.method || "bank", paymentRef: "", staffNote: "", notify: true });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { toast } = useUi();
  const go = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await post("donations.update", { id: d.id, action: "receive", ...f });
      toast(`Receipt ${r.donation.receiptNo} issued`);
      onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <Modal title={`Payment received: ${d.ref}`} onClose={onClose} footer={
      <>
        <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
        <button type="submit" form="c-receive" className="btn btn--primary" disabled={busy}>Confirm and issue receipt</button>
      </>
    }>
      <form id="c-receive" className="c-form" onSubmit={go}>
        <p><b>{pkr(d.amount)}</b> from {d.donorName} for {d.cause}.</p>
        <Notice kind="error">{error}</Notice>
        <div className="c-row">
          <label className="c-field"><span className="c-field__label">Date it arrived</span><input type="date" className="c-input" value={f.receivedAt} max={today()} onChange={(e) => setF({ ...f, receivedAt: e.target.value })} required /></label>
          <label className="c-field"><span className="c-field__label">Paid by</span>
            <select className="c-input" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>{METHODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
        </div>
        <label className="c-field"><span className="c-field__label">Bank or transaction reference (optional)</span><input className="c-input" value={f.paymentRef} onChange={(e) => setF({ ...f, paymentRef: e.target.value })} maxLength={80} /></label>
        <label className="c-field"><span className="c-field__label">Office note (optional)</span><input className="c-input" value={f.staffNote} onChange={(e) => setF({ ...f, staffNote: e.target.value })} maxLength={500} /></label>
        <label className="c-check"><input type="checkbox" checked={f.notify} onChange={(e) => setF({ ...f, notify: e.target.checked })} /> Email the donor their receipt number</label>
      </form>
    </Modal>
  );
}

function AddDonation({ onClose, onDone }) {
  const data = useCmsData();
  const causes = data.content.donateCauses || [];
  const [f, setF] = useState({ causeId: causes[0]?.id || "", amount: "", method: "bank", name: "", email: "", phone: "", receivedAt: today(), paymentRef: "", staffNote: "" });
  const [error, setError] = useState({});
  const [busy, setBusy] = useState(false);
  const { toast } = useUi();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const go = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError({});
    const cause = causes.find((c) => c.id === f.causeId);
    try {
      const r = await post("donations.create", { ...f, cause: cause?.name || "", amount: String(f.amount).replace(/[^\d]/g, "") });
      toast(`Recorded. Receipt ${r.donation.receiptNo}`);
      onDone();
    } catch (err) {
      setError({ [err.field || "form"]: err.message });
      setBusy(false);
    }
  };
  const E = ({ k }) => (error[k] ? <small className="c-field__error">{error[k]}</small> : null);
  return (
    <Modal title="Record a donation" onClose={onClose} wide footer={
      <>
        <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
        <button type="submit" form="c-add-donation" className="btn btn--primary" disabled={busy}>Record and issue receipt</button>
      </>
    }>
      <form id="c-add-donation" className="c-form" onSubmit={go}>
        <p className="muted">For gifts made at the office, by bank transfer or cheque without a pledge on the website. It is recorded as received.</p>
        <Notice kind="error">{error.form}</Notice>
        <div className="c-row">
          <label className="c-field"><span className="c-field__label">Cause</span>
            <select className="c-input" value={f.causeId} onChange={set("causeId")}>{causes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select><E k="cause" />
          </label>
          <label className="c-field"><span className="c-field__label">Amount (PKR)</span><input className="c-input" inputMode="numeric" value={f.amount} onChange={set("amount")} required /><E k="amount" /></label>
        </div>
        <div className="c-row">
          <label className="c-field"><span className="c-field__label">Donor name</span><input className="c-input" value={f.name} onChange={set("name")} required /><E k="name" /></label>
          <label className="c-field"><span className="c-field__label">Donor email</span><input type="email" className="c-input" value={f.email} onChange={set("email")} required /><E k="email" /></label>
          <label className="c-field"><span className="c-field__label">Phone (optional)</span><input className="c-input" value={f.phone} onChange={set("phone")} /></label>
        </div>
        <div className="c-row">
          <label className="c-field"><span className="c-field__label">Paid by</span>
            <select className="c-input" value={f.method} onChange={set("method")}>{METHODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><E k="method" />
          </label>
          <label className="c-field"><span className="c-field__label">Date it arrived</span><input type="date" className="c-input" value={f.receivedAt} max={today()} onChange={set("receivedAt")} required /><E k="receivedAt" /></label>
          <label className="c-field"><span className="c-field__label">Reference (optional)</span><input className="c-input" value={f.paymentRef} onChange={set("paymentRef")} /></label>
        </div>
        <label className="c-field"><span className="c-field__label">Office note (optional)</span><input className="c-input" value={f.staffNote} onChange={set("staffNote")} /></label>
      </form>
    </Modal>
  );
}

// ------------------------------------------------------------------------------------------------ Messages

export function Messages() {
  const [kind, setKind] = useState("");
  const [page, setPage] = useState(1);
  const { data, error } = useLoad("messages.list", { kind, page: String(page) });
  const [open, setOpen] = useState(null);
  return (
    <>
      <PageHead title="Messages" text="What visitors sent through the contact and volunteer forms. Each one was also emailed to the office." />
      <div className="c-toolbar">
        <div className="c-seg">
          {[["", "All"], ["contact", "Contact"], ["volunteer", "Volunteers"]].map(([v, l]) => (
            <button key={v} type="button" className={kind === v ? "is-on" : ""} onClick={() => { setKind(v); setPage(1); }}>{l}</button>
          ))}
        </div>
      </div>
      <Notice kind="error">{error}</Notice>
      {!data ? <Spinner /> : data.messages.length ? (
        <div className="c-msgs">
          {data.messages.map((m) => (
            <article key={m.id} className={`c-msg ${open === m.id ? "is-open" : ""}`}>
              <button type="button" className="c-msg__head" onClick={() => setOpen(open === m.id ? null : m.id)} aria-expanded={open === m.id}>
                <span className={`c-chip ${m.kind === "volunteer" ? "is-live" : ""}`}>{m.kind === "volunteer" ? "Volunteer" : "Contact"}</span>
                <b>{m.name}</b>
                <span className="c-msg__subject">{m.subject || m.body.slice(0, 80)}</span>
                <span className="muted">{when(m.created_at)}</span>
              </button>
              {open === m.id && (
                <div className="c-msg__body">
                  <p className="muted">
                    <a href={`mailto:${m.email}`}>{m.email}</a>{m.phone ? <> · <a href={`tel:${m.phone}`}>{m.phone}</a></> : null}
                  </p>
                  <p className="c-pre">{m.body}</p>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : <p className="c-empty">No messages yet.</p>}
      <Pager data={data} page={page} setPage={setPage} />
    </>
  );
}

// ------------------------------------------------------------------------------------------------ Users

function OneTimePassword({ user, password, onClose }) {
  const [copied, setCopied] = useState(false);
  return (
    <Modal title="One-time password" onClose={onClose} footer={<button type="button" className="btn btn--primary" onClick={onClose}>I have saved it</button>}>
      <p>Give these to <b>{user.name}</b> privately (in person or by phone). The password is shown only now and cannot be seen again.</p>
      <dl className="c-dl c-secret">
        <div><dt>Username</dt><dd><code>{user.username}</code></dd></div>
        <div><dt>Password</dt><dd><code>{password}</code></dd></div>
      </dl>
      <button type="button" className="btn btn--sm btn--outline" onClick={() => navigator.clipboard?.writeText(password).then(() => setCopied(true))}>{copied ? "Copied" : "Copy password"}</button>
      <p className="c-field__help">They will be asked to change it after signing in. They sign in at <code>{window.location.origin + window.location.pathname}</code>.</p>
    </Modal>
  );
}

export function Users() {
  const { staff: me } = useSession();
  const { data, error, load } = useLoad("users.list");
  const [edit, setEdit] = useState(null);
  const [shown, setShown] = useState(null);
  const { toast, confirm } = useUi();
  const run = async (action, body, done) => {
    try {
      const r = await post(action, body);
      if (r.password) setShown({ user: r.user, password: r.password });
      else toast(done);
      load();
      return r;
    } catch (e) {
      toast(e.message, "error");
      return null;
    }
  };
  return (
    <>
      <PageHead title="Staff accounts" text="Administrators can do everything. Editors can change pages, content and photos, but cannot see donations or manage accounts.">
        <button type="button" className="btn btn--primary" onClick={() => setEdit({})}><Icon name="plus" size={16} /> Add a person</button>
      </PageHead>
      <Notice kind="error">{error}</Notice>
      {!data ? <Spinner /> : (
        <div className="c-table-wrap">
          <table className="c-table">
            <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Two-step</th><th>Last sign-in</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td><b>{u.name}</b>{u.email && <small className="c-block muted">{u.email}</small>}</td>
                  <td><code>{u.username}</code></td>
                  <td>{u.role === "admin" ? "Administrator" : "Editor"}</td>
                  <td>{u.totp ? <span className="c-chip is-live">On</span> : <span className="c-chip">Off</span>}</td>
                  <td className="muted">{u.lastLoginAt ? when(u.lastLoginAt) : "Never"}</td>
                  <td>
                    {u.disabled ? <span className="c-chip c-chip--cancelled">Disabled</span> : u.locked ? <span className="c-chip c-chip--pledged">Locked</span> : <span className="c-chip">Active</span>}
                    {!u.passwordChangedAt && <small className="c-block muted">Using one-time password</small>}
                  </td>
                  <td className="c-actions">
                    <button type="button" className="btn btn--sm btn--outline" onClick={() => setEdit(u)}>Edit</button>
                    {u.locked && <button type="button" className="btn btn--sm btn--ghost" onClick={() => run("users.unlock", { id: u.id }, "Unlocked")}>Unlock</button>}
                    {u.id !== me.id && (
                      <>
                        <button type="button" className="btn btn--sm btn--ghost" onClick={async () => {
                          if (await confirm(`Make a new one-time password for ${u.name}? Their current password stops working and they are signed out everywhere.${u.totp ? " Two-step sign-in is turned off too, in case they lost their phone." : ""}`, { yes: "New password" })) run("users.reset", { id: u.id, clearTotp: u.totp }, "");
                        }}>New password</button>
                        <button type="button" className="c-icon-btn c-danger-text" aria-label={`Delete ${u.name}`} title="Delete" onClick={async () => {
                          if (await confirm(`Delete the account of ${u.name}? Their past changes stay in the activity log.`, { yes: "Delete account", danger: true })) run("users.delete", { id: u.id }, "Account deleted");
                        }}><Icon name="trash" size={16} /></button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {edit && <UserForm user={edit} me={me} onClose={() => setEdit(null)} onSave={async (body) => {
        const r = await run(edit.id ? "users.update" : "users.create", edit.id ? { ...body, id: edit.id } : body, "Saved");
        if (r) setEdit(null);
      }} />}
      {shown && <OneTimePassword {...shown} onClose={() => setShown(null)} />}
    </>
  );
}

function UserForm({ user, me, onClose, onSave }) {
  const [f, setF] = useState({ username: user.username || "", name: user.name || "", email: user.email || "", role: user.role || "editor", disabled: !!user.disabled });
  const self = user.id === me.id;
  return (
    <Modal title={user.id ? `Edit ${user.name}` : "Add a person"} onClose={onClose} footer={
      <>
        <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
        <button type="submit" form="c-user" className="btn btn--primary">{user.id ? "Save" : "Create account"}</button>
      </>
    }>
      <form id="c-user" className="c-form" onSubmit={(e) => { e.preventDefault(); onSave(f); }}>
        {!user.id && (
          <label className="c-field"><span className="c-field__label">Username</span>
            <input className="c-input" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, "") })} required minLength={3} maxLength={40} autoComplete="off" />
            <small className="c-field__help">Lower-case letters, numbers, dots or hyphens. A one-time password is made for them.</small>
          </label>
        )}
        <label className="c-field"><span className="c-field__label">Name</span><input className="c-input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></label>
        <label className="c-field"><span className="c-field__label">Email (optional)</span><input type="email" className="c-input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <label className="c-field"><span className="c-field__label">Role</span>
          <select className="c-input" value={f.role} disabled={self} onChange={(e) => setF({ ...f, role: e.target.value })}>
            <option value="editor">Editor: pages, content and photos</option>
            <option value="admin">Administrator: everything, including donations and accounts</option>
          </select>
        </label>
        {user.id && !self && <label className="c-check"><input type="checkbox" checked={f.disabled} onChange={(e) => setF({ ...f, disabled: e.target.checked })} /> Disabled (cannot sign in)</label>}
      </form>
    </Modal>
  );
}

// ------------------------------------------------------------------------------------------------ Activity

const ACTIONS = {
  login: "Signed in", logout: "Signed out", "login.failed": "Wrong password", "login.badcode": "Wrong two-step code", "login.locked": "Account locked",
  "login.blocked": "Sign-in refused (too many tries)", "profile.update": "Updated profile", "password.change": "Changed password",
  "totp.enable": "Turned on two-step sign-in", "totp.disable": "Turned off two-step sign-in",
  "content.save": "Saved content", "content.reset": "Reset content to built-in", "content.restore": "Restored content",
  "page.create": "Created page", "page.save": "Saved page draft", "page.publish": "Published page", "page.unpublish": "Took page offline",
  "page.delete": "Deleted page", "page.reset": "Reset page to built-in", "page.duplicate": "Duplicated page", "page.restore": "Restored page version",
  "media.upload": "Uploaded photo", "media.update": "Edited photo", "media.delete": "Deleted photo",
  "post.create": "Created post", "post.save": "Saved post draft", "post.publish": "Published post", "post.update": "Updated live post",
  "post.unpublish": "Took post offline", "post.trash": "Moved post to trash", "post.restore": "Restored post from trash", "post.delete": "Deleted post",
  "category.save": "Saved category", "category.delete": "Deleted category",
  "donation.receive": "Confirmed payment", "donation.cancel": "Cancelled pledge", "donation.reopen": "Reopened pledge", "donation.note": "Added note", "donation.create": "Recorded donation",
  "staff.create": "Added staff account", "staff.update": "Edited staff account", "staff.reset": "Reset password", "staff.unlock": "Unlocked account", "staff.delete": "Deleted staff account",
  bootstrap: "First administrator created",
};

export function Activity() {
  const [page, setPage] = useState(1);
  const { staff } = useSession();
  const { data, error } = useLoad("activity", { page: String(page) });
  const label = (e) => ACTIONS[e.action] || e.action;
  const target = (e) => (e.action.startsWith("content.") ? sectionByKey(e.target)?.title || e.target : e.target);
  return (
    <>
      <PageHead title="Activity" text={staff.role === "admin" ? "Everything done in the CMS, newest first, including sign-in attempts." : "What you have done in the CMS, newest first."} />
      <Notice kind="error">{error}</Notice>
      {!data ? <Spinner /> : (
        <div className="c-table-wrap">
          <table className="c-table">
            <thead><tr><th>When</th><th>Who</th><th>What</th><th>Item</th><th>Details</th>{staff.role === "admin" && <th>IP address</th>}</tr></thead>
            <tbody>
              {data.entries.map((e) => (
                <tr key={e.id} className={/failed|badcode|locked|blocked/.test(e.action) ? "is-warn" : ""}>
                  <td className="muted">{when(e.at)}</td>
                  <td>{e.by || "—"}</td>
                  <td>{label(e)}</td>
                  <td>{target(e) || ""}</td>
                  <td className="muted">{e.detail || ""}</td>
                  {staff.role === "admin" && <td><code>{e.ip || ""}</code></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager data={data} page={page} setPage={setPage} />
    </>
  );
}

// ------------------------------------------------------------------------------------------------ My account

const strength = (p, user) => {
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(p)).length;
  if (p.length < 12) return "At least 12 characters.";
  if (kinds < 3) return "Mix at least three of: lower-case, capitals, numbers, symbols.";
  if (user && p.toLowerCase().includes(user.toLowerCase())) return "Do not use your username in it.";
  return "";
};

export function Account() {
  const { staff, setSession } = useSession();
  const { toast } = useUi();
  const [profile, setProfile] = useState({ name: staff.name, email: staff.email || "" });
  const [pw, setPw] = useState({ current: "", password: "", again: "" });
  const [errors, setErrors] = useState({});
  const [totp, setTotp] = useState(null);
  const [code, setCode] = useState("");
  const [offPw, setOffPw] = useState("");
  const hint = pw.password ? strength(pw.password, staff.username) : "";

  const call = async (action, body, done, scope) => {
    setErrors({});
    try {
      const r = await post(action, body);
      if (r.staff) setSession((s) => ({ ...s, staff: r.staff, warnings: r.warnings || [] }));
      if (done) toast(done);
      return r;
    } catch (e) {
      setErrors({ [`${scope}.${e.field || "form"}`]: e.message });
      return null;
    }
  };
  const Err = ({ k }) => (errors[k] ? <small className="c-field__error">{errors[k]}</small> : null);

  return (
    <>
      <PageHead title="My account" text={`Signed in as ${staff.username} (${staff.role === "admin" ? "administrator" : "editor"}).`} />
      <div className="c-grid2">
        <section className="c-card">
          <h2 className="c-card__title">Change password</h2>
          {!staff.passwordChangedAt && <Notice kind="warn">You are using the one-time password you were given. Choose your own now.</Notice>}
          <form className="c-form" onSubmit={async (e) => {
            e.preventDefault();
            if (pw.password !== pw.again) return setErrors({ "pw.again": "The two new passwords are not the same." });
            if (hint) return setErrors({ "pw.password": hint });
            if (await call("password", { current: pw.current, password: pw.password }, "Password changed. Other devices were signed out.", "pw")) setPw({ current: "", password: "", again: "" });
          }}>
            <Notice kind="error">{errors["pw.form"]}</Notice>
            <label className="c-field"><span className="c-field__label">Current password</span><input type="password" className="c-input" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required /><Err k="pw.current" /></label>
            <label className="c-field"><span className="c-field__label">New password</span><input type="password" className="c-input" autoComplete="new-password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} required />
              {errors["pw.password"] ? <Err k="pw.password" /> : <small className="c-field__help">{hint || (pw.password ? "Strong enough." : "12 or more characters with a mix of letters, numbers and symbols. A short sentence works well.")}</small>}
            </label>
            <label className="c-field"><span className="c-field__label">New password again</span><input type="password" className="c-input" autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} required /><Err k="pw.again" /></label>
            <button className="btn btn--primary">Change password</button>
          </form>
        </section>

        <section className="c-card">
          <h2 className="c-card__title">Two-step sign-in</h2>
          <p className="muted">After your password, the CMS asks for a 6-digit code from an app on your phone (Google Authenticator, Microsoft Authenticator, Authy …). A stolen password alone is then not enough.</p>
          {staff.totp ? (
            <form className="c-form" onSubmit={async (e) => { e.preventDefault(); if (await call("totp.disable", { password: offPw }, "Two-step sign-in turned off", "off")) setOffPw(""); }}>
              <Notice kind="ok">Two-step sign-in is on.</Notice>
              <label className="c-field"><span className="c-field__label">Your password, to turn it off</span><input type="password" className="c-input" value={offPw} onChange={(e) => setOffPw(e.target.value)} required /><Err k="off.password" /></label>
              <button className="btn btn--ghost c-danger-text">Turn off</button>
            </form>
          ) : totp ? (
            <form className="c-form" onSubmit={async (e) => { e.preventDefault(); if (await call("totp.enable", { code }, "Two-step sign-in is on", "totp")) { setTotp(null); setCode(""); } }}>
              <ol className="c-steps">
                <li>In the app, choose <b>Add account</b> → <b>Enter a setup key</b> (or open the link below on your phone).</li>
                <li>Account name: <code>Alkhidmat Khawateen CMS</code>. Key: <code className="c-key">{totp.secret}</code> (time based).</li>
                <li>Type the 6-digit code the app shows.</li>
              </ol>
              <p className="c-field__help"><a href={totp.uri}>Open in an authenticator app</a> (on the phone that has the app)</p>
              <label className="c-field"><span className="c-field__label">Code from the app</span><input className="c-input c-input--code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} required /><Err k="totp.code" /><Err k="totp.form" /></label>
              <div className="c-row-btns">
                <button className="btn btn--primary">Turn on</button>
                <button type="button" className="btn btn--ghost" onClick={() => setTotp(null)}>Cancel</button>
              </div>
            </form>
          ) : (
            <button type="button" className="btn btn--primary" onClick={async () => { const r = await call("totp.setup", {}, "", "totp"); if (r) setTotp(r); }}>Set up two-step sign-in</button>
          )}
        </section>

        <section className="c-card">
          <h2 className="c-card__title">Profile</h2>
          <form className="c-form" onSubmit={(e) => { e.preventDefault(); call("profile", profile, "Profile saved", "profile"); }}>
            <label className="c-field"><span className="c-field__label">Name</span><input className="c-input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required /><Err k="profile.name" /></label>
            <label className="c-field"><span className="c-field__label">Email (optional)</span><input type="email" className="c-input" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} /><Err k="profile.email" /></label>
            <button className="btn btn--outline">Save profile</button>
          </form>
          <dl className="c-dl">
            <div><dt>Last sign-in</dt><dd>{when(staff.lastLoginAt)}{staff.lastLoginIp ? ` from ${staff.lastLoginIp}` : ""}</dd></div>
            <div><dt>Password last changed</dt><dd>{staff.passwordChangedAt ? when(staff.passwordChangedAt) : "Never (one-time password)"}</dd></div>
          </dl>
        </section>
      </div>
    </>
  );
}
