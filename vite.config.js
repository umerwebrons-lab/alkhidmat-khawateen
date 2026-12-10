import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import { resolve } from "node:path";

// Fully self-contained build: inlines JS, CSS and every image as data-URIs
// so the site renders from a single HTML document with zero sub-resource
// requests (works inside sandboxed preview iframes with no network).
// SPLIT_ASSETS=1 (GitHub Pages workflow): normal multi-file build so the page
// renders before every image has downloaded. Default stays the single-file build.
const split = process.env.SPLIT_ASSETS === "1";

// The website CMS (cms.html) is built only for Hostinger (CMS_BUILD=1, set by build-hostinger.mjs): it needs
// the PHP API, so the single-file and GitHub Pages builds leave it out entirely.
const withCms = split && process.env.CMS_BUILD === "1";

// Dev: the CMS opens at http://localhost:5173/admin, like https://<site>/admin on the server
const devCms = {
  name: "akt-dev-cms",
  apply: "serve",
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const [path, query = ""] = (req.url || "").split("?");
      if (path.replace(/\/$/, "") === "/admin") req.url = `/cms.html${query ? `?${query}` : ""}`;
      next();
    });
  },
};

// What the pages may load. Anything not listed is blocked by the browser, so injected script cannot run.
// Google (sign-in) and Cloudflare (Turnstile) are the only outside scripts; YouTube is for video blocks.
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://accounts.google.com/gsi/client https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://accounts.google.com/gsi/",
  "frame-src 'self' https://accounts.google.com/gsi/ https://challenges.cloudflare.com https://www.youtube-nocookie.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

// A <meta> copy of the policy, for hosts that cannot send headers (GitHub Pages). Not in the single-file
// build, whose script is inline by design.
const cspMeta = {
  name: "akt-csp-meta",
  apply: "build",
  transformIndexHtml: () => [{ tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: CSP }, injectTo: "head-prepend" }],
};

const api = `http://127.0.0.1:${process.env.AKT_API_PORT || 8787}`;

export default defineConfig({
  define: { __DEMO__: JSON.stringify(process.env.CMS_BUILD !== "1") },
  base: split ? `${process.env.VITE_BASE_PATH || ""}/` : undefined,
  plugins: split ? [react(), devCms, cspMeta] : [react(), viteSingleFile(), devCms],
  build: {
    assetsInlineLimit: split ? 4096 : 100_000_000, // single-file: inline ALL assets (incl. images)
    cssCodeSplit: withCms, // with the CMS, each page gets only its own styles

    chunkSizeWarningLimit: 100_000,
    rollupOptions: withCms ? { input: { main: resolve("index.html"), cms: resolve("cms.html") } } : undefined,
  },
  server: {
    host: true,
    port: 5173,
    allowedHosts: true,
    // `npm run dev:api` serves the PHP API (and photos uploaded in the CMS) on 8787
    proxy: { "/api": api, "/uploads": api },
  },
  preview: {
    host: true,
    port: 4173,
    allowedHosts: true,
  },
});
