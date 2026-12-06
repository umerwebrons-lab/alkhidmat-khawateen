// Form fields built from a schema (see src/blocks/schema.js and src/cms/collections.js).
// Each field edits one key of an object; lists and groups nest further fields.
import { useEffect, useId, useRef, useState } from "react";
import { cleanHtml } from "../lib/links.js";
import { useCmsData } from "./data.jsx";
import { MediaPicker } from "./Media.jsx";
import { asset } from "./api.js";
import { Icon } from "./ui.jsx";

const optionsOf = (field, ctx) => (typeof field.options === "function" ? field.options(ctx) : field.options || []);

/** Every field of `fields` for the object `value`. */
export function FieldsForm({ fields, value, onChange, ctx }) {
  const v = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return (
    <div className="c-form">
      {fields.map((f) =>
        f.when && !f.when(v) ? null : (
          <FieldEditor key={f.key} field={f} value={v[f.key]} ctx={ctx} onChange={(x) => onChange({ ...v, [f.key]: x })} />
        )
      )}
    </div>
  );
}

function Labelled({ field, id, children, inline = false }) {
  return (
    <div className={`c-field ${inline ? "is-inline" : ""}`}>
      {field.label && (
        <label className="c-field__label" htmlFor={id}>
          {field.label}
        </label>
      )}
      {children}
      {field.help && <small className="c-field__help">{field.help}</small>}
    </div>
  );
}

export function FieldEditor({ field, value, onChange, ctx }) {
  const id = useId();
  const data = useCmsData();
  switch (field.type) {
    case "textarea":
      return (
        <Labelled field={field} id={id}>
          <textarea id={id} className="c-input" rows={field.rows || 3} value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} />
        </Labelled>
      );
    case "richtext":
      return (
        <Labelled field={field} id={id}>
          <RichTextInput id={id} value={value || ""} onChange={onChange} />
        </Labelled>
      );
    case "number":
      return (
        <Labelled field={field} id={id}>
          <input id={id} className="c-input" type="number" inputMode="decimal" min={field.min} step={field.step || "any"} value={value ?? ""}
            onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))} />
        </Labelled>
      );
    case "toggle":
      return (
        <label className="c-switch">
          <input type="checkbox" checked={value !== false && value !== undefined ? !!value : false} onChange={(e) => onChange(e.target.checked)} />
          <span className="c-switch__track" aria-hidden="true" />
          <span>{field.label}</span>
        </label>
      );
    case "select": {
      const opts = optionsOf(field, ctx);
      const raw = value ?? opts[0]?.value ?? "";
      return (
        <Labelled field={field} id={id}>
          <select id={id} className="c-input" value={String(raw)} onChange={(e) => {
            const o = opts.find((x) => String(x.value) === e.target.value);
            onChange(o ? o.value : e.target.value);
          }}>
            {opts.map((o) => <option key={String(o.value)} value={String(o.value)}>{o.label}</option>)}
          </select>
        </Labelled>
      );
    }
    case "cause":
      return (
        <Labelled field={field} id={id}>
          <select id={id} className="c-input" value={value || ""} onChange={(e) => onChange(e.target.value)}>
            <option value="">{field.emptyLabel || "None"}</option>
            {data.causes.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </Labelled>
      );
    case "image":
      return (
        <Labelled field={field} id={id}>
          <ImageInput id={id} value={value || ""} onChange={onChange} />
        </Labelled>
      );
    case "link":
      return (
        <Labelled field={field} id={id}>
          <input id={id} className="c-input" list="c-site-links" value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder="/donate or https://…" />
        </Labelled>
      );
    case "group":
      return (
        <fieldset className="c-group">
          <legend>{field.label}</legend>
          <FieldsForm fields={field.fields} value={value} onChange={onChange} ctx={ctx} />
        </fieldset>
      );
    case "list":
      return <ListInput field={field} value={Array.isArray(value) ? value : []} onChange={onChange} ctx={ctx} />;
    case "strings":
      return <StringsInput field={field} value={Array.isArray(value) ? value : []} onChange={onChange} />;
    default:
      return (
        <Labelled field={field} id={id}>
          <input id={id} className="c-input" value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} />
        </Labelled>
      );
  }
}

