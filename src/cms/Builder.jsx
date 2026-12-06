// The page builder: blocks on the left (add, layers, settings), the live page in the middle.
// Changes are kept as a draft until "Publish"; undo/redo covers everything done in this session.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BLOCKS, BLOCK_GROUPS, STYLE_DEFAULTS, STYLE_FIELDS, copyBlock, newBlock } from "../blocks/schema.js";
import { CORE_PAGES, defaultDoc } from "../blocks/defaults.js";
import { get, post, siteUrl } from "./api.js";
import { useCmsData } from "./data.jsx";
import { FieldsForm } from "./fields.jsx";
import { findBlock, insertBlock, locate, moveBlock, removeBlock, setColumnCount, shift, updateBlock } from "./tree.js";
import { Icon, Modal, Notice, Spinner, useUi, when } from "./ui.jsx";

const DEVICES = [
  { id: "desktop", label: "Computer", width: "100%" },
  { id: "tablet", label: "Tablet", width: "820px" },
  { id: "mobile", label: "Phone", width: "390px" },
];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const pathOf = (slug, kind) => (kind === "core" ? CORE_PAGES.find((p) => p.slug === slug)?.path || "/" : `/${slug}`);

export default function Builder() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const data = useCmsData();
  const { toast, confirm } = useUi();
  const core = CORE_PAGES.find((p) => p.slug === slug);
  const row = data.pages.find((p) => p.slug === slug);

  const [page, setPage] = useState(null); // saved state from the server (or the built-in layout)
  const [doc, setDoc] = useState(null);
  const [title, setTitle] = useState("");
  const [seo, setSeo] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const history = useRef({ past: [], future: [], last: 0 });
  const [, bump] = useState(0);

  // ---- load
  useEffect(() => {
    let off = false;
    (async () => {
      if (!data.ready) return;
      try {
        if (row) {
          const r = await get("pages.get", { id: String(row.id) });
          if (off) return;
          setPage(r.page);
          setDoc(r.page.draft);
          setTitle(r.page.title);
          setSeo(Array.isArray(r.page.seo) ? {} : r.page.seo || {});
        } else if (core) {
          const fresh = { id: null, slug, kind: "core", title: core.title, status: "builtin", version: 0, draft: defaultDoc(slug), seo: {} };
          setPage(fresh);
          setDoc(fresh.draft);
          setTitle(core.title);
          setSeo({});
        } else {
          setError("That page does not exist.");
        }
      } catch (e) {
        setError(e.message);
      }
    })();
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, row?.id, data.ready]);

  const dirty = page && doc && (!same(doc, page.draft) || title !== page.title || !same(seo, Array.isArray(page.seo) ? {} : page.seo || {}));
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // ---- editing with undo
  const change = useCallback((next, { merge = false } = {}) => {
    setDoc((prev) => {
      const h = history.current;
      const now = Date.now();
      // typing in one field becomes a single undo step
      if (!(merge && now - h.last < 800)) h.past.push(prev);
      if (h.past.length > 100) h.past.shift();
      h.future = [];
      h.last = now;
      return typeof next === "function" ? next(prev) : next;
    });
    bump((n) => n + 1);
  }, []);
  const undo = () => {
    const h = history.current;
    if (!h.past.length) return;
    h.future.push(doc);
    setDoc(h.past.pop());
    h.last = 0;
    bump((n) => n + 1);
  };
  const redo = () => {
    const h = history.current;
    if (!h.future.length) return;
    h.past.push(doc);
    setDoc(h.future.pop());
    h.last = 0;
    bump((n) => n + 1);
  };

  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState("add");
  const [target, setTarget] = useState(null); // where "Add" puts the next block
  const [device, setDevice] = useState("desktop");
  const [settings, setSettings] = useState(false);
  const [revisions, setRevisions] = useState(false);
  const [clip, setClip] = useState(null);

  const select = (id, scroll = true) => {
    setSelected(id);
    setTarget(null);
    if (id) setTab("edit");
    post_({ type: "akt:select", selected: id, scroll });
  };

  // ---- preview frame
  const frame = useRef(null);
  const ready = useRef(false);
  const post_ = (msg) => {
    if (ready.current) frame.current?.contentWindow?.postMessage(msg, window.location.origin);
  };
  useEffect(() => {
    const onMsg = (e) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === "akt:preview-ready") {
        ready.current = true;
        setFrameTick((n) => n + 1);
      }
      if (e.data?.type === "akt:select") {
        setSelected(e.data.id);
        setTarget(null);
        setTab("edit");
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);
  const [frameTick, setFrameTick] = useState(0);
  useEffect(() => {
    if (doc) post_({ type: "akt:doc", doc, selected });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, frameTick]);

  // ---- keyboard
  useEffect(() => {
    const onKey = (e) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        save(false);
      } else if (!typing && mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
      } else if (!typing && mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      } else if (!typing && (e.key === "Delete" || e.key === "Backspace") && selected) {
        e.preventDefault();
        removeSel();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // ---- block actions
  const place = () => {
    if (target) return target;
    if (selected) {
      const at = locate(doc, selected);
      if (at) return { ...at, index: at.index + 1 };
    }
    return { parent: null, col: 0, index: doc.blocks.length };
  };
  const add = (type, where) => {
    const b = newBlock(type);
    const at = where || place();
    if (at.parent && (BLOCKS[type].bare || type === "columns" || BLOCKS[type].group === "site" || BLOCKS[type].group === "module")) {
      toast("Inside columns you can add basic blocks, cards and numbers. Put this one in the page itself.", "error");
      return;
    }
    change((d) => insertBlock(d, b, at));
    setSelected(b.id);
    setTarget(null);
    setTab("edit");
    setTimeout(() => post_({ type: "akt:select", selected: b.id, scroll: true }), 120);
  };
  const removeSel = () => {
    if (!selected) return;
    change((d) => removeBlock(d, selected));
    setSelected(null);
    setTab("layers");
  };
  const duplicate = (id) => {
    const b = findBlock(doc, id);
    const at = locate(doc, id);
    if (!b || !at) return;
    const c = copyBlock(b);
    change((d) => insertBlock(d, c, { ...at, index: at.index + 1 }));
    select(c.id);
  };
  const block = selected && doc ? findBlock(doc, selected) : null;

  // ---- save / publish
  const save = async (publish) => {
    if (!doc || busy) return;
    setBusy(publish ? "publish" : "save");
    setError("");
    try {
      const body = { title, seo, draft: doc, publish, version: page.version };
      const r = page.id
        ? await post("pages.save", { ...body, id: page.id, slug: page.slug })
        : await post("pages.save", { ...body, kind: page.kind, slug: page.slug });
      setPage(r.page);
      setDoc(r.page.draft);
      setSeo(Array.isArray(r.page.seo) ? {} : r.page.seo || {});
      await data.reloadPages();
      if (r.page.slug !== slug) navigate(`/pages/edit/${r.page.slug}`, { replace: true });
      toast(publish ? "Published. The page is live now." : "Draft saved. Visitors still see the published version.");
    } catch (e) {
      setError(e.message);
      toast(e.message, "error");
    } finally {
      setBusy("");
    }
  };

  const resetCore = async () => {
    if (!(await confirm("Go back to the built-in layout of this page? Your edited version is removed (it stays in the history for a while).", { yes: "Reset page", danger: true }))) return;
    try {
      await post("pages.delete", { id: page.id });
      await data.reloadPages();
      toast("The page uses its built-in layout again.");
      navigate("/pages");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  if (error && !doc) return <div className="c-pad"><Notice kind="error">{error}</Notice><Link to="/pages" className="btn btn--outline">Back to pages</Link></div>;
  if (!doc || !page) return <Spinner label="Opening the page…" />;

  const status = page.status === "builtin" ? "Built-in layout" : page.status === "published" ? (page.changed ? "Published · draft has changes" : "Published") : "Draft (not live)";
  const live = siteUrl(pathOf(page.slug, page.kind));
  const width = DEVICES.find((d) => d.id === device).width;

  return (
    <div className="b-app">
      <header className="b-top">
        <button type="button" className="c-icon-btn" aria-label="Back to pages" onClick={async () => {
          if (dirty && !(await confirm("Leave without saving? Your changes since the last save will be lost.", { yes: "Leave", danger: true }))) return;
          navigate("/pages");
        }}>
          <Icon name="back" />
        </button>
        <div className="b-top__title">
          <b>{title || "Untitled"}</b>
          <span className={`c-chip ${page.status === "published" && !page.changed ? "is-live" : ""}`}>{dirty ? "Unsaved changes" : status}</span>
        </div>
        <div className="b-top__mid">
          <button type="button" className="c-icon-btn" onClick={undo} disabled={!history.current.past.length} aria-label="Undo" title="Undo (Ctrl+Z)"><Icon name="undo" /></button>
          <button type="button" className="c-icon-btn" onClick={redo} disabled={!history.current.future.length} aria-label="Redo" title="Redo (Ctrl+Shift+Z)"><Icon name="redo" /></button>
          <span className="b-sep" />
          {DEVICES.map((d) => (
            <button key={d.id} type="button" className={`c-icon-btn ${device === d.id ? "is-on" : ""}`} aria-pressed={device === d.id} onClick={() => setDevice(d.id)} title={d.label} aria-label={`Preview on ${d.label}`}>
              <Icon name={d.id} />
            </button>
          ))}
        </div>
        <div className="b-top__end">
          <button type="button" className="c-icon-btn" onClick={() => setSettings(true)} title="Page settings" aria-label="Page settings"><Icon name="settings" /></button>
          {page.id && <button type="button" className="c-icon-btn" onClick={() => setRevisions(true)} title="History" aria-label="History"><Icon name="history" /></button>}
          {page.status === "published" && <a className="c-icon-btn" href={live} target="_blank" rel="noreferrer" title="View the live page" aria-label="View the live page"><Icon name="external" /></a>}
          <button type="button" className="btn btn--outline btn--sm" onClick={() => save(false)} disabled={!!busy || !dirty}>{busy === "save" ? "Saving…" : "Save draft"}</button>
          <button type="button" className="btn btn--primary btn--sm" onClick={() => save(true)} disabled={!!busy || (!dirty && page.status === "published" && !page.changed)}>
            {busy === "publish" ? "Publishing…" : page.status === "published" ? "Update live page" : "Publish"}
          </button>
        </div>
      </header>

      <aside className="b-side">
        <div className="b-tabs" role="tablist">
          {[["add", "Add"], ["layers", "Layers"], ["edit", "Settings"]].map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "is-on" : ""} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>
        <div className="b-side__body">
          {tab === "add" && <Palette onAdd={add} target={target} doc={doc} onClearTarget={() => setTarget(null)} />}
          {tab === "layers" && (
            <Layers
              doc={doc} selected={selected} onSelect={select}
              onMove={(id, to) => change((d) => moveBlock(d, id, to))}
              onAddTo={(parent, col) => { setTarget({ parent, col, index: 9999 }); setTab("add"); }}
              onDuplicate={duplicate}
              onRemove={(id) => { change((d) => removeBlock(d, id)); if (selected === id) setSelected(null); }}
            />
          )}
          {tab === "edit" && (
            block ? (
              <Inspector
                key={block.id}
                block={block}
                onChange={(fn) => change((d) => updateBlock(d, block.id, fn), { merge: true })}
                onColumns={(n) => change((d) => setColumnCount(d, block.id, n))}
                onUp={() => change((d) => shift(d, block.id, -1))}
                onDown={() => change((d) => shift(d, block.id, 1))}
                onDuplicate={() => duplicate(block.id)}
                onRemove={removeSel}
                onCopyStyle={() => { setClip(block.style); toast("Style copied"); }}
                onPasteStyle={clip ? () => change((d) => updateBlock(d, block.id, (b) => { b.style = { ...clip }; })) : null}
                onAddInside={(col) => { setTarget({ parent: block.id, col, index: 9999 }); setTab("add"); }}
              />
            ) : (
              <p className="b-hint">Click a block in the page, or pick one under Layers, to change its text, photos and style.</p>
            )
          )}
        </div>
        {page.kind === "core" && page.id && (
          <div className="b-side__foot">
            <button type="button" className="c-linkbtn c-danger-text" onClick={resetCore}>Reset to the built-in layout</button>
          </div>
        )}
      </aside>

      <main className={`b-stage is-${device}`}>
        {error && <Notice kind="error">{error}</Notice>}
        <div className="b-frame" style={{ width }}>
          <iframe ref={frame} name="akt-preview-builder" title="Page preview" src={siteUrl("/__preview")} />
        </div>
      </main>

      {settings && (
        <PageSettings
          page={page} title={title} seo={seo}
          onClose={() => setSettings(false)}
          onApply={(t, s, newSlug) => {
            setTitle(t);
            setSeo(s);
            if (newSlug && newSlug !== page.slug) setPage({ ...page, slug: newSlug });
            setSettings(false);
          }}
        />
      )}
      {revisions && (
        <Revisions
          page={page}
          onClose={() => setRevisions(false)}
          onLoad={(d) => { change(d); setRevisions(false); toast("Earlier version loaded. Publish to make it live."); }}
        />
      )}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ Add

function Palette({ onAdd, target, onClearTarget, doc }) {
  const [q, setQ] = useState("");
  const inCol = !!target?.parent;
  const owner = inCol ? findBlock(doc, target.parent) : null;
  const allowed = (type, def) => !inCol || !(def.bare || type === "columns" || def.group === "site" || def.group === "module");
  const items = Object.entries(BLOCKS).filter(([type, def]) => allowed(type, def) && (!q || def.label.toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="b-palette">
      {inCol && (
        <Notice action={<button type="button" className="c-linkbtn" onClick={onClearTarget}>Cancel</button>}>
          Adding to column {target.col + 1} of {BLOCKS[owner?.type]?.label || "columns"}
        </Notice>
      )}
      <div className="c-search">
        <Icon name="search" size={16} />
        <input type="search" placeholder="Find a block" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {BLOCK_GROUPS.map((g) => {
        const list = items.filter(([, d]) => d.group === g.id);
        if (!list.length) return null;
        return (
          <section key={g.id}>
            <h3 className="b-palette__group">{g.label}</h3>
            <div className="b-palette__grid">
              {list.map(([type, def]) => (
                <button key={type} type="button" className="b-tile" onClick={() => onAdd(type)} title={def.note || def.label}>
                  <span className="b-tile__ic" aria-hidden="true">{def.icon}</span>
                  <span>{def.label}</span>
                </button>
              ))}
            </div>
          </section>
        );
      })}
      <p className="b-hint">New blocks go below the selected block (or at the end of the page).</p>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ Layers

function Layers({ doc, selected, onSelect, onMove, onAddTo, onDuplicate, onRemove }) {
  const [drag, setDrag] = useState(null);
  const [over, setOver] = useState(null);
  const drop = (placeTo) => {
    if (drag) onMove(drag, placeTo);
    setDrag(null);
    setOver(null);
  };
  const Gap = ({ parent, col, index }) => {
    const id = `${parent}:${col}:${index}`;
    return (
      <div
        className={`b-gap ${over === id ? "is-over" : ""}`}
        onDragOver={(e) => { if (drag) { e.preventDefault(); setOver(id); } }}
        onDragLeave={() => setOver(null)}
        onDrop={(e) => { e.preventDefault(); drop({ parent, col, index }); }}
      />
    );
  };
  const List = ({ blocks, parent = null, col = 0, depth = 0 }) => (
    <div className="b-layers__list">
      <Gap parent={parent} col={col} index={0} />
      {blocks.map((b, i) => (
        <div key={b.id}>
          <div
            className={`b-layer ${selected === b.id ? "is-on" : ""}`}
            style={{ paddingLeft: 8 + depth * 14 }}
            draggable
            onDragStart={(e) => { setDrag(b.id); e.dataTransfer.effectAllowed = "move"; }}
            onDragEnd={() => { setDrag(null); setOver(null); }}
          >
            <span className="b-layer__grip" aria-hidden="true"><Icon name="drag" size={14} /></span>
            <button type="button" className="b-layer__name" onClick={() => onSelect(b.id)}>
              <span className="b-layer__ic" aria-hidden="true">{BLOCKS[b.type]?.icon}</span>
              {BLOCKS[b.type]?.label || b.type}
              <small>{summary(b)}</small>
            </button>
            <button type="button" className="c-icon-btn" onClick={() => onDuplicate(b.id)} aria-label="Duplicate"><Icon name="copy" size={14} /></button>
            <button type="button" className="c-icon-btn c-danger-text" onClick={() => onRemove(b.id)} aria-label="Delete"><Icon name="trash" size={14} /></button>
          </div>
          {b.type === "columns" && (b.props.cols || []).map((c, ci) => (
            <div key={ci} className="b-col" style={{ marginLeft: 12 + depth * 14 }}>
              <div className="b-col__head">
                <span>Column {ci + 1}</span>
                <button type="button" className="c-linkbtn" onClick={() => onAddTo(b.id, ci)}>+ Add</button>
              </div>
              <List blocks={c.blocks || []} parent={b.id} col={ci} depth={depth + 1} />
            </div>
          ))}
          <Gap parent={parent} col={col} index={i + 1} />
        </div>
      ))}
    </div>
  );
  return (
    <div className="b-layers">
      {doc.blocks.length ? <List blocks={doc.blocks} /> : <p className="b-hint">The page is empty. Add a block from the Add tab.</p>}
      <p className="b-hint">Drag blocks to change their order, or into a column.</p>
    </div>
  );
}

function summary(b) {
  const p = b.props || {};
  const text = p.title || p.eyebrow || p.label || (p.html || "").replace(/<[^>]+>/g, " ") || p.text || p.caption || (p.name && BLOCKS.module.fields[0].options.find((o) => o.value === p.name)?.label) || "";
  return String(text).replace(/\*/g, "").replace(/\s+/g, " ").trim().slice(0, 40);
}

// ------------------------------------------------------------------------------------------------ Settings

function Inspector({ block, onChange, onColumns, onUp, onDown, onDuplicate, onRemove, onCopyStyle, onPasteStyle, onAddInside }) {
  const def = BLOCKS[block.type];
  const [tab, setTab] = useState("content");
  const props = Array.isArray(block.props) ? {} : block.props || {};
  const style = { ...STYLE_DEFAULTS, ...(def.style || {}), ...(Array.isArray(block.style) ? {} : block.style || {}) };
  const fields = useMemo(() => (block.type === "columns" ? def.fields.filter((f) => f.key !== "count") : def.fields), [block.type, def.fields]);
  return (
    <div className="b-insp">
      <div className="b-insp__head">
        <span className="b-tile__ic" aria-hidden="true">{def.icon}</span>
        <b>{def.label}</b>
        <span className="b-insp__tools">
          <button type="button" className="c-icon-btn" onClick={onUp} aria-label="Move up" title="Move up"><Icon name="up" size={16} /></button>
          <button type="button" className="c-icon-btn" onClick={onDown} aria-label="Move down" title="Move down"><Icon name="down" size={16} /></button>
          <button type="button" className="c-icon-btn" onClick={onDuplicate} aria-label="Duplicate" title="Duplicate"><Icon name="copy" size={16} /></button>
          <button type="button" className="c-icon-btn c-danger-text" onClick={onRemove} aria-label="Delete" title="Delete (Del)"><Icon name="trash" size={16} /></button>
        </span>
      </div>
      {!def.bare && (
        <div className="b-subtabs">
          <button type="button" className={tab === "content" ? "is-on" : ""} onClick={() => setTab("content")}>Content</button>
          <button type="button" className={tab === "style" ? "is-on" : ""} onClick={() => setTab("style")}>Style</button>
        </div>
      )}
      {def.note && <Notice>{def.note}</Notice>}
      {tab === "content" || def.bare ? (
        <>
          {block.type === "columns" && (
            <div className="c-field">
              <span className="c-field__label">Columns</span>
              <div className="c-seg">
                {[2, 3, 4].map((n) => (
                  <button key={n} type="button" className={(props.cols || []).length === n ? "is-on" : ""} onClick={() => onColumns(n)}>{n}</button>
                ))}
              </div>
              <div className="b-colbtns">
                {(props.cols || []).map((_, i) => (
                  <button key={i} type="button" className="btn btn--sm btn--outline" onClick={() => onAddInside(i)}>+ Add to column {i + 1}</button>
                ))}
              </div>
            </div>
          )}
          {fields.length ? (
            <FieldsForm fields={fields} value={props} onChange={(next) => onChange((b) => { b.props = { ...next, cols: b.props?.cols }; if (!b.props.cols) delete b.props.cols; })} />
          ) : (
            !def.note && <p className="b-hint">This block has no settings.</p>
          )}
          {def.bare && block.type !== "module" && (
            <FieldsForm fields={STYLE_FIELDS.filter((f) => f.key === "hide")} value={style} onChange={(s) => onChange((b) => { b.style = s; })} />
          )}
        </>
      ) : (
        <>
          <FieldsForm fields={STYLE_FIELDS} value={style} onChange={(s) => onChange((b) => { b.style = s; })} />
          <div className="b-colbtns">
            <button type="button" className="btn btn--sm btn--ghost" onClick={onCopyStyle}>Copy style</button>
            {onPasteStyle && <button type="button" className="btn btn--sm btn--ghost" onClick={onPasteStyle}>Paste style</button>}
          </div>
        </>
      )}
    </div>
  );
}

function PageSettings({ page, title, seo, onClose, onApply }) {
  const [t, setT] = useState(title);
  const [s, setS] = useState({ title: seo.title || "", description: seo.description || "" });
  const [slug, setSlug] = useState(page.slug);
  return (
    <Modal title="Page settings" onClose={onClose} footer={
      <>
        <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="btn btn--primary" onClick={() => onApply(t, s, page.kind === "custom" ? slug : null)}>Apply</button>
      </>
    }>
      <div className="c-form">
        <label className="c-field"><span className="c-field__label">Page name (in the CMS and the browser tab)</span><input className="c-input" value={t} onChange={(e) => setT(e.target.value)} /></label>
        {page.kind === "custom" ? (
          <label className="c-field">
            <span className="c-field__label">Address</span>
            <div className="c-prefix"><span>{siteUrl("/")}</span><input className="c-input" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} /></div>
            <small className="c-field__help">Changing it breaks links people saved to the old address. Saved with the next draft.</small>
          </label>
        ) : (
          <p className="c-field__help">Address: <code>{pathOf(page.slug, "core")}</code> (built-in pages keep their address).</p>
        )}
        <fieldset className="c-group">
          <legend>Search engines and sharing</legend>
          <label className="c-field"><span className="c-field__label">Title shown in Google</span><input className="c-input" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} placeholder={t} /></label>
          <label className="c-field"><span className="c-field__label">Description (about 150 characters)</span><textarea className="c-input" rows={3} value={s.description} onChange={(e) => setS({ ...s, description: e.target.value })} /><small className="c-field__help">{s.description.length} characters</small></label>
        </fieldset>
      </div>
    </Modal>
  );
}

function Revisions({ page, onClose, onLoad }) {
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    get("revisions", { kind: "page", ref: String(page.id) }).then((r) => setList(r.revisions)).catch((e) => setError(e.message));
  }, [page.id]);
  const load = async (id) => {
    try {
      const r = await get("revision", { id: String(id) });
      onLoad(r.revision.data);
    } catch (e) {
      setError(e.message);
    }
  };
  return (
    <Modal title="History" onClose={onClose}>
      <p className="muted">Every publish is kept. Loading one puts it in the editor; nothing changes on the site until you publish.</p>
      <Notice kind="error">{error}</Notice>
      {!list ? <Spinner /> : list.length ? (
        <ul className="c-revs">
          {list.map((r) => (
            <li key={r.id}>
              <span><b>{r.note || "Saved"}</b> · {when(r.createdAt)}{r.by ? ` · ${r.by}` : ""}</span>
              <button type="button" className="btn btn--sm btn--outline" onClick={() => load(r.id)}>Load</button>
            </li>
          ))}
        </ul>
      ) : <p className="c-empty">No earlier versions yet. They appear here after the page is published.</p>}
    </Modal>
  );
}
