// Static build for Apache shared hosting (Hostinger hPanel and similar). No Node.js on the server:
// the output is plain HTML/CSS/JS/images plus an .htaccess that sends every unknown URL to
// index.html (so deep links like /donate?cause=zakat work) and sets cache headers.
//
//   npm run build:hostinger              → site served from the domain root (public_html)
//   npm run build:hostinger -- /charity  → site served from a subfolder (public_html/charity)
//
// Result: dist/ (upload its contents) and release/alkhidmat-hostinger.zip (same files, zipped).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const arg = (process.argv[2] || "").trim();
const base = arg && arg !== "/" ? "/" + arg.replace(/^\/+|\/+$/g, "") : "";
const env = { ...process.env, SPLIT_ASSETS: "1", VITE_BASE_PATH: base, CMS_BUILD: "1" };
const run = (script, args = []) => execFileSync(process.execPath, [script, ...args], { stdio: "inherit", env });

console.log(`\n▶ Building for Hostinger (base "${base || "/"}")\n`);
run(path.resolve("node_modules/vite/bin/vite.js"), ["build"]);
run(path.resolve("scripts/rebase-images.mjs"));

const htaccess = `# Alkhidmat Khawateen: static React site (no Node.js needed on the server)
Options -MultiViews -Indexes

<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase ${base || ""}/

  # Always HTTPS: passwords, sessions and donor details must never travel unencrypted
  RewriteCond %{HTTPS} off
  RewriteCond %{HTTP:X-Forwarded-Proto} !https
  RewriteCond %{HTTP_HOST} !^(localhost|127\\.0\\.0\\.1)
  RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

  # Hidden files and folders (.git, .env …) are never served
  RewriteRule (^|/)\\.(?!well-known/) - [F,L]

  # The PHP API (donor accounts, CMS) answers for itself; never fall back to the app there
  RewriteRule ^api/ - [L]

  # Website CMS: https://<site>/admin
  RewriteRule ^admin/?$ api/cms/app.php [L,QSA]

  # Single-page app: real files and folders are served as-is, every other URL loads index.html
  RewriteRule ^index\\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . index.html [L]
</IfModule>

# Compress text files
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css application/javascript text/javascript application/json image/svg+xml
</IfModule>

# Caching: hashed build files never change, so cache them for a year. index.html is always revalidated
# so visitors get a new release as soon as it is uploaded.
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType text/html "access plus 0 seconds"
  ExpiresByType image/jpeg "access plus 30 days"
  ExpiresByType image/png "access plus 30 days"
  ExpiresByType image/webp "access plus 30 days"
  ExpiresByType image/svg+xml "access plus 30 days"
  ExpiresByType font/woff2 "access plus 1 year"
  ExpiresByType text/css "access plus 1 year"
  ExpiresByType application/javascript "access plus 1 year"
</IfModule>
<IfModule mod_headers.c>
  <FilesMatch "\\.html$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
  <If "%{REQUEST_URI} =~ m#/assets/#">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </If>
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  # Only this site may show its pages in a frame (the CMS preview)
  Header always set X-Frame-Options "SAMEORIGIN"
  # Remember for a year that this site is HTTPS only
  Header always set Strict-Transport-Security "max-age=31536000" env=HTTPS
  # No camera, microphone or location; Google's sign-in popup may talk back to the page
  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=(), usb=(), browsing-topics=()"
  Header always set Cross-Origin-Opener-Policy "same-origin-allow-popups"
  Header always set X-Permitted-Cross-Domain-Policies "none"
  # Only for pages and files: the API sends its own, stricter policy
  <FilesMatch "\\.(html|js|css)$">
    Header always set Content-Security-Policy "frame-ancestors 'self'"
  </FilesMatch>
</IfModule>
`;
fs.writeFileSync(path.resolve("dist/.htaccess"), htaccess);
console.log("Wrote dist/.htaccess");

// PHP API for donor accounts. Secrets (api/config.php) and local data are never shipped: config.php is
// created once on the server from config.sample.php, and later uploads leave it in place.
const skip = new Set(["config.php", "config.dev.php", "_data"]);
fs.cpSync(path.resolve("server/api"), path.resolve("dist/api"), {
  recursive: true,
  filter: (src) => !skip.has(path.basename(src)),
});
console.log("Copied server/api -> dist/api (without config.php and local data)");
// Helper and schema folders refuse the web on their own, even if rewrite rules are ever switched off
for (const dir of ["lib", "schema"]) fs.writeFileSync(path.resolve("dist/api", dir, ".htaccess"), "Require all denied\n");

// The CMS page is never served as a file: api/cms/app.php hands it out at /admin
// (api/.htaccess refuses direct requests for .html files in api/).
const cmsHtml = path.resolve("dist/cms.html");
if (!fs.existsSync(cmsHtml)) throw new Error("dist/cms.html is missing: the CMS was not built");
fs.renameSync(cmsHtml, path.resolve("dist/api/cms/app.html"));
console.log("Moved the CMS page to dist/api/cms/app.html");

// Photos uploaded in the CMS live in /uploads. The folder is created empty with rules that stop anything
// in it from running as a script; uploading a new release never touches the photos already there.
fs.mkdirSync(path.resolve("dist/uploads"), { recursive: true });
fs.writeFileSync(
  path.resolve("dist/uploads/.htaccess"),
  `# Uploaded photos only: nothing here may run as a script
Options -Indexes -ExecCGI
RemoveHandler .php .phtml .php3 .php4 .php5 .php7 .php8 .phar .pl .py .cgi .sh
RemoveType .php .phtml .php3 .php4 .php5 .php7 .php8 .phar
<FilesMatch "(?i)\\.(php\\d?|phtml|phar|pl|py|cgi|sh|html?|svg|js)$">
  Require all denied
</FilesMatch>
<IfModule mod_headers.c>
  Header set X-Content-Type-Options "nosniff"
</IfModule>
`
);

// Zip (Windows 10+ and macOS ship bsdtar, which writes zip files with -a)
fs.mkdirSync("release", { recursive: true });
const zip = path.resolve("release/alkhidmat-hostinger.zip");
fs.rmSync(zip, { force: true });
try {
  execFileSync("tar", ["-a", "-c", "-f", zip, "-C", "dist", "."], { stdio: "inherit" });
  console.log(`Zipped → ${path.relative(process.cwd(), zip)} (${(fs.statSync(zip).size / 1048576).toFixed(1)} MB)`);
} catch {
  console.log("Could not create the zip here: upload the contents of dist/ instead (include the hidden .htaccess).");
}
console.log(`\nUpload to: public_html${base}/  (contents of dist/, not the dist folder itself)\n`);
