import fs from "node:fs";
import path from "node:path";

const dist = path.resolve("dist");
const htmlPath = path.join(dist, "index.html");
let html = fs.readFileSync(htmlPath, "utf8");

// Match /images/x, ./images/x (quoted, url(...), or bare)
const re = /\.?\/images\/[^"')\s]+/g;
const refs = [...new Set([...html.matchAll(re)].map((m) => m[0]))];

for (const ref of refs) {
  const rel = ref.replace(/^\.?\//, ""); // strip leading ./ or /
  const file = path.join(dist, rel);
  if (!fs.existsSync(file)) continue;
  const ext = path.extname(file).slice(1).toLowerCase();
  const mime =
    ext === "svg" ? "image/svg+xml" : ext === "webp" ? "image/webp" : `image/${ext}`;
  const b64 = fs.readFileSync(file).toString("base64");
  const uri = `data:${mime};base64,${b64}`;
  html = html.split(ref).join(uri);
}

fs.writeFileSync(htmlPath, html);
const sizeMB = (fs.statSync(htmlPath).size / 1e6).toFixed(1);
const left = (html.match(/\.?\/images\//g) || []).length;
console.log(`Inlined ${refs.length} references. Leftover /images refs: ${left}. index.html = ${sizeMB} MB.`);