/** Datalist for link fields (pages, programmes, donation causes). Rendered once in the layout. */
export function LinkSuggestions() {
  const { links } = useCmsData();
  return (
    <datalist id="c-site-links">
      {links.map((l) => <option key={l.to} value={l.to}>{l.label}</option>)}
    </datalist>
  );
}

function ImageInput({ id, value, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="c-image">
      <button type="button" className="c-image__thumb" onClick={() => setOpen(true)} aria-label="Choose a photo">
        {value ? <img src={asset(value)} alt="" /> : <Icon name="image" size={24} />}
      </button>
      <div className="c-image__side">
        <input id={id} className="c-input" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Photo address, or press Choose…" />
        <div className="c-image__btns">
          <button type="button" className="btn btn--sm btn--outline" onClick={() => setOpen(true)}>Choose…</button>
          {value && <button type="button" className="btn btn--sm btn--ghost" onClick={() => onChange("")}>Remove</button>}
        </div>
      </div>
      {open && <MediaPicker value={value} onClose={() => setOpen(false)} onPick={(url) => { onChange(url); setOpen(false); }} />}
    </div>
  );
}

const plain = (html) => (html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

/** A list of items, each one a card that opens; reordered by dragging or with the arrows. */
function ListInput({ field, value, onChange, ctx }) {
  const [open, setOpen] = useState(() => (value.length === 1 ? 0 : null));
  const [drag, setDrag] = useState(null);
  const label = (item, i) => {
    let text = "";
    try {
      text = field.itemLabel ? field.itemLabel(item, i) : "";
    } catch {
      text = "";
    }
    if (!text && item && typeof item === "object") text = item.title || item.label || item.name || item.q || plain(item.text) || "";
    return text || `Item ${i + 1}`;
  };
  const move = (from, to) => {
    if (to < 0 || to >= value.length || from === to) return;
    const next = [...value];
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x);
    onChange(next);
    setOpen(open === from ? to : open);
  };
  const add = () => {
    const item = typeof field.newItem === "function" ? field.newItem(value) : JSON.parse(JSON.stringify(field.newItem ?? {}));
    onChange([...value, item]);
    setOpen(value.length);
  };
  const max = field.max || 500;
  return (
    <div className="c-list">
      <div className="c-list__head">
        <span className="c-field__label">{field.label}</span>
        <span className="muted">{value.length}</span>
      </div>
      {field.help && <small className="c-field__help">{field.help}</small>}
      {value.map((item, i) => (
        <div
          key={i}
          className={`c-item ${open === i ? "is-open" : ""} ${drag === i ? "is-drag" : ""}`}
          onDragOver={(e) => { if (drag !== null) e.preventDefault(); }}
          onDrop={(e) => { e.preventDefault(); if (drag !== null) move(drag, i); setDrag(null); }}
        >
          <div className="c-item__bar">
            <span className="c-item__grip" draggable onDragStart={() => setDrag(i)} onDragEnd={() => setDrag(null)} title="Drag to reorder" aria-hidden="true">
              <Icon name="drag" size={16} />
            </span>
            {field.thumb && field.thumb(item) && <img className="c-item__thumb" src={asset(field.thumb(item))} alt="" />}
            <button type="button" className="c-item__title" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
              {label(item, i)}
            </button>
            <span className="c-item__tools">
              <button type="button" className="c-icon-btn" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label="Move up"><Icon name="up" size={16} /></button>
              <button type="button" className="c-icon-btn" onClick={() => move(i, i + 1)} disabled={i === value.length - 1} aria-label="Move down"><Icon name="down" size={16} /></button>
              <button type="button" className="c-icon-btn" disabled={value.length >= max} onClick={() => {
                const next = [...value];
                next.splice(i + 1, 0, JSON.parse(JSON.stringify(item)));
                onChange(next);
                setOpen(i + 1);
              }} aria-label="Duplicate"><Icon name="copy" size={16} /></button>
              <button type="button" className="c-icon-btn c-danger-text" onClick={() => {
                onChange(value.filter((_, n) => n !== i));
                setOpen(null);
              }} aria-label="Remove"><Icon name="trash" size={16} /></button>
            </span>
          </div>
          {open === i && (
            <div className="c-item__body">
              {field.fields ? (
                <FieldsForm fields={field.fields} value={item} ctx={{ ...ctx, item, index: i }} onChange={(x) => onChange(value.map((y, n) => (n === i ? x : y)))} />
              ) : (
                <FieldEditor field={{ type: field.of || "text", label: "" }} value={item} onChange={(x) => onChange(value.map((y, n) => (n === i ? x : y)))} />
              )}
            </div>
          )}
        </div>
      ))}
      {value.length < max && (
        <button type="button" className="c-add" onClick={add}>
          <Icon name="plus" size={16} /> {field.addLabel || "Add"}
        </button>
      )}
    </div>
  );
}

