// Blog ("Latest Activity"): the list comes with the site's content (src/lib/siteContent.js); a post's full text is
// fetched when it is opened. Sample stories (no server, or nothing published yet) carry their text with them.
import { posts } from "../data/content.js";
import { apiUrl } from "./api.js";
import { cleanHtml } from "./links.js";

export const BLOG_PATH = "/latest-activity";
export const postUrl = (slug) => `${BLOG_PATH}/${slug}`;

const BASE = (import.meta.env?.BASE_URL || "/").replace(/\/$/, "");

/** Photos inside a post point at /uploads or /images; a site in a sub-folder needs that folder in front. */
export function postHtml(html = "") {
  const clean = cleanHtml(html, { media: true });
  return BASE ? clean.replace(/(<img[^>]+src=")\/(uploads|images)\//g, `$1${BASE}/$2/`) : clean;
}

const cache = new Map();

/** The post with its text, or null when there is no such published post. */
export async function fetchPost(slug) {
  const local = posts.find((p) => p.slug === slug);
  if (local?.sample) return local;
  if (cache.has(slug)) return cache.get(slug);
  try {
    const res = await fetch(`${apiUrl("content/post.php")}?slug=${encodeURIComponent(slug)}`, { headers: { Accept: "application/json" }, credentials: "omit" });
    if (res.status === 404) return null;
    if (!res.ok || !(res.headers.get("content-type") || "").includes("json")) throw new Error(`HTTP ${res.status}`);
    const { post } = await res.json();
    cache.set(slug, post);
    return post;
  } catch (e) {
    // Offline or no server: the summary from the list is better than nothing
    if (local) return { ...local, body: `<p>${local.excerpt}</p>`, partial: true };
    throw e;
  }
}

/** Posts in the same category first, then the newest others. */
export function relatedPosts(post, n = 3) {
  const others = posts.filter((p) => p.slug !== post.slug);
  const same = others.filter((p) => post.category && p.category === post.category);
  return [...same, ...others.filter((p) => !same.includes(p))].slice(0, n);
}
