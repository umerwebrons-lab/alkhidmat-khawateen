import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// Fully self-contained build: inlines JS, CSS and every image as data-URIs
// so the site renders from a single HTML document with zero sub-resource
// requests (works inside sandboxed preview iframes with no network).
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  build: {
    assetsInlineLimit: 100_000_000, // inline ALL assets (incl. images)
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
