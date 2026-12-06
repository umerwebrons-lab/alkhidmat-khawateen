// Loads the content edited in the CMS (api/content/site.php) before the site first renders.
// A copy is kept in localStorage so repeat visits render at once; the copy is checked against the server
// in the background and the page refreshes itself if it changed. Without PHP (GitHub Pages, the
// single-file build) the request fails quietly and the built-in wording is used.
import { applyContent, applyPosts, rebase } from "../data/live.js";
import { apiUrl } from "./api.js";

// v2: the feed also carries blog posts and categories
const STORE = "akt-site-content-v2";
let pages = {};
let published = {};
let version = "";
const listeners = new Set();

/** A published CMS page by its address ("home" for the front page), or null. */
export const cmsPage = (slug) => pages[slug] || null;
export const contentVersion = () => version;
export const onContentChange = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

function use(data) {
  published = data.content || {};
  applyContent(published);
  applyPosts(data.posts, data.categories);
  pages = rebase(data.pages || {});
  version = data.version || "";
}

function store(data) {
  try {
    localStorage.setItem(STORE, JSON.stringify(data));
  } catch {
    /* private mode or full storage: the next visit simply fetches again */
  }
}

async function fetchContent() {
  try {
    const res = await fetch(apiUrl("content/site.php"), { headers: { Accept: "application/json" }, credentials: "omit" });
    if (!res.ok || !(res.headers.get("content-type") || "").includes("json")) return null;
    const data = await res.json();
    return data && typeof data.version === "string" ? data : null;
  } catch {
    return null;
  }
}

const wait = (ms) => new Promise((r) => setTimeout(() => r(null), ms));

export async function bootContent() {
  if (typeof window === "undefined" || window.location.protocol === "file:") return;
  let cached = null;
  try {
    cached = JSON.parse(localStorage.getItem(STORE) || "null");
  } catch {
    cached = null;
  }
  const fresh = fetchContent();
  const refresh = (data) => {
    if (!data || data.version === version) return;
    use(data);
    store(data);
    listeners.forEach((fn) => fn());
  };

  if (cached?.version) {
    use(cached);
    fresh.then(refresh);
    return;
  }
  // First visit: wait briefly for the server so the page does not change under the reader
  const data = await Promise.race([fresh, wait(1500)]);
  if (data) {
    use(data);
    store(data);
  } else {
    fresh.then(refresh);
  }
}

/** The CMS preview sends unsaved sections; they are laid over the published content inside the preview frame only. */
export function previewContent(sections) {
  const y = window.scrollY;
  applyContent({ ...published, ...(sections || {}) });
  version = `preview-${Date.now()}`;
  listeners.forEach((fn) => fn());
  // the site remounts with the new wording; keep the editor's place on the page
  requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, y)));
}

/** True inside the CMS's preview frame (it names the frame so the site knows). */
export const inPreviewFrame = () =>
  typeof window !== "undefined" && window.parent !== window && String(window.name).startsWith("akt-preview");

/** Messages from the CMS (same site only): unsaved content to show. */
export function listenForPreview() {
  if (!inPreviewFrame()) return;
  window.addEventListener("message", (e) => {
    if (e.origin !== window.location.origin || e.source !== window.parent) return;
    if (e.data?.type === "akt:content") previewContent(e.data.sections);
  });
  window.parent.postMessage({ type: "akt:frame-ready", path: window.location.pathname }, window.location.origin);
}
