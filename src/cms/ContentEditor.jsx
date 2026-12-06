// Content sections (menus, programmes, appeals, causes and prices, news ...): a form on the left and the
// real website on the right, showing unsaved changes as you type.
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { SECTIONS, SECTION_GROUPS, sectionByKey } from "./collections.js";
import { get, post, siteUrl } from "./api.js";
import { useCmsData } from "./data.jsx";
import { FieldEditor, FieldsForm } from "./fields.jsx";
import { Icon, Modal, Notice, PageHead, Spinner, useUi, when } from "./ui.jsx";

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const clone = (v) => JSON.parse(JSON.stringify(v ?? null));

/** The list of sections, grouped. */
export function ContentIndex() {
  const data = useCmsData();
  const [q, setQ] = useState("");
  const match = (s) => !q || `${s.title} ${s.text || ""}`.toLowerCase().includes(q.toLowerCase());
  return (
    <>
      <PageHead title="Content" text="Wording, photos, prices, menus and lists used across the website. Changes show on the site as soon as you save." />
      <div className="c-toolbar">
        <div className="c-search">
          <Icon name="search" size={16} />
          <input type="search" placeholder="Find a section, e.g. prices, menu, appeals" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      {SECTION_GROUPS.map((g) => {
        const list = SECTIONS.filter((s) => s.group === g && match(s));
        if (!list.length) return null;
        return (
          <section key={g} className="c-card">
            <h2 className="c-card__title">{g}</h2>
            <div className="c-tiles">
              {list.map((s) => {
                const info = data.info(s.key);
                const value = data.current(s.key);
                return (
                  <Link key={s.key} to={`/content/${s.key}`} className="c-tile">
                    <b>{s.title}</b>
                    {s.text && <span>{s.text}</span>}
                    <small className="muted">
                      {Array.isArray(value) ? `${value.length} item${value.length === 1 ? "" : "s"} · ` : ""}
                      {info ? `Edited ${when(info.updatedAt)}${info.updatedBy ? ` by ${info.updatedBy}` : ""}` : "Built-in wording"}
                    </small>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}

export default function ContentEditor() {
  const { key } = useParams();
  const section = sectionByKey(key);
  const data = useCmsData();
  const { toast, confirm } = useUi();
  const info = data.info(key);
  const saved = data.current(key);
  const [value, setValue] = useState(() => clone(saved));
  const [base, setBase] = useState(() => clone(saved)); // what the form started from
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState(false);
  const [wide, setWide] = useState(false);
  const dirty = !same(value, base);

  // A different section, or a fresh load after a reload, starts the form again
  useEffect(() => {
    setValue(clone(data.current(key)));
    setBase(clone(data.current(key)));
    setError("");
    setConflict(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // ---- preview
  const items = Array.isArray(value) ? value : [];
  const [previewItem, setPreviewItem] = useState(0);
  const path = section?.previewOf ? section.previewOf(items[previewItem]) : section?.preview || "/";
  const frame = useRef(null);
  const send = () => frame.current?.contentWindow?.postMessage({ type: "akt:content", sections: { [key]: value } }, window.location.origin);
  useEffect(() => {
    const onMsg = (e) => {
      if (e.origin === window.location.origin && e.source === frame.current?.contentWindow && e.data?.type === "akt:frame-ready") send();
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  });
  useEffect(() => {
    const t = setTimeout(send, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  if (!section) return <><PageHead title="Not found" /><Notice kind="error">There is no content section called “{key}”.</Notice><Link to="/content" className="btn btn--outline">All content</Link></>;
  if (!data.ready) return <Spinner />;

  const save = async () => {
    const problem = section.validate ? section.validate(value) : null;
    if (problem) {
      setError(problem);
      toast(problem, "error");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const r = await post("content.save", { key, data: value, version: info?.version || 0 });
      data.setSection(key, { data: r.data, version: r.version, updatedAt: new Date().toISOString(), updatedBy: "you" });
      setValue(clone(r.data));
      setBase(clone(r.data));
      toast(r.unchanged ? "Nothing had changed." : "Saved. The website shows it now.");
    } catch (e) {
      if (e.status === 409) setConflict(true);
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!(await confirm(`Put “${section.title}” back to the wording built into the website? Your saved version stays in the history.`, { yes: "Use built-in", danger: true }))) return;
    try {
      await post("content.reset", { key });
      data.setSection(key, null);
      const b = clone(data.builtIn[key]);
      setValue(b);
      setBase(b);
      toast("The built-in wording is back.");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const reloadTheirs = async () => {
    try {
      const c = await get("content.get");
      const theirs = clone(c.content?.[key]?.data ?? data.builtIn[key]);
      await data.reload();
      setValue(theirs);
      setBase(theirs);
      setConflict(false);
      setError("");
      toast("Their version is loaded. Make your changes again and save.");
    } catch (e) {
      setError(e.message);
    }
  };

  const listField = section.kind === "list" && {
    type: "list", label: "", fields: section.fields, itemLabel: section.itemLabel, newItem: section.newItem ?? {},
    thumb: section.thumb, addLabel: section.addLabel, max: section.max, help: section.listHelp,
  };

  return (
    <div className={`ce ${wide ? "is-wide" : ""}`}>
      <div className="ce-form">
        <PageHead
          back={<Link to="/content" className="c-back"><Icon name="back" size={16} /> Content</Link>}
          title={section.title}
          text={section.text}
        />
        <div className="ce-bar">
          <span className={`c-chip ${dirty ? "is-draft" : info ? "is-live" : ""}`}>
            {dirty ? "Unsaved changes" : info ? `Saved ${when(info.updatedAt)}` : "Built-in wording"}
          </span>
          <span className="ce-bar__end">
            <button type="button" className="c-icon-btn" onClick={() => setHistory(true)} title="History" aria-label="History"><Icon name="history" /></button>
            {info && <button type="button" className="btn btn--sm btn--ghost" onClick={reset}>Use built-in</button>}
            <button type="button" className="btn btn--sm btn--ghost" disabled={!dirty || busy} onClick={() => { setValue(clone(base)); setError(""); }}>Discard</button>
            <button type="button" className="btn btn--sm btn--primary" disabled={!dirty || busy} onClick={save}>{busy ? "Saving…" : "Save"}</button>
          </span>
        </div>
        <Notice kind="error" action={conflict ? <button type="button" className="c-linkbtn" onClick={reloadTheirs}>Load their version</button> : null}>{error}</Notice>
        {section.kind === "list" && <FieldEditor field={listField} value={items} onChange={setValue} ctx={{ section: key }} />}
        {section.kind === "object" && <FieldsForm fields={section.fields} value={value} onChange={setValue} ctx={{ section: key }} />}
        {section.kind === "value" && (
          <FieldsForm fields={[section.field]} value={{ value }} onChange={(o) => setValue(o.value)} ctx={{ section: key }} />
        )}
      </div>

      <div className="ce-preview">
        <div className="ce-preview__bar">
          <span className="muted">Preview{dirty ? " (unsaved changes included)" : ""}</span>
          {section.previewOf && items.length > 0 && (
            <select className="c-input c-input--sm" value={previewItem} onChange={(e) => setPreviewItem(Number(e.target.value))} aria-label="Page to preview">
              {items.map((it, i) => <option key={i} value={i}>{it.title || it.name || `Item ${i + 1}`}</option>)}
            </select>
          )}
          <span className="ce-preview__end">
            <button type="button" className="c-icon-btn" onClick={() => frame.current?.contentWindow?.location.reload()} title="Reload preview" aria-label="Reload preview"><Icon name="redo" size={16} /></button>
            <button type="button" className="c-icon-btn" onClick={() => setWide(!wide)} title={wide ? "Smaller preview" : "Bigger preview"} aria-label="Change preview size"><Icon name="desktop" size={16} /></button>
            <a className="c-icon-btn" href={siteUrl(path)} target="_blank" rel="noreferrer" title="Open the live page" aria-label="Open the live page"><Icon name="external" size={16} /></a>
          </span>
        </div>
        <iframe ref={frame} key={path} name="akt-preview-content" title="Website preview" src={siteUrl(path)} />
      </div>

      {history && (
        <ContentHistory
          k={key}
          onClose={() => setHistory(false)}
          onLoad={(d) => { setValue(clone(d)); setHistory(false); toast("Earlier version loaded. Save to put it on the website."); }}
        />
      )}
    </div>
  );
}

function ContentHistory({ k, onClose, onLoad }) {
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    get("revisions", { kind: "content", ref: k }).then((r) => setList(r.revisions)).catch((e) => setError(e.message));
  }, [k]);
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
      <p className="muted">The version before every save is kept (the last 40). Loading one puts it in the form; the website changes only when you save.</p>
      <Notice kind="error">{error}</Notice>
      {!list ? <Spinner /> : list.length ? (
        <ul className="c-revs">
          {list.map((r) => (
            <li key={r.id}>
              <span><b>{r.note || "Before a save"}</b> · {when(r.createdAt)}{r.by ? ` · ${r.by}` : ""}</span>
              <button type="button" className="btn btn--sm btn--outline" onClick={() => load(r.id)}>Load</button>
            </li>
          ))}
        </ul>
      ) : <p className="c-empty">No earlier versions yet.</p>}
    </Modal>
  );
}
