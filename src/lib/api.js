// Talks to the PHP API in /api (Hostinger). The GitHub Pages copy and the single-file build have no
// server, so every caller must cope with `ApiError.offline` and fall back (e.g. to email).

const base = (import.meta.env.VITE_API_BASE || `${import.meta.env.BASE_URL || "/"}api`).replace(/\/$/, "");

let csrf = "";
export const setCsrf = (t) => {
  if (t) csrf = t;
};

export class ApiError extends Error {
  constructor(message, { status = 0, field = null, offline = false } = {}) {
    super(message);
    this.status = status;
    this.field = field;
    this.offline = offline;
  }
}

const OFFLINE = "Accounts are not available on this copy of the site.";

export const apiUrl = (path) => `${base}/${path}`;

export async function api(path, { method = "GET", body, signal } = {}) {
  if (typeof window !== "undefined" && window.location.protocol === "file:") {
    throw new ApiError(OFFLINE, { offline: true });
  }
  let res;
  try {
    res = await fetch(apiUrl(path), {
      method,
      credentials: "same-origin",
      signal,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(method !== "GET" && csrf ? { "X-CSRF-Token": csrf } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new ApiError("We couldn't reach the server. Please check your connection and try again.", { offline: true });
  }
  const type = res.headers.get("content-type") || "";
  // No PHP here (static host): the SPA fallback answers with HTML, or the host answers 404/405.
  if (!type.includes("application/json")) throw new ApiError(OFFLINE, { status: res.status, offline: true });
  const data = await res.json().catch(() => ({}));
  if (data.csrf) setCsrf(data.csrf);
  if (!res.ok) {
    throw new ApiError(data.error || "Something went wrong. Please try again.", {
      status: res.status,
      field: data.field || null,
      offline: res.status === 503 && !data.field,
    });
  }
  return data;
}

export const post = (path, body = {}) => api(path, { method: "POST", body });
