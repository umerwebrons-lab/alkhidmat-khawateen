// Content edited in the CMS replaces the wording built into src/data/content.js and programPages.js.
// The site's components import those modules directly, so edits are applied by updating the exported
// arrays and objects in place before the first render.
import * as C from "./content.js";
import { programPages } from "./programPages.js";

const ARRAYS = [
  "socials", "navGroups", "heroSlides", "impactStrip", "reachStats", "featuredCauses", "appeals", "donateCauses",
  "paymentMethods", "bankDetails", "values", "timeline", "events", "gallery", "getInvolved", "faqs", "moments",
];
const OBJECTS = ["site", "footer"];

/** Every section the CMS can edit, with a label and a note on where it shows. */
export const CONTENT_KEYS = [...OBJECTS, ...ARRAYS, "programs", "bankNtn"];

const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

/** A programme's detail page in the shape the CMS edits (stats as {value, label}). */
function pageToEditable(p) {
  if (!p) return null;
  const { slug, stats, ...rest } = clone(p);
  return { ...rest, stats: (stats || []).map(([value, label]) => ({ value, label })) };
}

function snapshot() {
  const out = {};
  for (const k of [...ARRAYS, ...OBJECTS]) out[k] = clone(C[k]);
  out.donateCauses = out.donateCauses.map(({ presets, ...c }) => c);
  out.bankNtn = C.bankNtn;
  out.programs = C.programs.map((p) => ({ ...clone(p), page: pageToEditable(programPages.find((x) => x.slug === p.slug)) }));
  return out;
}

// Taken when this module first loads, before any CMS edits are applied.
const BUILT_IN = snapshot();
const SAMPLE_POSTS = clone(C.posts);
const BUILT_IN_CATEGORIES = clone(C.postCategories);

/** The sample stories the site shows until the first post is published in the CMS. */
export const samplePosts = () => clone(SAMPLE_POSTS);

/**
 * Blog posts published in the CMS (newest first, without their text) and the categories. With none published
 * yet, or without the server (GitHub Pages, the single file), the sample stories stay.
 */
export function applyPosts(list, categories) {
  const live = Array.isArray(list) && list.length ? rebase(list) : SAMPLE_POSTS;
  C.posts.splice(0, C.posts.length, ...clone(live));
  const cats = Array.isArray(categories) && categories.length ? categories : BUILT_IN_CATEGORIES;
  C.postCategories.splice(0, C.postCategories.length, ...clone(cats));
}
const HADITH = clone(programPages[0]?.hadith);

/** The wording built into the site's code (the CMS shows it for sections that were never edited). */
export const builtInContent = () => clone(BUILT_IN);

// Sites served from a sub-folder (e.g. /charity/) need that folder in front of image paths.
const BASE = (import.meta.env?.BASE_URL || "/").replace(/\/$/, "");
export function rebase(v) {
  if (!BASE) return v;
  if (typeof v === "string") return /^\/(images|uploads)\//.test(v) ? BASE + v : v;
  if (Array.isArray(v)) return v.map(rebase);
  if (v && typeof v === "object") {
    const out = {};
    for (const [k, x] of Object.entries(v)) out[k] = rebase(x);
    return out;
  }
  return v;
}

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

function setPrograms(list) {
  const cards = [];
  const pages = [];
  for (const raw of list) {
    if (!raw || !raw.slug) continue;
    const { page, ...card } = raw;
    cards.push(card);
    const pg = page || {};
    const stats = (pg.stats || []).filter((s) => s && (s.value || s.label)).map((s) => [s.value, s.label]);
    pages.push({
      slug: card.slug,
      banner: pg.banner || card.photo,
      title: pg.title || card.title,
      cause: pg.cause || card.causeId || card.slug,
      intro: (Array.isArray(pg.intro) && pg.intro.length ? pg.intro : [card.description || card.summary || ""]).filter(Boolean),
      quote: pg.quote?.text ? pg.quote : undefined,
      stats: stats.length ? stats : undefined,
      servicesTitle: pg.servicesTitle || "What we do",
      services: Array.isArray(pg.services) ? pg.services : [],
      story: pg.story?.text ? pg.story : undefined,
      appeal: pg.appeal?.title ? pg.appeal : undefined,
      gallery: Array.isArray(pg.gallery) ? pg.gallery.filter((g) => g?.src) : [],
      hadith: pg.hadith?.text ? pg.hadith : HADITH,
    });
  }
  C.programs.splice(0, C.programs.length, ...cards);
  programPages.splice(0, programPages.length, ...pages);
}

/** Put the built-in wording back, then lay the CMS edits over it. */
export function applyContent(edited = {}) {
  const c = { ...builtInContent(), ...rebase(edited || {}) };
  for (const k of ARRAYS) if (Array.isArray(c[k])) C[k].splice(0, C[k].length, ...c[k]);
  for (const k of OBJECTS) {
    if (!isObj(c[k])) continue;
    for (const key of Object.keys(C[k])) delete C[k][key];
    Object.assign(C[k], BUILT_IN[k], c[k]);
  }
  C.withPresets(C.donateCauses);
  if (typeof c.bankNtn === "string") C.setBankNtn(c.bankNtn);
  if (Array.isArray(c.programs)) setPrograms(c.programs);
}