/** Paragraphs and other plain lists of text. */
function StringsInput({ field, value, onChange }) {
  return (
    <div className="c-list">
      <div className="c-list__head"><span className="c-field__label">{field.label}</span></div>
      {value.map((s, i) => (
        <div className="c-strings__row" key={i}>
          <textarea className="c-input" rows={3} value={s} onChange={(e) => onChange(value.map((x, n) => (n === i ? e.target.value : x)))} />
          <button type="button" className="c-icon-btn c-danger-text" onClick={() => onChange(value.filter((_, n) => n !== i))} aria-label="Remove paragraph"><Icon name="trash" size={16} /></button>
        </div>
      ))}
      <button type="button" className="c-add" onClick={() => onChange([...value, ""])}><Icon name="plus" size={16} /> {field.addLabel || "Add paragraph"}</button>
    </div>
  );
}

// ---- rich text ----
const TOOLS = [
  { cmd: "bold", label: "B", title: "Bold" },
  { cmd: "italic", label: "I", title: "Italic" },
  { cmd: "formatBlock", arg: "H2", label: "H2", title: "Heading" },
  { cmd: "formatBlock", arg: "H3", label: "H3", title: "Small heading" },
  { cmd: "formatBlock", arg: "P", label: "¶", title: "Paragraph" },
  { cmd: "insertUnorderedList", label: "•", title: "Bullet list" },
  { cmd: "insertOrderedList", label: "1.", title: "Numbered list" },
  { cmd: "formatBlock", arg: "BLOCKQUOTE", label: "❝", title: "Quote" },
  { cmd: "link", label: "🔗", title: "Link" },
  { cmd: "removeFormat", label: "⌫", title: "Clear formatting" },
];

export function RichTextInput({ id, value, onChange }) {
  const box = useRef(null);
  const last = useRef(null);
  useEffect(() => {
    // Only replace the text when it changed from outside (undo, another block), so typing keeps its place
    if (box.current && value !== last.current) {
      box.current.innerHTML = cleanHtml(value);
      last.current = value;
    }
  }, [value]);
  const emit = () => {
    const html = cleanHtml(box.current.innerHTML);
    last.current = html;
    onChange(html);
  };
  const run = (t) => {
    box.current.focus();
    if (t.cmd === "link") {
      const url = window.prompt("Link address (e.g. /donate or https://…). Leave empty to remove the link.");
      if (url === null) return;
      if (url.trim()) document.execCommand("createLink", false, url.trim());
      else document.execCommand("unlink");
    } else {
      document.execCommand(t.cmd, false, t.arg ? `<${t.arg}>` : undefined);
    }
    emit();
  };
  return (
    <div className="c-rte">
      <div className="c-rte__bar" role="toolbar" aria-label="Text formatting">
        {TOOLS.map((t) => (
          <button key={t.title} type="button" title={t.title} aria-label={t.title} onMouseDown={(e) => e.preventDefault()} onClick={() => run(t)}>
            {t.label}
          </button>
        ))}
      </div>
      <div
        id={id}
        ref={box}
        className="c-rte__area prose"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        onInput={emit}
        onBlur={emit}
        onPaste={(e) => {
          // pasted text arrives without the formatting of the page it came from
          e.preventDefault();
          document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
        }}
      />
    </div>
  );
}
