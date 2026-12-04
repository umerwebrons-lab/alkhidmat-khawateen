import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// Fully self-contained build: inlines JS, CSS and every image as data-URIs
// so the site renders from a single HTML document with zero sub-resource
// requests (works inside sandboxed preview iframes with no network).
// SPLIT_ASSETS=1 (GitHub Pages workflow): normal multi-file build so the page
// renders before every image has downloaded. Default stays the single-file build.
const split = process.env.SPLIT_ASSETS === "1";

export default defineConfig({
  base: split ? `${process.env.VITE_BASE_PATH || ""}/` : undefined,
  plugins: split ? [react()] : [react(), viteSingleFile()],
  build: {
    assetsInlineLimit: split ? 4096 : 100_000_000, // single-file: inline ALL assets (incl. images)
    cssCodeSplit: false,
    chunkSizeWarningLimit: 100_000,
  },
  server: {
    host: true,
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    host: true,
    port: 4173,
    allowedHosts: true,
  },
});
