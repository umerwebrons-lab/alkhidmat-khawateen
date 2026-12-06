// Blog: the posts shown under "Latest Activity" on the website and in the Media menu.
// A list of posts (all / published / scheduled / drafts / trash), a post editor with a live preview, and categories.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { samplePosts } from "../data/live.js";
import { cleanHtml } from "../lib/links.js";
import { asset, get, post, siteUrl } from "./api.js";
import { FieldEditor } from "./fields.jsx";
import { MediaPicker } from "./Media.jsx";
import { useSession } from "./Office.jsx";
import { Icon, Modal, Notice, PageHead, Spinner, useUi, when } from "./ui.jsx";

const BLOG = "/latest-activity";
const STATUS = {
  published: { label: "Published", cls: "is-live" },
  scheduled: { label: "Scheduled", cls: "is-scheduled" },
  draft: { label: "Draft", cls: "is-draft" },
  trash: { label: "In trash", cls: "" },
};
const TABS = [["all", "All"], ["published", "Published"], ["scheduled", "Scheduled"], ["draft", "Drafts"], ["trash", "Trash"]];

export const slugify = (s) =>
  String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70);

/** A time from the server ("2027-01-05 09:30:00", UTC) or from this editor (ISO with Z) as a Date. */
function parseUtc(s) {
  if (!s) return null;
  const t = String(s);
  const d = new Date(/[zZ]$|[+-]\d\d:?\d\d$/.test(t) ? t : t.replace(" ", "T") + "Z");
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Value for <input type="datetime-local"> in this computer's time. */
function toLocalInput(utc) {
  const d = parseUtc(utc);
  if (!d) return "";
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
const fromLocalInput = (v) => (v ? new Date(v).toISOString() : "");
const plainText = (html) => (html || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const wordCount = (html) => (plainText(html).match(/\S+/g) || []).length;

function useBlogData() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const reload = useCallback(async () => {
    try {
      const r = await get("posts.list");
      setData({ posts: r.posts || [], categories: r.categories || [] });
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  return { data, error, reload };
}

const statusChip = (p) => {
  const s = STATUS[p.status] || STATUS.draft;
  return <span className={`c-chip ${s.cls}`}>{s.label}</span>;
};

function dateLine(p) {
  if (p.status === "published") return `Published ${when(p.publishAt)}`;
  if (p.status === "scheduled") return `Goes live ${when(p.publishAt)}`;
  return `Last saved ${when(p.updatedAt)}${p.updatedBy ? ` · ${p.updatedBy}` : ""}`;
}

// ------------------------------------------------------------------------------------------------ list

export function Posts() {
  const { data, error, reload } = useBlogData();
  const { toast, confirm } = useUi();
  const navigate = useNavigate();
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [importing, setImporting] = useState(false);

  const rows = useMemo(() => {
    if (!data) return [];
    const needle = q.trim().toLowerCase();
    return data.posts.filter(
      (p) =>
        (tab === "all" ? p.status !== "trash" : p.status === tab) &&
        (!cat || String(p.categoryId) === cat) &&
        (!needle || `${p.title} ${p.slug} ${p.author} ${p.tags.join(" ")}`.toLowerCase().includes(needle))
    );
  }, [data, tab, q, cat]);

  if (error && !data) return <Notice kind="error" action={<button type="button" className="c-linkbtn" onClick={reload}>Try again</button>}>{error}</Notice>;
  if (!data) return <Spinner />;

  const count = (s) => data.posts.filter((p) => (s === "all" ? p.status !== "trash" : p.status === s)).length;
  const live = count("published");

  const act = async (action, p, done) => {
    try {
      const r = await post(action, { id: p.id });
      await reload();
      toast(done);
      return r;
    } catch (e) {
      toast(e.message, "error");
      return null;
    }
  };

  const importSamples = async () => {
    setImporting(true);
    try {
      for (const s of [...samplePosts()].reverse()) {
        const c = data.categories.find((x) => x.slug === s.category);
        await post("posts.save", {
          title: s.title, slug: s.slug, excerpt: s.excerpt, body: s.body, cover: s.cover, coverAlt: s.coverAlt,
          categoryId: c ? c.id : null, tags: s.tags, author: s.author, featured: s.featured, status: "published",
          publishAt: `${s.date.replace(" ", "T")}Z`, seo: {},
        });
      }
      toast("The sample stories are now posts you can edit");
    } catch (e) {
      toast(e.message, "error");
    }
    await reload();
    setImporting(false);
  };

  return (
    <>
      <PageHead title="Blog" text="Stories shown under Latest Activity on the website, on the home page and in the Media menu. Newest first.">
        <Link to="/blog/categories" className="btn btn--outline">Categories</Link>
        <button type="button" className="btn btn--primary" onClick={() => navigate("/blog/edit/new")}><Icon name="plus" size={16} /> New post</button>
      </PageHead>

      {live === 0 && (
        <Notice
          kind="warn"
          action={data.posts.some((p) => samplePosts().some((s) => s.slug === p.slug)) ? null : (
            <button type="button" className="btn btn--sm btn--outline" disabled={importing} onClick={async () => {
              if (await confirm("Add the 4 sample stories the website shows now as published posts, so you can edit or remove them?", { yes: "Add them" })) importSamples();
            }}>{importing ? "Adding…" : "Add the samples as posts"}</button>
          )}
        >
          No post is published yet, so the website shows 4 sample stories. They disappear as soon as you publish your first post.
        </Notice>
      )}

      <div className="c-toolbar">
        <div className="c-seg" role="tablist" aria-label="Show">
          {TABS.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "is-on" : ""} onClick={() => setTab(id)}>
              {label} <small className="muted">{count(id)}</small>
            </button>
          ))}
        </div>
        <div className="c-row-btns">
          <select className="c-input c-input--sm" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
            <option value="">All categories</option>
            {data.categories.map((c) => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
          </select>
          <div className="c-search">
            <Icon name="search" size={16} />
            <input type="search" placeholder="Search posts" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="c-table-wrap">
        {rows.length ? (
          <table className="c-table bl-table">
            <thead><tr><th>Post</th><th>Category</th><th>Status</th><th>Author</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="bl-post">
                      {p.cover ? <img src={asset(p.cover)} alt="" className="bl-post__img" /> : <span className="bl-post__img" aria-hidden="true" />}
                      <div>
                        {p.status === "trash" ? <b>{p.title}</b> : <Link to={`/blog/edit/${p.id}`} className="c-strong">{p.title}</Link>}
                        {p.featured && <span className="c-chip bl-feat">Featured</span>}
                        <small className="bl-post__line">{BLOG}/{p.slug}</small>
                      </div>
                    </div>
                  </td>
                  <td>{p.categoryName || <span className="muted">None</span>}</td>
                  <td>{statusChip(p)}<small className="bl-post__line">{dateLine(p)}</small></td>
                  <td>{p.author}</td>
                  <td className="c-actions">
                    {p.status === "trash" ? (
                      <>
                        <button type="button" className="btn btn--sm btn--outline" onClick={() => act("posts.restore", p, "Restored as a draft")}>Restore</button>
                        <button type="button" className="c-icon-btn c-danger-text" title="Delete for ever" aria-label={`Delete ${p.title} for ever`} onClick={async () => {
                          if (await confirm(`Delete "${p.title}" for ever? This cannot be undone.`, { yes: "Delete for ever", danger: true })) act("posts.delete", p, "Post deleted");
                        }}><Icon name="trash" size={16} /></button>
                      </>
                    ) : (
                      <>
                        <Link className="btn btn--sm btn--outline" to={`/blog/edit/${p.id}`}>Edit</Link>
                        {p.status === "published" && <a className="c-icon-btn" href={siteUrl(`${BLOG}/${p.slug}`)} target="_blank" rel="noreferrer" title="View on the site" aria-label={`View ${p.title}`}><Icon name="external" size={16} /></a>}
                        <button type="button" className="c-icon-btn" title="Duplicate" aria-label={`Duplicate ${p.title}`} onClick={async () => {
                          const r = await act("posts.duplicate", p, "Copy made as a draft");
                          if (r?.post) navigate(`/blog/edit/${r.post.id}`);
                        }}><Icon name="copy" size={16} /></button>
                        <button type="button" className="c-icon-btn c-danger-text" title="Move to trash" aria-label={`Move ${p.title} to the trash`} onClick={async () => {
                          if (await confirm(`Move "${p.title}" to the trash? It comes off the website at once. You can restore it from Trash.`, { yes: "Move to trash", danger: true })) act("posts.trash", p, "Moved to the trash");
                        }}><Icon name="trash" size={16} /></button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="c-empty c-pad">{tab === "trash" ? "The trash is empty." : q || cat ? "No posts match." : "No posts yet. Press “New post” to write the first one."}</p>
        )}
      </div>
    </>
  );
}

// ------------------------------------------------------------------------------------------------ editor

const EMPTY = {
  id: null, version: 0, status: "draft", title: "", slug: "", excerpt: "", body: "", cover: "", coverAlt: "",
  categoryId: null, tags: [], author: "", featured: false, publishAt: null, seo: { title: "", description: "" },
};

export function PostEditor() {
  const { id } = useParams();
  const isNew = id === "new";
  const navigate = useNavigate();
  const { toast, confirm } = useUi();
  const { staff } = useSession();
  const [cats, setCats] = useState(null);
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState(null); // the post as last saved (status, version, slug …)
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState({});
  const [busy, setBusy] = useState("");
  const [view, setView] = useState("write");
  const [history, setHistory] = useState(false);
  const [newCat, setNewCat] = useState(false);
  const dirty = useMemo(() => form && saved && JSON.stringify(form) !== JSON.stringify(saved.form), [form, saved]);

  // The address changes from /new to /<id> after the first save: the form already holds that post
  const created = useRef(null);
  useEffect(() => {
    if (created.current && created.current === id) {
      created.current = null;
      return undefined;
    }
    // Another post (or a new one) opened in the same editor: never show the previous post's state meanwhile
    setForm(null);
    setSaved(null);
    setSlugTouched(false);
    setError({});
    setView("write");
    let off = false;
    (async () => {
      try {
        const list = await get("posts.list");
        if (off) return;
        setCats(list.categories || []);
        if (isNew) {
          const f = { ...EMPTY, author: staff.name };
          setForm(f);
          setSaved({ form: f, status: "draft", version: 0 });
        } else {
          const r = await get("posts.get", { id });
          if (off) return;
          const f = formOf(r.post);
          setForm(f);
          setSaved({ form: f, status: r.post.status, version: r.post.version, slug: r.post.slug, publishAt: r.post.publishAt });
          setSlugTouched(true);
        }
      } catch (e) {
        if (!off) setError({ load: e.message });
      }
    })();
    return () => {
      off = true;
    };
  }, [id, isNew, staff.name]);

  // Leaving with unsaved changes asks first
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setTitle = (title) => set({ title, ...(slugTouched ? {} : { slug: slugify(title) }) });

  const save = useCallback(async (status) => {
    if (!form) return;
    setBusy(status);
    setError({});
    try {
      const body = { ...form, status, version: saved.version, body: cleanHtml(form.body, { media: true }) };
      const r = await post("posts.save", body);
      const f = formOf(r.post);
      setForm(f);
      setSaved({ form: f, status: r.post.status, version: r.post.version, slug: r.post.slug, publishAt: r.post.publishAt });
      setSlugTouched(true);
      toast(
        r.post.status === "published" ? (saved.status === "published" ? "Changes are live" : "Published. It is on the website now")
          : r.post.status === "scheduled" ? `Scheduled for ${when(r.post.publishAt)}`
            : "Draft saved"
      );
      if (isNew) {
        created.current = String(r.post.id);
        navigate(`/blog/edit/${r.post.id}`, { replace: true });
      }
    } catch (e) {
      setError({ [e.field || "form"]: e.message, conflict: e.status === 409 });
      toast(e.message, "error");
    }
    setBusy("");
  }, [form, saved, isNew, navigate, toast]);

  // Ctrl+S saves (keeps a published post published)
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!busy) save(saved?.status === "published" || saved?.status === "scheduled" ? "published" : "draft");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save, saved, busy]);

  if (error.load) return <Notice kind="error">{error.load}</Notice>;
  if (!form || !cats) return <Spinner label="Opening the post…" />;

  const live = saved.status === "published" || saved.status === "scheduled";
  const future = (parseUtc(form.publishAt)?.getTime() || 0) > Date.now();
  const words = wordCount(form.body);
  const minutes = Math.max(1, Math.ceil(words / 200));
  const category = cats.find((c) => c.id === form.categoryId);
  const back = async () => {
    if (!dirty || (await confirm("Leave without saving your changes?", { yes: "Leave", danger: true }))) navigate("/blog");
  };
  const primaryLabel = busy === "published" ? "Saving…" : saved.status === "published" ? "Update" : future ? "Schedule" : "Publish";

  return (
    <div className="pe">
      <div className="pe-bar">
        <button type="button" className="c-back c-linkbtn" onClick={back}><Icon name="back" size={16} /> All posts</button>
        <span className={`c-chip ${dirty ? "is-draft" : (STATUS[saved.status] || STATUS.draft).cls}`}>{dirty ? "Unsaved changes" : (STATUS[saved.status] || STATUS.draft).label}</span>
        <div className="pe-bar__end">
          <div className="c-seg" role="tablist" aria-label="Editor view">
            <button type="button" role="tab" aria-selected={view === "write"} className={view === "write" ? "is-on" : ""} onClick={() => setView("write")}>Write</button>
            <button type="button" role="tab" aria-selected={view === "preview"} className={view === "preview" ? "is-on" : ""} onClick={() => setView("preview")}>Preview</button>
          </div>
          {form.id && <button type="button" className="c-icon-btn" title="Earlier versions" aria-label="Earlier versions" onClick={() => setHistory(true)}><Icon name="history" /></button>}
          {saved.status === "published" && <a className="c-icon-btn" href={siteUrl(`${BLOG}/${saved.slug}`)} target="_blank" rel="noreferrer" title="View on the website" aria-label="View on the website"><Icon name="external" /></a>}
        </div>
      </div>

      {error.conflict && (
        <Notice kind="error" action={<button type="button" className="c-linkbtn" onClick={() => window.location.reload()}>Reload</button>}>
          {error.form}
        </Notice>
      )}
      {!error.conflict && <Notice kind="error">{error.form}</Notice>}

      <div className="pe-grid">
        <div className="pe-main">
          {view === "write" ? (
            <>
              <label className="sr-only" htmlFor="pe-title">Title</label>
              <input id="pe-title" className="pe-title" value={form.title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a title" autoFocus={isNew} />
              {error.title && <small className="c-field__error">{error.title}</small>}
              <label className="c-field pe-slug">
                <span className="c-field__label">Address</span>
                <div className="c-prefix">
                  <span>{siteUrl(`${BLOG}/`)}</span>
                  <input className="c-input" value={form.slug} onChange={(e) => { setSlugTouched(true); set({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") }); }} placeholder="made-from-the-title" />
                </div>
                {error.slug ? <small className="c-field__error">{error.slug}</small> : live && form.slug !== saved.slug ? (
                  <small className="c-field__help c-danger-text">Changing the address of a published post breaks links people have already shared.</small>
                ) : <small className="c-field__help">Made from the title. Lower-case letters, numbers and hyphens.</small>}
              </label>
              <BodyEditor value={form.body} onChange={(body) => set({ body })} />
              <div className="pe-count" aria-live="polite">{words} words · about {minutes} min read</div>
              {error.body && <small className="c-field__error">{error.body}</small>}
              <label className="c-field">
                <span className="c-field__label">Summary (excerpt)</span>
                <textarea className="c-input" rows={3} maxLength={600} value={form.excerpt} onChange={(e) => set({ excerpt: e.target.value })} placeholder="One or two sentences shown on the story cards." />
                <small className="c-field__help">{form.excerpt.length}/600. Leave it empty to use the opening words of the post.</small>
              </label>
            </>
          ) : (
            <PostPreviewFrame form={form} category={category} minutes={minutes} publishAt={form.publishAt || saved.publishAt} />
          )}
        </div>

        <aside className="pe-side">
          <section className="c-card pe-box">
            <h2 className="c-card__title">Publish</h2>
            <label className="c-field">
              <span className="c-field__label">Publish on</span>
              <input type="datetime-local" className="c-input" value={toLocalInput(form.publishAt)} onChange={(e) => set({ publishAt: e.target.value ? fromLocalInput(e.target.value) : null })} />
              <small className="c-field__help">{future ? "A future time schedules the post: it goes live by itself then." : "Empty means now. A past date back-dates the story; a future one schedules it."}</small>
              {error.publishAt && <small className="c-field__error">{error.publishAt}</small>}
            </label>
            <div className="pe-actions">
              <button type="button" className="btn btn--outline" disabled={!!busy || (saved.status === "draft" && !dirty && !isNew)} onClick={async () => {
                if (live && !(await confirm("Switch this post back to a draft? It comes off the website until you publish it again.", { yes: "Switch to draft" }))) return;
                save("draft");
              }}>
                {busy === "draft" ? "Saving…" : live ? "Switch to draft" : "Save draft"}
              </button>
              <button type="button" className="btn btn--primary" disabled={!!busy || !form.title.trim() || (saved.status === "published" && !dirty)} onClick={() => save("published")}>
                {primaryLabel}
              </button>
            </div>
            {form.id && (
              <button type="button" className="c-linkbtn c-danger-text pe-trash" onClick={async () => {
                if (!(await confirm(`Move "${form.title}" to the trash? It comes off the website at once.`, { yes: "Move to trash", danger: true }))) return;
                try {
                  await post("posts.trash", { id: form.id });
                  setSaved((s) => ({ ...s, form }));
                  toast("Moved to the trash");
                  navigate("/blog");
                } catch (e) {
                  toast(e.message, "error");
                }
              }}>Move to trash</button>
            )}
            <small className="c-field__help">Ctrl+S saves. A published post stays published when you save.</small>
          </section>

          <section className="c-card pe-box">
            <h2 className="c-card__title">Category</h2>
            <div className="pe-cats">
              <label className="c-check"><input type="radio" name="pe-cat" checked={form.categoryId == null} onChange={() => set({ categoryId: null })} /> None</label>
              {cats.map((c) => (
                <label key={c.id} className="c-check"><input type="radio" name="pe-cat" checked={form.categoryId === c.id} onChange={() => set({ categoryId: c.id })} /> {c.name}</label>
              ))}
            </div>
            {error.categoryId && <small className="c-field__error">{error.categoryId}</small>}
            <button type="button" className="c-linkbtn" onClick={() => setNewCat(true)}>+ New category</button>
          </section>

          <section className="c-card pe-box">
            <h2 className="c-card__title">Tags</h2>
            <TagsInput value={form.tags} onChange={(tags) => set({ tags })} />
          </section>

          <section className="c-card pe-box">
            <h2 className="c-card__title">Featured image</h2>
            <FieldEditor field={{ key: "cover", type: "image" }} value={form.cover} onChange={(cover) => set({ cover })} />
            <label className="c-field">
              <span className="c-field__label">Describe the photo</span>
              <input className="c-input" value={form.coverAlt} maxLength={200} onChange={(e) => set({ coverAlt: e.target.value })} placeholder="For people who cannot see it" />
            </label>
          </section>

          <section className="c-card pe-box">
            <h2 className="c-card__title">Options</h2>
            <FieldEditor field={{ key: "featured", type: "toggle", label: "Feature this post (large, at the top of Latest Activity)" }} value={form.featured} onChange={(featured) => set({ featured })} />
            <label className="c-field">
              <span className="c-field__label">Author</span>
              <input className="c-input" value={form.author} maxLength={120} onChange={(e) => set({ author: e.target.value })} />
            </label>
          </section>

          <section className="c-card pe-box">
            <h2 className="c-card__title">Search engines</h2>
            <label className="c-field">
              <span className="c-field__label">SEO title</span>
              <input className="c-input" value={form.seo.title} maxLength={120} onChange={(e) => set({ seo: { ...form.seo, title: e.target.value } })} placeholder={form.title} />
              <small className={`c-field__help ${form.seo.title.length > 60 ? "c-danger-text" : ""}`}>{form.seo.title.length}/60 · empty uses the title</small>
            </label>
            <label className="c-field">
              <span className="c-field__label">Meta description</span>
              <textarea className="c-input" rows={3} maxLength={320} value={form.seo.description} onChange={(e) => set({ seo: { ...form.seo, description: e.target.value } })} placeholder={form.excerpt || "Empty uses the summary"} />
              <small className={`c-field__help ${form.seo.description.length > 160 ? "c-danger-text" : ""}`}>{form.seo.description.length}/160</small>
            </label>
            <div className="pe-serp" aria-label="How it may look in Google">
              <span className="pe-serp__url">{siteUrl(`${BLOG}/${form.slug || slugify(form.title) || "…"}`)}</span>
              <b className="pe-serp__title">{(form.seo.title || form.title || "Post title").slice(0, 70)}</b>
              <span className="pe-serp__text">{(form.seo.description || form.excerpt || plainText(form.body)).slice(0, 160) || "The summary appears here."}</span>
            </div>
          </section>
        </aside>
      </div>

      {history && <PostHistory postId={form.id} onClose={() => setHistory(false)} onLoad={(d) => { set({ ...d, seo: { title: "", description: "", ...(d.seo || {}) } }); setHistory(false); toast("Earlier version loaded. Save to keep it."); }} />}
      {newCat && (
        <CategoryForm
          onClose={() => setNewCat(false)}
          onSaved={(c) => { setCats((list) => [...list, c]); set({ categoryId: c.id }); setNewCat(false); }}
        />
      )}
    </div>
  );
}

function formOf(p) {
  const seo = p.seo && !Array.isArray(p.seo) ? p.seo : {};
  return {
    id: p.id, version: p.version, status: p.status, title: p.title, slug: p.slug, excerpt: p.excerpt || "", body: p.body || "",
    cover: p.cover || "", coverAlt: p.coverAlt || "", categoryId: p.categoryId ?? null, tags: p.tags || [], author: p.author || "",
    featured: !!p.featured, publishAt: p.publishAt || null, seo: { title: seo.title || "", description: seo.description || "" },
  };
}

// ---- writing area: a word-processor style editor for the post text --------------------------------

const BLOCK_STYLES = [["P", "Paragraph"], ["H2", "Heading"], ["H3", "Sub-heading"], ["H4", "Small heading"], ["BLOCKQUOTE", "Quote"]];
const TOOLS = [
  { cmd: "bold", label: <b>B</b>, title: "Bold (Ctrl+B)" },
  { cmd: "italic", label: <i>I</i>, title: "Italic (Ctrl+I)" },
  { cmd: "underline", label: <u>U</u>, title: "Underline (Ctrl+U)" },
  { cmd: "strikeThrough", label: <s>S</s>, title: "Strike through" },
  { sep: true },
  { cmd: "insertUnorderedList", label: "• List", title: "Bullet list" },
  { cmd: "insertOrderedList", label: "1. List", title: "Numbered list" },
  { sep: true },
  { cmd: "link", label: <Icon name="link" size={16} />, title: "Link (Ctrl+K)" },
  { cmd: "unlink", label: "Unlink", title: "Remove link" },
  { cmd: "image", label: <Icon name="image" size={16} />, title: "Photo" },
  { cmd: "insertHorizontalRule", label: "―", title: "Divider" },
  { sep: true },
  { cmd: "undo", label: <Icon name="undo" size={16} />, title: "Undo (Ctrl+Z)" },
  { cmd: "redo", label: <Icon name="redo" size={16} />, title: "Redo (Ctrl+Y)" },
  { cmd: "removeFormat", label: "Clear", title: "Clear formatting" },
];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function BodyEditor({ value, onChange }) {
  const box = useRef(null);
  const last = useRef(null);
  const range = useRef(null);
  const [block, setBlock] = useState("P");
  const [picking, setPicking] = useState(false);
  const [photo, setPhoto] = useState(null); // { src } waiting for its description and caption

  // New lines become <p>, not <div>, so paragraphs survive cleaning
  useEffect(() => { try { document.execCommand("defaultParagraphSeparator", false, "p"); } catch { /* old browsers */ } }, []);
  useEffect(() => {
    if (box.current && value !== last.current) {
      box.current.innerHTML = cleanHtml(value, { media: true }) || "<p><br></p>";
      last.current = value;
    }
  }, [value]);

  const emit = () => {
    const html = cleanHtml(box.current.innerHTML, { media: true });
    last.current = html;
    onChange(html);
  };
  const remember = () => {
    const sel = window.getSelection();
    if (sel?.rangeCount && box.current.contains(sel.anchorNode)) range.current = sel.getRangeAt(0).cloneRange();
  };
  const restore = () => {
    box.current.focus();
    if (range.current) {
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range.current);
    }
  };
  const track = () => {
    remember();
    const name = String(document.queryCommandValue("formatBlock") || "").toUpperCase().replace(/[<>]/g, "");
    setBlock(BLOCK_STYLES.some(([t]) => t === name) ? name : "P");
  };

  const run = (t) => {
    restore();
    if (t.cmd === "link") {
      const url = window.prompt("Link address, e.g. /donate or https://… (leave empty to remove the link)");
      if (url === null) return;
      if (url.trim()) document.execCommand("createLink", false, url.trim());
      else document.execCommand("unlink");
    } else if (t.cmd === "image") {
      remember();
      setPicking(true);
      return;
    } else {
      document.execCommand(t.cmd, false, undefined);
    }
    emit();
  };
  const setStyle = (tag) => {
    restore();
    document.execCommand("formatBlock", false, `<${tag}>`);
    setBlock(tag);
    emit();
  };
  const insertPhoto = ({ src, alt, caption }) => {
    restore();
    const fig = `<figure><img src="${esc(src)}" alt="${esc(alt)}">${caption ? `<figcaption>${esc(caption)}</figcaption>` : ""}</figure><p><br></p>`;
    document.execCommand("insertHTML", false, fig);
    setPhoto(null);
    emit();
  };

  return (
    <div className="c-rte pe-rte">
      <div className="c-rte__bar pe-rte__bar" role="toolbar" aria-label="Formatting">
        <select className="pe-rte__style" value={block} onMouseDown={remember} onChange={(e) => setStyle(e.target.value)} aria-label="Text style">
          {BLOCK_STYLES.map(([t, l]) => <option key={t} value={t}>{l}</option>)}
        </select>
        {TOOLS.map((t, i) =>
          t.sep ? <span key={i} className="pe-rte__sep" aria-hidden="true" /> : (
            <button key={t.title} type="button" title={t.title} aria-label={t.title} onMouseDown={(e) => e.preventDefault()} onClick={() => run(t)}>
              {t.label}
            </button>
          )
        )}
      </div>
      <div
        ref={box}
        className="c-rte__area prose pe-rte__area"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Post text"
        onInput={emit}
        onBlur={emit}
        onKeyUp={track}
        onMouseUp={track}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            run({ cmd: "link" });
          }
        }}
        onPaste={(e) => {
          // Text from Word, Google Docs or a web page keeps its headings, lists and links, nothing else
          e.preventDefault();
          const html = e.clipboardData.getData("text/html");
          if (html) document.execCommand("insertHTML", false, cleanHtml(html, { media: true }));
          else document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
          emit();
        }}
      />
      {picking && <MediaPicker value="" onClose={() => setPicking(false)} onPick={(src) => { setPicking(false); setPhoto({ src }); }} />}
      {photo && <PhotoDetails src={photo.src} onClose={() => setPhoto(null)} onInsert={insertPhoto} />}
    </div>
  );
}

function PhotoDetails({ src, onClose, onInsert }) {
  const [alt, setAlt] = useState("");
  const [caption, setCaption] = useState("");
  return (
    <Modal title="Add the photo" onClose={onClose} footer={
      <>
        <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
        <button type="submit" form="pe-photo" className="btn btn--primary">Insert photo</button>
      </>
    }>
      <form id="pe-photo" className="c-form" onSubmit={(e) => { e.preventDefault(); onInsert({ src, alt, caption }); }}>
        <img src={asset(src)} alt="" className="pe-photo-prev" />
        <label className="c-field">
          <span className="c-field__label">Describe the photo</span>
          <input className="c-input" value={alt} onChange={(e) => setAlt(e.target.value)} autoFocus placeholder="e.g. Women receiving winter packs in Muzaffarabad" />
          <small className="c-field__help">Read out to people who cannot see it, and used by search engines.</small>
        </label>
        <label className="c-field">
          <span className="c-field__label">Caption (optional)</span>
          <input className="c-input" value={caption} onChange={(e) => setCaption(e.target.value)} />
        </label>
      </form>
    </Modal>
  );
}

function TagsInput({ value, onChange }) {
  const [text, setText] = useState("");
  const add = (raw) => {
    const t = raw.trim().replace(/^#/, "").slice(0, 40);
    if (t && !value.some((x) => x.toLowerCase() === t.toLowerCase()) && value.length < 15) onChange([...value, t]);
    setText("");
  };
  return (
    <div className="pe-tags">
      {value.length > 0 && (
        <ul className="pe-tags__list">
          {value.map((t) => (
            <li key={t}>
              {t}
              <button type="button" aria-label={`Remove tag ${t}`} onClick={() => onChange(value.filter((x) => x !== t))}><Icon name="close" size={12} /></button>
            </li>
          ))}
        </ul>
      )}
      <input
        className="c-input"
        value={text}
        onChange={(e) => (e.target.value.includes(",") ? add(e.target.value.replace(/,/g, "")) : setText(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add(text);
          } else if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={() => text && add(text)}
        placeholder="Type a tag and press Enter"
        aria-label="Add a tag"
      />
      <small className="c-field__help">Up to 15. Readers can tap a tag to find related stories.</small>
    </div>
  );
}

/** The post as the website will show it, drawn by the site itself in a frame. */
function PostPreviewFrame({ form, category, minutes, publishAt }) {
  const frame = useRef(null);
  const [ready, setReady] = useState(false);
  const payload = useMemo(() => ({
    title: form.title, slug: form.slug, excerpt: form.excerpt, body: cleanHtml(form.body, { media: true }), cover: form.cover, coverAlt: form.coverAlt,
    category: category?.slug || "", categoryName: category?.name || "", tags: form.tags, author: form.author,
    date: parseUtc(publishAt) ? parseUtc(publishAt).toISOString().slice(0, 19).replace("T", " ") : null, readMinutes: minutes,
  }), [form, category, minutes, publishAt]);

  useEffect(() => {
    const onMessage = (e) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === "akt:post-ready") setReady(true);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  useEffect(() => {
    if (ready) frame.current?.contentWindow?.postMessage({ type: "akt:post", post: payload }, window.location.origin);
  }, [ready, payload]);

  return (
    <div className="pe-preview">
      <iframe ref={frame} name="akt-preview-post" title="Post preview" src={siteUrl("/__preview/post")} />
    </div>
  );
}

function PostHistory({ postId, onClose, onLoad }) {
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    get("revisions", { kind: "post", ref: String(postId) }).then((r) => setList(r.revisions || [])).catch((e) => setError(e.message));
  }, [postId]);
  const load = async (rev) => {
    try {
      const r = await get("revision", { id: rev.id });
      onLoad(r.revision.data);
    } catch (e) {
      setError(e.message);
    }
  };
  return (
    <Modal title="Earlier versions" onClose={onClose}>
      <Notice kind="error">{error}</Notice>
      {!list ? <Spinner /> : list.length ? (
        <ul className="c-revs">
          {list.map((r) => (
            <li key={r.id}>
              <span>{when(r.createdAt)}{r.by ? ` · ${r.by}` : ""}{r.note ? ` · ${r.note}` : ""}</span>
              <button type="button" className="btn btn--sm btn--outline" onClick={() => load(r)}>Load</button>
            </li>
          ))}
        </ul>
      ) : <p className="c-empty">No earlier versions yet. One is kept every time the post is saved.</p>}
    </Modal>
  );
}

// ------------------------------------------------------------------------------------------------ categories

function CategoryForm({ category, onClose, onSaved }) {
  const [f, setF] = useState({ name: category?.name || "", slug: category?.slug || "", description: category?.description || "" });
  const [touched, setTouched] = useState(!!category);
  const [error, setError] = useState({});
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError({});
    try {
      const r = await post("categories.save", { id: category?.id, ...f });
      onSaved(r.category);
    } catch (err) {
      setError({ [err.field || "form"]: err.message });
      setBusy(false);
    }
  };
  return (
    <Modal title={category ? "Edit category" : "New category"} onClose={onClose} footer={
      <>
        <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
        <button type="submit" form="bl-cat" className="btn btn--primary" disabled={busy || f.name.trim().length < 2}>{busy ? "Saving…" : "Save"}</button>
      </>
    }>
      <form id="bl-cat" className="c-form" onSubmit={submit}>
        <Notice kind="error">{error.form}</Notice>
        <label className="c-field">
          <span className="c-field__label">Name</span>
          <input className="c-input" value={f.name} autoFocus maxLength={80} onChange={(e) => setF({ ...f, name: e.target.value, ...(touched ? {} : { slug: slugify(e.target.value) }) })} />
          {error.name && <small className="c-field__error">{error.name}</small>}
        </label>
        <label className="c-field">
          <span className="c-field__label">Address</span>
          <div className="c-prefix"><span>{BLOG}?category=</span><input className="c-input" value={f.slug} onChange={(e) => { setTouched(true); setF({ ...f, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") }); }} /></div>
          {error.slug && <small className="c-field__error">{error.slug}</small>}
        </label>
        <label className="c-field">
          <span className="c-field__label">Description (optional)</span>
          <textarea className="c-input" rows={2} maxLength={300} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          <small className="c-field__help">Shown above the stories when a reader picks this category.</small>
        </label>
      </form>
    </Modal>
  );
}

export function Categories() {
  const { data, error, reload } = useBlogData();
  const { toast, confirm } = useUi();
  const [editing, setEditing] = useState(null); // category, or {} for a new one
  if (error && !data) return <Notice kind="error">{error}</Notice>;
  if (!data) return <Spinner />;
  return (
    <>
      <PageHead
        title="Categories"
        text="Readers filter Latest Activity by category. Each post has one."
        back={<Link to="/blog" className="c-back"><Icon name="back" size={16} /> Blog</Link>}
      >
        <button type="button" className="btn btn--primary" onClick={() => setEditing({})}><Icon name="plus" size={16} /> New category</button>
      </PageHead>
      <div className="c-table-wrap">
        <table className="c-table">
          <thead><tr><th>Name</th><th>Address</th><th>Description</th><th className="num">Posts</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {data.categories.map((c) => (
              <tr key={c.id}>
                <td><b>{c.name}</b></td>
                <td><code>{c.slug}</code></td>
                <td className="muted">{c.description || "—"}</td>
                <td className="num">{c.count}</td>
                <td className="c-actions">
                  <button type="button" className="btn btn--sm btn--outline" onClick={() => setEditing(c)}>Edit</button>
                  <button type="button" className="c-icon-btn c-danger-text" title="Delete" aria-label={`Delete ${c.name}`} onClick={async () => {
                    const note = c.count ? ` Its ${c.count} post${c.count === 1 ? "" : "s"} stay, without a category.` : "";
                    if (!(await confirm(`Delete the category "${c.name}"?${note}`, { yes: "Delete", danger: true }))) return;
                    try {
                      await post("categories.delete", { id: c.id });
                      await reload();
                      toast("Category deleted");
                    } catch (e) {
                      toast(e.message, "error");
                    }
                  }}><Icon name="trash" size={16} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data.categories.length && <p className="c-empty c-pad">No categories yet.</p>}
      </div>
      {editing && (
        <CategoryForm
          category={editing.id ? editing : null}
          onClose={() => setEditing(null)}
          onSaved={async () => { setEditing(null); await reload(); toast("Category saved"); }}
        />
      )}
    </>
  );
}
