// Media library: upload photos, describe them, delete them, and pick one for an image field.
import { useCallback, useEffect, useRef, useState } from "react";
import { asset, get, post, upload } from "./api.js";
import { Icon, Modal, Notice, PageHead, Spinner, useUi, when } from "./ui.jsx";

const kb = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

function useMedia() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    get("media.list", { q, page: String(page) }).then((d) => { setData(d); setError(""); }).catch((e) => setError(e.message));
  }, [q, page]);
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);
  return { q, setQ, page, setPage, data, error, load };
}

/** Upload area: click to choose or drop photos. */
function Uploader({ onDone }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(0);
  const [over, setOver] = useState(false);
  const { toast } = useUi();
  const send = async (files) => {
    const list = [...files].filter((f) => f.type.startsWith("image/"));
    if (!list.length) return toast("Choose JPG, PNG, WebP or GIF photos.", "error");
    setBusy(list.length);
    let last = null;
    for (const f of list) {
      try {
        last = (await upload(f)).media;
      } catch (e) {
        toast(`${f.name}: ${e.message}`, "error");
      }
      setBusy((n) => n - 1);
    }
    if (last) toast(list.length > 1 ? "Photos uploaded" : "Photo uploaded");
    onDone?.(last);
  };
  return (
    <div
      className={`c-drop ${over ? "is-over" : ""}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); send(e.dataTransfer.files); }}
    >
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={(e) => { send(e.target.files); e.target.value = ""; }} />
      {busy ? (
        <Spinner label={`Uploading ${busy} photo${busy > 1 ? "s" : ""}…`} />
      ) : (
        <>
          <Icon name="media" size={26} />
          <p><b>Drop photos here</b> or <button type="button" className="c-linkbtn" onClick={() => input.current?.click()}>choose from your computer</button></p>
          <small>JPG, PNG, WebP or GIF, up to 8 MB. Large photos are resized to 2400 px automatically.</small>
        </>
      )}
    </div>
  );
}

function Grid({ items, onPick, picked }) {
  return (
    <div className="c-media-grid">
      {items.map((m) => (
        <button type="button" key={m.id} className={`c-media ${picked === m.url ? "is-picked" : ""}`} onClick={() => onPick(m)} title={m.name}>
          <img src={asset(m.url)} alt={m.alt || ""} loading="lazy" />
          <span>{m.alt || m.name}</span>
        </button>
      ))}
    </div>
  );
}

export function MediaLibrary() {
  const m = useMedia();
  const [open, setOpen] = useState(null);
  return (
    <>
      <PageHead title="Media" text="Photos uploaded for the website. Built-in photos (in /images) can still be used by typing their address." />
      <Uploader onDone={() => m.load()} />
      <div className="c-toolbar">
        <div className="c-search">
          <Icon name="search" size={16} />
          <input type="search" placeholder="Search by file name or description" value={m.q} onChange={(e) => { m.setQ(e.target.value); m.setPage(1); }} />
        </div>
        {m.data && <span className="muted">{m.data.total} photo{m.data.total === 1 ? "" : "s"}</span>}
      </div>
      <Notice kind="error">{m.error}</Notice>
      {!m.data ? <Spinner /> : m.data.media.length ? <Grid items={m.data.media} onPick={setOpen} /> : <p className="c-empty">No photos yet. Upload the first one above.</p>}
      <Pager data={m.data} page={m.page} setPage={m.setPage} />
      {open && <MediaDetails item={open} onClose={() => setOpen(null)} onChanged={() => { setOpen(null); m.load(); }} />}
    </>
  );
}

function MediaDetails({ item, onClose, onChanged }) {
  const [alt, setAlt] = useState(item.alt || "");
  const [busy, setBusy] = useState(false);
  const { toast, confirm } = useUi();
  const save = async () => {
    setBusy(true);
    try {
      await post("media.update", { id: item.id, alt });
      toast("Description saved");
      onChanged();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!(await confirm("Delete this photo? Pages and sections that use it will show an empty space until you choose another.", { yes: "Delete photo", danger: true }))) return;
    try {
      await post("media.delete", { id: item.id });
      toast("Photo deleted");
      onChanged();
    } catch (e) {
      toast(e.message, "error");
    }
  };
  return (
    <Modal title={item.name} onClose={onClose} wide footer={
      <>
        <button type="button" className="btn btn--ghost c-danger-text" onClick={remove}><Icon name="trash" size={16} /> Delete</button>
        <button type="button" className="btn btn--primary" onClick={save} disabled={busy}>Save</button>
      </>
    }>
      <div className="c-media-detail">
        <img src={asset(item.url)} alt={item.alt || ""} />
        <div>
          <dl className="c-dl">
            <div><dt>Address</dt><dd><code>{item.url}</code></dd></div>
            <div><dt>Size</dt><dd>{item.width} × {item.height} px · {kb(item.size)}</dd></div>
            <div><dt>Uploaded</dt><dd>{when(item.createdAt)}{item.by ? ` by ${item.by}` : ""}</dd></div>
          </dl>
          <label className="c-field">
            <span className="c-field__label">Description (read aloud to blind visitors)</span>
            <input className="c-input" value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="e.g. Volunteers handing out winter packs in Thar" />
          </label>
        </div>
      </div>
    </Modal>
  );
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

/** Choose a photo for a field: from the library, a fresh upload, or by address. */
export function MediaPicker({ value, onPick, onClose }) {
  const m = useMedia();
  const [addr, setAddr] = useState(value || "");
  return (
    <Modal title="Choose a photo" onClose={onClose} wide footer={
      <form className="c-addr" onSubmit={(e) => { e.preventDefault(); if (addr.trim()) onPick(addr.trim()); }}>
        <input className="c-input" value={addr} onChange={(e) => setAddr(e.target.value)} placeholder="…or type an address, e.g. /images/work/wash/g1.jpg" aria-label="Photo address" />
        <button className="btn btn--outline">Use address</button>
      </form>
    }>
      <Uploader onDone={(media) => { if (media) onPick(media.url); }} />
      <div className="c-toolbar">
        <div className="c-search">
          <Icon name="search" size={16} />
          <input type="search" placeholder="Search photos" value={m.q} onChange={(e) => { m.setQ(e.target.value); m.setPage(1); }} />
        </div>
      </div>
      <Notice kind="error">{m.error}</Notice>
      {!m.data ? <Spinner /> : m.data.media.length ? <Grid items={m.data.media} picked={value} onPick={(x) => onPick(x.url)} /> : <p className="c-empty">No uploaded photos yet.</p>}
      <Pager data={m.data} page={m.page} setPage={m.setPage} />
    </Modal>
  );
}
