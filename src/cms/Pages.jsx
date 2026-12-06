// Every page of the website: the built-in ones (editable, can go back to the built-in layout) and new ones.
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CORE_PAGES } from "../blocks/defaults.js";
import { newBlock } from "../blocks/schema.js";
import { post, siteUrl } from "./api.js";
import { useCmsData } from "./data.jsx";
import { Icon, Modal, Notice, PageHead, useUi, when } from "./ui.jsx";

const TEMPLATES = [
  { id: "blank", label: "Blank", text: "A banner only. Build the rest yourself.", blocks: ["page-hero"] },
  { id: "article", label: "Article", text: "Banner, text, photo and a donate button.", blocks: ["page-hero", "text", "image", "cta"] },
  { id: "appeal", label: "Appeal / campaign", text: "Banner, story with photo, numbers, ways to give, donation form.", blocks: ["page-hero", "media-text", "stats", "cards", "donate-box", "faq"] },
  { id: "landing", label: "Landing page", text: "Banner, columns, photos, questions and a call to action.", blocks: ["page-hero", "heading", "columns", "photos", "faq", "cta"] },
];

const slugify = (s) => s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 60);

export default function Pages() {
  const data = useCmsData();
  const { toast, confirm } = useUi();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [copying, setCopying] = useState(null);
  const rows = data.pages;
  const core = CORE_PAGES.map((c) => ({ ...c, row: rows.find((r) => r.kind === "core" && r.slug === c.slug) }));
  const custom = rows.filter((r) => r.kind === "custom");

  const act = async (action, row, text, done) => {
    try {
      await post(action, { id: row.id });
      await data.reloadPages();
      toast(done);
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const status = (row) => {
    if (!row) return <span className="c-chip">Built-in layout</span>;
    if (row.status !== "published") return <span className="c-chip is-draft">Draft · not live</span>;
    return <span className="c-chip is-live">{row.changed ? "Live · unpublished changes" : "Live"}</span>;
  };

  return (
    <>
      <PageHead title="Pages" text="Open a page to change it with the page builder: add, move and style blocks, then publish.">
        <button type="button" className="btn btn--primary" onClick={() => setCreating(true)}><Icon name="plus" size={16} /> New page</button>
      </PageHead>

      <section className="c-card">
        <h2 className="c-card__title">Main pages</h2>
        <table className="c-table">
          <thead><tr><th>Page</th><th>Address</th><th>Status</th><th>Last change</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {core.map((p) => (
              <tr key={p.slug}>
                <td><Link to={`/pages/edit/${p.slug}`} className="c-strong">{p.row?.title || p.title}</Link></td>
                <td><code>{p.path}</code></td>
                <td>{status(p.row)}</td>
                <td className="muted">{p.row ? `${when(p.row.updatedAt)}${p.row.updatedBy ? ` · ${p.row.updatedBy}` : ""}` : "—"}</td>
                <td className="c-actions">
                  <Link className="btn btn--sm btn--outline" to={`/pages/edit/${p.slug}`}>Edit</Link>
                  <a className="c-icon-btn" href={siteUrl(p.path)} target="_blank" rel="noreferrer" aria-label={`View ${p.title}`} title="View on the site"><Icon name="external" size={16} /></a>
                  {p.row && (
                    <button type="button" className="c-icon-btn" title="Back to the built-in layout" aria-label={`Reset ${p.title}`} onClick={async () => {
                      if (await confirm(`Put "${p.title}" back to its built-in layout? Your edited version is removed.`, { yes: "Reset page", danger: true })) act("pages.delete", p.row, "", "Page reset to the built-in layout");
                    }}><Icon name="undo" size={16} /></button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="c-card">
        <h2 className="c-card__title">Your pages</h2>
        {custom.length ? (
          <table className="c-table">
            <thead><tr><th>Page</th><th>Address</th><th>Status</th><th>Last change</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {custom.map((r) => (
                <tr key={r.id}>
                  <td><Link to={`/pages/edit/${r.slug}`} className="c-strong">{r.title}</Link></td>
                  <td><code>/{r.slug}</code></td>
                  <td>{status(r)}</td>
                  <td className="muted">{when(r.updatedAt)}{r.updatedBy ? ` · ${r.updatedBy}` : ""}</td>
                  <td className="c-actions">
                    <Link className="btn btn--sm btn--outline" to={`/pages/edit/${r.slug}`}>Edit</Link>
                    {r.status === "published" && <a className="c-icon-btn" href={siteUrl(`/${r.slug}`)} target="_blank" rel="noreferrer" aria-label={`View ${r.title}`} title="View on the site"><Icon name="external" size={16} /></a>}
                    <button type="button" className="c-icon-btn" title="Duplicate" aria-label={`Duplicate ${r.title}`} onClick={() => setCopying(r)}><Icon name="copy" size={16} /></button>
                    {r.status === "published" && (
                      <button type="button" className="c-icon-btn" title="Take offline" aria-label={`Take ${r.title} offline`} onClick={async () => {
                        if (await confirm(`Take "${r.title}" off the website? It stays here as a draft.`, { yes: "Take offline" })) act("pages.unpublish", r, "", "The page is offline now");
                      }}><Icon name="eye" size={16} /></button>
                    )}
                    <button type="button" className="c-icon-btn c-danger-text" title="Delete" aria-label={`Delete ${r.title}`} onClick={async () => {
                      if (await confirm(`Delete "${r.title}"? Links to /${r.slug} will show "page not found".`, { yes: "Delete page", danger: true })) act("pages.delete", r, "", "Page deleted");
                    }}><Icon name="trash" size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="c-empty">No pages of your own yet. Use “New page” for a campaign, an event or anything else.</p>
        )}
      </section>

      {creating && <NewPage onClose={() => setCreating(false)} onDone={async (p) => { await data.reloadPages(); navigate(`/pages/edit/${p.slug}`); }} />}
      {copying && <CopyPage page={copying} onClose={() => setCopying(null)} onDone={async () => { setCopying(null); await data.reloadPages(); toast("Copy made as a draft"); }} />}
    </>
  );
}

function SlugField({ value, onChange, error }) {
  return (
    <label className="c-field">
      <span className="c-field__label">Address</span>
      <div className="c-prefix"><span>{siteUrl("/")}</span><input className="c-input" value={value} onChange={(e) => onChange(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} required /></div>
      {error ? <small className="c-field__error">{error}</small> : <small className="c-field__help">Lower-case letters, numbers and hyphens.</small>}
    </label>
  );
}

function NewPage({ onClose, onDone }) {
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [touched, setTouched] = useState(false);
  const [tpl, setTpl] = useState("article");
  const [error, setError] = useState({});
  const [busy, setBusy] = useState(false);
  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError({});
    const blocks = TEMPLATES.find((t) => t.id === tpl).blocks.map((type) => {
      const b = newBlock(type);
      if (type === "page-hero") b.props = { ...b.props, title, crumb: title };
      return b;
    });
    try {
      const r = await post("pages.save", { title, slug, kind: "custom", draft: { blocks }, seo: {} });
      onDone(r.page);
    } catch (err) {
      setError({ [err.field || "form"]: err.message });
      setBusy(false);
    }
  };
  return (
    <Modal title="New page" onClose={onClose} wide footer={
      <>
        <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
        <button type="submit" form="c-new-page" className="btn btn--primary" disabled={busy || !title.trim() || !slug}>{busy ? "Creating…" : "Create and open"}</button>
      </>
    }>
      <form id="c-new-page" className="c-form" onSubmit={create}>
        <Notice kind="error">{error.form}</Notice>
        <label className="c-field">
          <span className="c-field__label">Page title</span>
          <input className="c-input" value={title} autoFocus onChange={(e) => { setTitle(e.target.value); if (!touched) setSlug(slugify(e.target.value)); }} placeholder="e.g. Ramadan 2027 food packs" required />
          {error.title && <small className="c-field__error">{error.title}</small>}
        </label>
        <SlugField value={slug} onChange={(v) => { setTouched(true); setSlug(v); }} error={error.slug} />
        <fieldset className="c-group">
          <legend>Start from</legend>
          <div className="c-choices">
            {TEMPLATES.map((t) => (
              <label key={t.id} className={`c-choice ${tpl === t.id ? "is-on" : ""}`}>
                <input type="radio" name="tpl" value={t.id} checked={tpl === t.id} onChange={() => setTpl(t.id)} />
                <b>{t.label}</b>
                <small>{t.text}</small>
              </label>
            ))}
          </div>
        </fieldset>
        <p className="c-field__help">The page starts as a draft. Nobody sees it until you publish it. Add it to the menu under Content → Menu.</p>
      </form>
    </Modal>
  );
}

function CopyPage({ page, onClose, onDone }) {
  const [title, setTitle] = useState(`${page.title} (copy)`);
  const [slug, setSlug] = useState(`${page.slug}-copy`.slice(0, 60));
  const [error, setError] = useState({});
  const go = async (e) => {
    e.preventDefault();
    try {
      await post("pages.duplicate", { id: page.id, title, slug });
      onDone();
    } catch (err) {
      setError({ [err.field || "form"]: err.message });
    }
  };
  return (
    <Modal title="Duplicate page" onClose={onClose} footer={
      <>
        <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
        <button type="submit" form="c-copy-page" className="btn btn--primary">Duplicate</button>
      </>
    }>
      <form id="c-copy-page" className="c-form" onSubmit={go}>
        <Notice kind="error">{error.form}</Notice>
        <label className="c-field"><span className="c-field__label">Title</span><input className="c-input" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <SlugField value={slug} onChange={setSlug} error={error.slug} />
      </form>
    </Modal>
  );
}
