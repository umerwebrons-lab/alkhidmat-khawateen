// The CMS talks only to api/cms/api.php. Every request carries the secret key from the address bar
// (the server answers 404 without it) and, for changes, the CSRF token of the staff session.

const BASE = `${import.meta.env.BASE_URL || "/"}`.replace(/\/?$/, "/");
const ENDPOINT = `${BASE}api/cms/api.php`;

/** The key is the first part of the address after the site's folder: https://site/<key>#/pages */
export function cmsKey() {
  const rest = window.location.pathname.slice(BASE.length - 1).replace(/^\/+/, "");
  const fromPath = rest.split("/")[0];
  if (/^[A-Za-z0-9]{24,64}$/.test(fromPath)) return fromPath;
  return import.meta.env.VITE_CMS_KEY || "";
}

let csrf = "";
let onSignedOut = () => {};
export const setSignedOutHandler = (fn) => (onSignedOut = fn);

export class CmsError extends Error {
  constructor(message, status = 0, field = null, data = {}) {
    super(message);
    this.status = status;
    this.field = field;
    this.data = data;
  }
}

async function request(action, { method = "GET", body, form, raw = false, query = {} } = {}) {
  const qs = new URLSearchParams({ a: action, ...query });
  let res;
  try {
    res = await fetch(`${ENDPOINT}?${qs}`, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "X-CMS-Key": cmsKey(),
        ...(method !== "GET" && csrf ? { "X-CSRF-Token": csrf } : {}),
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: form || (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new CmsError("The server could not be reached. Check your connection and try again.");
  }
  if (raw && res.ok) return res;
  const type = res.headers.get("content-type") || "";
  if (!type.includes("json")) {
    throw new CmsError(res.status === 404 ? "This CMS link is not valid. Use the full sign-in link." : `The server answered with an error (${res.status}).`, res.status);
  }
  const data = await res.json().catch(() => ({}));
  if (data.csrf) csrf = data.csrf;
  if (!res.ok) {
    if (res.status === 401 && action !== "login") onSignedOut();
    throw new CmsError(data.error || "Something went wrong. Please try again.", res.status, data.field || null, data);
  }
  return data;
}

export const get = (action, query) => request(action, { query });
export const post = (action, body = {}) => request(action, { method: "POST", body });

export function upload(file, alt = "") {
  const form = new FormData();
  form.append("file", file);
  if (alt) form.append("alt", alt);
  return request("media.upload", { method: "POST", form });
}

/** Files (receipt PDFs) are fetched with the key header, then saved from memory. */
export async function download(action, query, filename) {
  const res = await request(action, { query, raw: true });
  const blob = await res.blob();
  const name = (res.headers.get("content-disposition") || "").match(/filename="([^"]+)"/)?.[1] || filename;
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Address of a page on the public site (for previews and "view page" links). */
export const siteUrl = (path = "/") => `${BASE.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;

/** Photo addresses inside a site served from a sub-folder need that folder in front. */
export const asset = (u = "") =>
  BASE !== "/" && /^\/(images|uploads)\//.test(u) ? BASE.replace(/\/$/, "") + u : u;