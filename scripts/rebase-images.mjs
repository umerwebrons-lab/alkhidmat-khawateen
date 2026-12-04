// Pages build only (SPLIT_ASSETS=1): images stay as separate files in dist/images.
// content.js refers to them as "/images/...", which breaks when the site is served
// from a project subpath such as /alkhidmat-khawateen/. Prefix those refs with the base.
import fs from "node:fs";
import path from "node:path";

const base = (process.env.VITE_BASE_PATH || "").replace(/\/$/, "");
const dist = path.resolve("dist");
const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== "images") walk(p); }
    else if (/\.(html|js|css)$/.test(e.name)) files.push(p);
  }
})(dist);

let count = 0;
for (const f of files) {
  const src = fs.readFileSync(f, "utf8");
  // only refs that start a string or url(), so already-prefixed paths are left alone
  const out = src.replace(/(["'`(])\.?\/images\//g, (_, q) => { count++; return `${q}${base}/images/`; });
  if (out !== src) fs.writeFileSync(f, out);
}
const missing = [];
for (const f of files) {
  for (const m of fs.readFileSync(f, "utf8").matchAll(new RegExp(`${base}/images/[^"'\`)\\s]+`, "g"))) {
    const rel = m[0].slice(base.length + 1);
    if (!fs.existsSync(path.join(dist, rel))) missing.push(rel);
  }
}
console.log(`Rebased ${count} image refs to "${base}/images/". Missing files: ${missing.length}${missing.length ? " → " + [...new Set(missing)].join(", ") : ""}`);
if (missing.length) process.exitCode = 1;
