# CLAUDE.md — Alkhidmat Khawateen website

Handoff notes so any session (or agent) can continue this project without re-discovering it.
Client demo site for **Alkhidmat Khawateen Trust Pakistan** (women-led NGO, content from
alkhidmatkhawateen.org, design language modeled on alkhidmat.org). Repo:
`https://github.com/umerwebrons-lab/alkhidmat-khawateen` (public).

## Stack & commands
- **Vite + React** (react-router-dom 7, BrowserRouter). NOT Next.js. NO Tailwind — all styling is
  hand-crafted CSS in `src/styles/global.css` (this is a client requirement; don't introduce utility frameworks).
- `npm install` → `npm run dev` (port 5173)
- `npm run build` → `node scripts/inline-images.mjs` → produces **`dist/index.html`**: one fully
  self-contained file (~11 MB) with every image and font inlined as data URIs
  (vite-plugin-singlefile, assetsInlineLimit 1e8). Deployable anywhere as a single file.
- `node scripts/ssr-check.mjs` — renders every route server-side; must print "ALL PAGES RENDERED WITHOUT ERROR".
- After every build ALWAYS run the inliner and verify: leftover `/images` refs = 0, no 404s, ssr-check passes.

## Architecture
- `src/data/content.js` — ALL copy and data: `navGroups` (mega menu), `heroSlides`
  (`image`, `alt`, `to`; the wording is baked into each banner), `programs`, `moments`,
  `featuredCauses`, `appeals`, `postCategories` + `posts` (sample blog stories, see "Blog"), `gallery`, `reachStats`, `impactStrip`, `getInvolved`,
  `socials` (the `short` keys F/I/L/Y/T/W map to the footer's `socialIcons` SVG path map).
- `src/data/programPages.js` — detail content for the 7 programmes at `/programs/:slug`
  (`ProgramDetail.jsx`), paraphrased from alkhidmatkhawateen.org.
- `src/components/`: `Hero` (campaign slider left, donate box right), `ProgramExplorer`
  (home picker), `PhotoGrid` (tiles + lightbox), `CauseGrid` (filterable cards on /donate), `Navbar`
  (hover mega-menu panels + grouped mobile drawer), `Footer`, `Tilt` (3D tilt + glare wrapper),
  `Reveal` (IntersectionObserver fade-up), `CountUp` (replayable counters), `DonateCard`, `SectionHeading`,
  `MailReady` (form hand-off to the visitor's email app), `CopyButton`, `Faq`, `BackToTop`.
- `src/lib/contact.js` builds mailto links. Forms and pledges must never claim that something was charged.
  They are saved through the PHP API when it is there (Hostinger) and fall back to the mailto hand-off when it
  is not (GitHub Pages, the offline single file); see "Donor accounts" below.
- Opened from disk (`file:`), `main.jsx` switches to HashRouter so the single-file build works offline.
- Page titles and hash scrolling (`/about#impact`, `/contact#faqs`) live in `App.jsx`.
- `/zakat` is a client-side calculator; metal prices are entered by the visitor, never hardcoded. The rules live
  in `src/lib/zakat.js` (Hanafi: 7.5 tola gold / 52.5 tola silver nisab, gold-only wealth uses the gold nisab and
  mixed wealth the silver one, karat purity, debts due now subtracted, 2.5% of the whole net amount rounded up,
  lunar-year check). `npm test` (`scripts/test-zakat.mjs`) checks them, including the worked example shown on the page.
- **Donation prices:** each cause in `donateCauses` has `options: [{ amount, label? }]`. Labelled options are the
  client's own package prices from alkhidmatkhawateen.org/causes-to-donate and its programme pages (read 2026-12-05);
  unlabelled ones are suggested amounts. Never label an amount with a package the client doesn't price for that cause.
  `presets` (hero chips) is derived from options. The donate form tracks the chosen option (two packages can share a
  price), puts "Gift: <label>" in the pledge, and accepts `?option=<index>` as well as `?amount=`. Programme pages show
  the labelled options as "Ways to give" cards.
- `src/pages/`: Home, About, Programs ("Our Work"), ProgramDetail, Appeals, Events, Gallery, Blog + BlogPost (Latest Activity), Donate (4-step flow), Volunteer, Contact, NotFound.
- `/donate?cause=<id>&amount=<n>` is the canonical deep link into the donation flow. Monthly giving
  was removed at the client's request (2026-12-05); do not add it back.
- **Write image paths as literal strings** — both production builds find and rewrite them by text.

## Donor accounts (PHP API in `server/api`, added 2026-12-06)
- **Server:** plain PHP 8 + PDO (MySQL on Hostinger, SQLite in dev), no framework, no Composer. One file per endpoint
  (`auth/`, `account/`, `donations/`, `admin/`, `forms/`), helpers in `lib/`, schema in `schema/mysql.sql`.
  `_bootstrap.php` loads `config.php` (secrets, never in git, never in the build) or `config.dev.php` when `AKT_DEV=1`.
  `api/.htaccess` blocks `lib/`, `schema/`, `assets/`, `_data/` and the config files from the web.
- **Sessions:** cookie `akt_sid` (httponly, SameSite=Lax, 30 days), files in `api/_data/sessions` (or `data_dir`).
  Every POST needs the `X-CSRF-Token` header; `auth/me.php` hands out the token.
- **Anti-spam** on register, pledge, contact, volunteer and forgot-password: hidden honeypot field `website`, form
  timing (`elapsedMs`, minimum `min_form_ms`), per-IP rate limits, and Cloudflare Turnstile when keys are configured.
  Login: honeypot + Turnstile + lockout (20 failures per IP or 8 per email in 15 min).
- **Accounts:** email + password (min 8 chars, not digits only) or Google (ID token checked with Google's tokeninfo:
  aud, iss, exp, email_verified). Email verification links last 3 days, reset links 1 hour (stored hashed).
  Guest pledges and office donations join an account only after its email is verified. Linking Google to an
  account whose email was never verified removes that account's password (someone else may have registered it).
- **Donations:** status `pledged` → `received` (staff confirm in the CMS → Donations; a receipt number `AKT-R-YYYY-00001` is
  issued once and kept) or `cancelled`. Pledge references look like `AKT-261206-7KQ3`. PDFs (`donations/pdf.php`):
  "DONATION RECEIPT" once received, "PLEDGE SUMMARY" (clearly not a receipt, with bank details) before; drawn by the
  tiny writer in `lib/pdf.php` (built-in Helvetica, embedded JPEG logo). Staff work only in the CMS (below);
  donor accounts have no admin rights and the public site has no admin pages.
- **Frontend:** `src/lib/api.js` (fetch + CSRF; `ApiError.offline` when there is no PHP), `src/lib/auth.jsx`
  (`AuthProvider`/`useAuth`; works without a provider for ssr-check, and loads third-party scripts only when
  configured), `components/AntiSpam.jsx` (`useAntiSpam`), `GoogleButton.jsx`, `AuthShell.jsx` (layout + fields).
  Pages: `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/account` (stats, history
  with filters/search/year, PDF downloads, profile & password). Header: Log in / Register, or the account menu once
  signed in.
- **Dev:** `npm run dev:api` (PHP on :8787; Vite proxies `/api`; emails go to `server/api/_data/mail.log`; Turnstile
  uses Cloudflare's always-pass test keys). `npm run test:api` = 86 API tests (donor accounts, CMS, card payments, hardening) on a
  throwaway server. Windows PHP from winget has no php.ini or CA certificates: `scripts/php-args.mjs` passes the
  extensions and writes Node's root certificates to a temp file for curl.
- **Preview flag:** `__DEMO__` (vite define, `src/lib/demo.js`) is true in every build except Hostinger (`CMS_BUILD=1`).
  Preview copies show login/register forms (nothing sent), a stand-in Google button, and clearly marked **sample**
  payment results at `/donate/confirm?demo=1`. The real site never shows sample screens.

## Card payments (added 2026-12-11)
- The website takes **debit/credit card only** (client request). Cash/cheque/transfer remain in the CMS for office records.
  The bank accounts list on /donate is still shown.
- **Not connected yet.** With `payments.provider` empty, the form records a pledge and says nothing was charged.
- **Hosted page only:** no card number is ever entered or stored here (keeps PCI scope small). Flow:
  `donations/create.php` → `lib/payments.php` registers the order → bank page → `/donate/confirm?ref=&t=` →
  `donations/payment.php` asks the bank. "Paid" requires matching order number, amount and currency; the receipt is
  issued once. CMS → Donations → **Check with bank** covers donors who close the page before returning.
- **To connect Meezan:** fill `payments` in `api/config.php` (see `config.sample.php`). `gateway_register()` /
  `gateway_status()` follow the register-order / order-status shape used by public integrations, **not verified against
  the bank's own document**: confirm field names, amount unit (`amount_multiplier`) and status codes in the sandbox.
  There is no server-to-server callback or cron; add one if the bank offers it.
- **Local testing:** `AKT_PAY=test npm run dev:api` = pretend gateway (amounts ending 001 decline, 002 stay pending).

## Security (reviewed 2026-12-11)
- Headers: CSP (meta in split builds, from `vite.config.js`; add any new outside script/frame/API there or the browser
  blocks it), HSTS, forced HTTPS, Permissions-Policy, COOP, nosniff, frame-ancestors (Hostinger `.htaccess`). GitHub
  Pages cannot send headers, so the preview only has the meta CSP.
- Password change/reset signs out other devices; cross-site POSTs refused; Google sign-in checks a session nonce and
  only auto-links Gmail/Workspace addresses to existing confirmed accounts; names with links are refused.
- Known and accepted: register says when an email already exists; donor sessions last 30 days; rate limits are
  per-IP/database, so DDoS protection must come from the host or Cloudflare. No site is "unhackable": before go-live
  enable Turnstile, two-step sign-in for admins, database backups, and get an outside penetration test before taking money.

- **Hostinger setup (once):**
  1. hPanel → Databases → MySQL: create a database + user. Tables are created on the first request; importing
     `api/schema/mysql.sql` in phpMyAdmin does the same up front.
  2. Upload `release/alkhidmat-hostinger.zip` to public_html and extract (it contains `api/` but no `config.php`).
  3. File Manager: copy `api/config.sample.php` to `api/config.php` and fill in db, `app_url`, `mail_from` (an address
     created in hPanel → Emails), `mail_to`, `cms_bootstrap` (see CMS below), and optionally
     `google_client_id` and `turnstile` keys.
  4. Google sign-in: Google Cloud console → Credentials → OAuth client ID (Web), Authorised JavaScript origin = the site.
  5. Turnstile: Cloudflare dashboard → Turnstile → add the domain → site key + secret.
  6. Open `https://<site>/admin` and sign in with the bootstrap account; change its password under My account.
  If Turnstile or Google calls fail, the PHP error log shows `[akt-api] ...` lines with the reason.
  **Re-uploading a release:** never delete `api/config.php` or `uploads/` (CMS photos) on the server; the zip
  contains neither, so extracting over the old files is safe.

## Website CMS (added 2026-12-06)
- **Address: `https://<site>/admin`** (changed from a secret-key link at Umer's request, 2026-12-07; the old
  `cms_key` config entry is ignored). The root `.htaccess` rewrites `/admin` to `api/cms/app.php`, which serves
  `api/cms/app.html` (moved there by `build-hostinger.mjs`) with CSP, `X-Frame-Options: DENY`, noindex and
  no-referrer. API calls (`api/cms/api.php?a=<action>`) need the `akt_cms` session cookie and, for POSTs, the
  CSRF token. Because the address is public, turn on Turnstile and two-step sign-in for every admin.
- **Sign-in security:** bcrypt passwords, lockout after 10 failures per IP or 5 per username in 15 min, honeypot,
  Turnstile when configured, optional TOTP two-step sign-in, idle sign-out (`idleSeconds`), audit log of every
  change (Activity), revisions for content and pages. Roles: `admin` (everything) and `editor` (content, pages,
  media, messages). The first admin comes from `cms_bootstrap` (username, name, bcrypt `password_hash`) and is
  created on the first sign-in while the staff table is empty; after that the entry is ignored. A banner and the
  `password` warning stay until a one-time password is changed. Plaintext passwords are never stored anywhere.
- **CLI** (SSH or local): `php api/cms/cli.php list | create <user> <admin|editor> ["Name"] | reset <user>
  [--clear-2fa] | unlock <user>` (create/reset print a one-time password).
- **What it edits:** every section of `src/data/content.js` (mega menu, footer, socials, hero slides, home sections,
  donation causes and prices, bank accounts, programmes and their pages, appeals, events,
  gallery, values, timeline, FAQs; blog posts have their own editor, see "Blog") through forms defined in `src/cms/collections.js`, with a live preview frame.
  Overrides are stored in the `content` table; the site reads them from `api/content/site.php`
  (`src/lib/siteContent.js`) and falls back to the built-in content when the API is absent (Pages, single file).
  "Use built-in" removes an override.
- **Page builder** (`src/cms/Builder.jsx`, Elementor-style): blocks from `src/blocks/schema.js` (sections, columns
  2/3/4, headings, text, images, buttons, cards, site modules…), drag and drop in Layers, Content/Style inspector,
  undo/redo, desktop/tablet/phone preview, drafts, publish, revisions. Core pages can be rebuilt and reset to their
  built-in layout; custom pages get their own slug. Preview uses `/__preview` in an iframe and postMessage
  (`akt:doc`, `akt:select`, `akt:content`).
- **Office:** Donations (confirm/receipts/office gifts/PDFs), Messages, Staff accounts, Activity, My account (password,
  two-step sign-in). Media library uploads to `/uploads/YYYY/MM/` (`uploads/.htaccess` blocks scripts).
- **Builds:** the CMS (`cms.html`, `src/cms/*`) is built only by `npm run build:hostinger` (`CMS_BUILD=1`); the
  single-file and Pages builds never contain it.
- **Dev:** `npm run dev:api` + `npm run dev`, then `http://localhost:5173/admin`
  (`admin` / `dev-admin-pass-1`, from `config.dev.php`; dev only).

## Blog — "Latest Activity" (added 2026-12-06)
- **Public:** `/latest-activity` (listing: lead story, category chips and search kept in the address
  `?category=&q=`, 9 per page) and `/latest-activity/:slug` (story with cover, tags, share links, older/newer,
  related posts). `/news` and `/blog` redirect there. Media mega menu: the column with `auto: "posts"` lists the
  newest posts (`limit`), the feature card with `auto: "latest-post"` shows the newest one; the phone drawer skips
  the posts column. The home "latest-news" block and footer link point to Latest Activity.
- **Data:** tables `posts` and `post_categories` (8 seeded categories). Status `draft | published | trash`;
  "scheduled" = published with `publish_at` in the future (times stored UTC, shown in Asia/Karachi). Live posts
  (summaries, no body) and categories come with `api/content/site.php`; one post from `api/content/post.php?slug=`
  (404 unless live). With no live post (or no PHP) the site shows the 4 built-in sample stories (`applyPosts` in
  `src/data/live.js`); the CMS can import them as real posts.
- **CMS:** Blog → posts list (tabs, category filter, search, duplicate, trash/restore/delete) and the editor
  (`src/cms/Blog.jsx`): rich text with headings, lists, quotes, links, photos with captions (MediaPicker), cleaned
  paste, word count; summary; Write/Preview (`/__preview/post` frame, `akt:post` message); publish box
  (draft / publish / schedule / update, back-dating); category, tags (max 15), featured image + description,
  "featured" flag, author, SEO title/description with a Google preview; revisions (loaded into the editor, never
  restored over the post), Ctrl+S, unsaved-changes guard, 409 on a stale version. Blog → Categories.
- **HTML rules:** `sanitize_html($html, true)` (PHP) and `cleanHtml(html, { media: true })` (JS) keep the same
  tags: photos only from `/…` or `https://`; `<div>` lines become `<p>`; a `<p>`/`<div>` holding blocks is
  unwrapped; empty `<p>` dropped. The editor sets `defaultParagraphSeparator` to `p`.

## Design system (client-approved — do not drift)
- Brand blue **#0060AE** scale in `:root` as `--brand-900 … --brand-50` (global.css). Deep navy
  background `--bg-deep: #011d36`, ink `#0b1a2b`, gold accent `--gold-500: #d6a23c` used sparingly
  (eyebrow ticks, glow orbs). No green anywhere.
- Typography is **self-hosted** in `src/assets/fonts/`: Satoshi variable (display + body, weight 300–900)
  and Instrument Serif (regular + italic). Registered via
  `@font-face` at the top of global.css; inlined at build. Do NOT add Google Fonts <link> tags.
- Signature elements: eyebrow chips with gradient tick, frosted-glass impact stat cards (backdrop blur + drifting glow orbs from `.section--deep::before`),
  3D tilt cards with `translateZ` depth layers on icon/title, mega menu (`.nav__mega`).
- Hero (client request): full width, no overlaid headline text, donate box on the right, banner artwork
  never cropped or covered. Inner pages have a photo banner (`.page-hero__photo`).
- All motion respects `prefers-reduced-motion` (guards near the end of global.css).

## Media provenance (which image goes where)
- `public/images/slider/slide-1..6.jpg` — banners supplied by the client, in the numbered order.
- `public/images/work/<slug>/` — programme photos from alkhidmatkhawateen.org.
- `public/images/posters/*.jpg` — square programme and appeal posters supplied by Umer (2026-12-09), used as card
  thumbnails (`donateCauses[].image`, `appeals[].image`, `programs[].poster`; `programs[].photo` stays the page
  banner). The wording is part of the art, so show them square and uncropped, with no hover zoom.
- `public/images/logo.png` — the client's official logo (Urdu + English lockup). `logo-mark.png` is a square crop.
- `public/images/icons/*.svg` — hand-drawn stroke icons used by program cards (keep these; do not
  revert to `ref-programs/*` which are multicolor org logos — deprecated).
- `public/images/photos/*` — clean photos scraped from alkhidmat.org's home slider (buildings, clinic,
  water) — safe for feature sections.
- `public/images/featured/cause-*.jpg` — trimmed/flattened crops used by "Give in the way that moves you".
- `public/images/impact/*.svg` — blue circular glyph icons (self-contained). Used in "Our Reach".
- `public/images/ref-hero/*` — alkhidmat.org campaign posters with baked-in text (Gaza Winter etc.) —
  only suitable as dimmed hero/backdrop slides.
- `public/images/{hero,programs,appeals,events,news,gallery}/*` — legacy alkhidmatkhawateen.org assets;
  appeals/news/gallery sets are still referenced by content.js.

## Git & deployment state (IMPORTANT)
- Live site: **https://umerwebrons-lab.github.io/alkhidmat-khawateen/** (GitHub Pages, source = GitHub Actions).
  Every push to `main` redeploys via `.github/workflows/deploy-pages.yml`. The repo is public (needed for
  Pages on the free plan). The original local history was squashed into the first pushed commit.
- **Two builds:**
  - Default (`npm run build` + `inline-images.mjs`): the single self-contained `dist/index.html` for
    Netlify Drop / offline sharing. Unchanged.
  - Pages (`SPLIT_ASSETS=1 VITE_BASE_PATH=/alkhidmat-khawateen npm run build` + `rebase-images.mjs`):
    normal multi-file build so the page renders before images finish (the 6.4 MB single file took
    ~80 s to appear on a slow connection). `rebase-images.mjs` prefixes `/images/...` refs with the
    subpath and fails if any referenced file is missing.
- **Hostinger / Apache shared hosting (the client's production target, no Node on the server):**
  `npm run build:hostinger` (root of the domain) or `npm run build:hostinger -- /subfolder`.
  `scripts/build-hostinger.mjs` runs the split build + `rebase-images.mjs`, writes `dist/.htaccess`
  (SPA fallback to index.html, gzip, long cache for `/assets/`, no-cache for HTML; HTTPS redirect left
  commented because hPanel has a Force HTTPS toggle) and zips `dist/` to `release/alkhidmat-hostinger.zip`
  (gitignored). Upload: hPanel → File Manager → public_html → upload the zip → Extract. The `.htaccess`
  must end up next to `index.html`, otherwise deep links 404 on refresh.
- Routing under the subpath: `BrowserRouter basename` reads `VITE_BASE_PATH`; the workflow copies
  `index.html` to `404.html` so deep links (e.g. `/donate?cause=zakat`) load the app.
- Use router `<Link>` for internal links, never a raw `href="/..."` (it would skip the subpath).

## Known gotchas (learned the hard way)
- Full-page screenshots of unscrolled pages show blank bands: Reveal sections animate only after
  scrolling into view (IntersectionObserver). Scroll through the page before capturing. Not a bug.
- CSS font URLs are relative to `src/styles/` → must be `../assets/fonts/...`.
- The hero slider rotates every 6s and pauses on hover, focus, the pause button and reduced motion.
- `index.html` loads no external fonts/CDNs — everything must stay inline-able.

## Approaches that failed — do not retry
- Netlify anonymous API deploy → 401. litterbox.catbox.moe → "Invalid uploader". 0x0.st → timeout.
- Pinggy/SSH tunnels → outbound port 22 blocked. localtunnel → unstable (Bad Gateway for viewers).
- Cloudflare quick tunnels: URL is random and **changes if the tunnel restarts**; a persistent 530/1033
  means the registration is dead and only a restart (new URL) fixes it. If you need a stable URL for a
  client, use GitHub Pages (workflow included) or Netlify Drop instead.

## Resume locally (VS Code)
```bash
git clone https://github.com/umerwebrons-lab/alkhidmat-khawateen.git
cd alkhidmat-khawateen
npm ci
npm run dev            # http://localhost:5173 (served at /, no subpath needed locally)
```
Before pushing: `npm run build && node scripts/inline-images.mjs && node scripts/ssr-check.mjs`
(0 leftover `/images` refs, "ALL PAGES RENDERED WITHOUT ERROR"), then check the changed pages at
1440 and 390 widths. Pushing to `main` deploys to the live site within ~1 minute; watch the
"Deploy to GitHub Pages" run in the Actions tab.

## Work log
- **2026-12-11:** card-only donation flow with confirmation page (successful / confirming / declined), Meezan gateway
  hook, Google button on login/register (live once `google_client_id` is set), security hardening, dependency upgrades.
- **2026-12-09:** client posters on cause, programme and appeal cards; UI QC at 1440/1024/768/390/320 fixed the
  Community Services copy, hero thumbnails clipping around 1024, drawer dash overlap, clipped menu descriptions,
  320px overflow and uneven last rows.
- **2026-12-07:** the CMS moved from the secret-key link to `https://<site>/admin` (Umer's request).
- **2026-12-06 (blog / Latest Activity):** posts and categories in the CMS with a full editor, scheduling,
  revisions and SEO; public listing and story pages; Media menu "Latest News" replaced by "Latest Activity", listing
  the newest posts. QA in a browser (48 checks, 1440 + 390) found and fixed: editor typed `<div>` lines (paragraphs
  lost), the sticky toolbar covered the first lines (`.c-rte` overflow hidden), opening "New post" after editing a
  published one kept the old post's state, a search typed right after a category tap brought the old category back,
  and stray `.tag` account-table rules restyled the card tags.
- **2026-12-06 (website CMS):** secret-link CMS with staff accounts, roles, two-step sign-in, audit log and
  revisions; form editors with live preview for all site content (mega menu, prices, appeals, programmes…);
  Elementor-style page builder for core and new pages; media library; donations/messages office moved from `/admin`
  into the CMS. Checked in a browser: wrong key → 404, sign-in, appeal title and a price edited and shown on the
  public site, heading added in the builder and published to /about. Production credentials were generated and
  given to Umer once in chat (only the bcrypt hash belongs in the server's `api/config.php`).
- **2026-12-06 (donor accounts):** register/login (email or Google), donor dashboard with full history, filters,
  per-cause totals and PDF receipts/pledge summaries, staff admin panel, anti-spam on every public form, Log in /
  Register buttons in the header. Pledges, contact and volunteer forms now save through the API on Hostinger and keep
  the email fallback elsewhere. Checked end to end in a browser at 1440/1100/390 (30 checks: register → pledge →
  admin confirms → donor downloads the receipt), plus the no-PHP fallback on a static server.
- **2026-12-06 (bank accounts):** real accounts on /donate, grouped by city tabs (account title, number, IBAN in
  groups of four, branch, SWIFT, contact, copy buttons), NTN and a "share your receipt" line. IBAN checksum test
  added to `npm test`. Family Support labelled as one-off. Zakat guidance approved by Umer as written.
- **2026-12-06 (pricing + Zakat):** donation amounts aligned with the client's live prices (Winter pack 8,000;
  Aghosh 20,000 / Family Support 5,500; Education 3,000–8,000; Microfinance 12,000 / 75,000; WASH 120,000–2.5M;
  Health 3,000–100,000; Community 10,000–2.5M; Sadaqah goat 20,000); named gift options on /donate and "Ways to give"
  cards on programme pages. Zakat calculator rebuilt: tola/gram, gold by karat, nisab choice, lunar year, field
  hints, how-it-works steps, include/exclude lists, worked example, FAQs, sticky result bar on phones; 15 rule tests.
- **2026-12-05 (hero round 3 + Hostinger build):** hero gets a rotating light border on the slider frame
  (`@property --frame-angle` conic gradient + blurred bloom), a pointer-following spotlight, rising sparks,
  thumbnail slide picker with a progress line (dots on phones), and an "Appeals open" chip on the donate card
  (brand blue with gold pulse). All stopped under reduced motion. Added `npm run build:hostinger` (see Git & deployment).
- **2026-12-05 (visual upgrade):** hero rebuilt — framed slider (banner still uncropped, no overlay text) over
  animated orbs + dot grid, glass arrows, timed progress dots + counter, donate card with accent bar and trust row;
  programme ticker (`components/Ticker.jsx`) under the hero. Mega menu is now a compact floating panel (two-column
  icon links for Our Work) with a page scrim rendered outside `<header>` (its backdrop-filter traps fixed children).
  Nav shrinks on scroll + reading-progress line. Tighter section rhythm. Motion: blur-in reveals, page fade on
  route change, appeal bars fill, button sheen, card gradient rings. `*word*` in a SectionHeading title renders as
  the serif-italic accent. All motion is disabled under prefers-reduced-motion (polish layer at end of global.css).
- **2026-12-05 (UI/UX QA, 14 routes at 1440 + 390):** About "Our Reach" switched to the photo tiles (old icon
  markup was unstyled after the redesign); cropped the torn white edge off `featured/cause-micro.jpg`; CTA headline
  kept off the photo; removed the leftover double divider in the donation and Zakat summary cards; removed the
  white strip above the footer; emoji icons replaced by stroke SVGs (`components/Icon.jsx`); helpline/email are
  now tel:/mailto: links; /donate cause cards are compact rows on phones (page 10.3k → 6.7k px); larger tap
  targets (slider dots, breadcrumbs, text links); "Donate" first on Our Work cards; reworded the "Homes and
  construction" copy. Still needs the client: orphan-care banner is lime green with a typo ("VULERABLE");
  metabolic poster file is cropped at source; Aghosh inauguration (poster dated 24 Dec 2025) still shows
  "Upcoming"; "Mega Plantation Drive" date has no year.
- **2026-12-05:** donate box moved to the right of the hero; all H1 titles capitalized via CSS.
- **2026-12-05 (redesign):** client banner slider; full-width hero with donate box on the left; monthly
  giving removed; 7 programme pages and "Our Work" menu; picture cards for all causes on /donate;
  home programme picker, photo reach tiles, photo wall; photo banners on inner pages.
- **2026-12-05 (audit):** added Zakat Calculator, pledge summary (email / copy / print) replacing the
  fake payment success, mailto hand-off for contact and volunteer forms, gallery lightbox, news search,
  FAQs, back-to-top, per-page titles. Fixed form labels, keyboard access, heading order, reduced motion,
  gallery captions, dated events moving to "Past" automatically, placeholder bank detail warnings.
- **2026-12-05:** fixed donation deep links (programme and appeal buttons now preselect their cause via
  `causeId || slug`), added Health, Education, WASH and Community Services causes (presets copied from
  "Where Most Needed", to be confirmed by the client), default amount follows the cause, form resets on a new donate link.
- **2026-12-04:** pushed to GitHub for the first time and enabled Pages (repo made public). Fixed
  routing under the `/alkhidmat-khawateen/` subpath. Design QA at 1440/390: impact counters (PKR unit,
  1,902.4M, equal heights), program cards aligned, About CTA button contrast, cause-card overlays,
  appeal image crop (4:3), past events show "See photos", 4-up values/benefits grids, gallery
  duplicate removed + captions on touch, focus rings on navy. Copy polish on 8 generic lines (no
  facts changed). Pages switched to the split-asset build (~1 s load instead of ~80 s).

## Open items (need input from Umer / the client)
- **Donor accounts + CMS go-live:** needs the Hostinger setup above (MySQL database, `api/config.php` with
  `cms_bootstrap`, a sending email address). Umer changes the CMS password after launch. Google sign-in and Turnstile stay hidden until their keys are added. Accounts do not work
  on GitHub Pages (no PHP); there the site explains this and falls back to email.
- **Payment gateway:** card flow is built; needs Meezan's merchant credentials, API document and sandbox test.
- **Bank details:** the 9 real accounts (5 Karachi, 1 each in Islamabad, Lahore, Faisalabad, Peshawar; NTN
  4336457-8) were copied from the client's causes-to-donate page and confirmed by Umer on 2026-12-06; he is
  cross-checking them. `npm test` validates every IBAN (mod-97) against its account number; never edit one without it.
- **Prices to confirm:** Disaster Management, Palestine and Zakat have no fixed packages on the client's site
  (suggested amounts used). Family Support (5,500) is a one-off gift (confirmed 2026-12-06).
- **Events:** give dated events an `isoDate` so they move to "Past" automatically. Confirm that
  "Vocational Graduation — Batch 14" (April 20, 2026) took place.
- **Client's live site may be compromised:** its home page held hidden links to gambling domains
  (casinotest2.com, jetx-bd.com) when read on 2026-12-05.
- **Not copied from the live site:** the metabolic-disorder appeal's bank account and WhatsApp number
  (needs client confirmation). Its expenditure and beneficiary figures also differ between pages.
- **Aghosh banner** (slide 5) advertises a per-month price although monthly giving was removed.
- **Poster artwork:** the microfinance poster reads "ISLAMC" (needs corrected art). Zakat and Sadaqah share one
  poster. Bano Qabil art sits on Skill Development Center (confirm, or give Bano Qabil its own cause).
  Where Most Needed and Metabolic Disorders have no poster yet.
- **Imagery:** gallery and some cards use alkhidmat.org (Alkhidmat Foundation) campaign posters, including a
  QR code and unrelated campaigns. Needs the client's own photos or permission.
- **Appeal progress** (19 / 63 / 81 %) needs confirmed figures from the client.
- **Dependencies:** react-router 7.18 and Vite 6 since 2026-12-11; `npm audit` was clean on that date.
- **Blog / Events / Gallery** are samples from alkhidmatkhawateen.org; the client can now replace them in the CMS
  (Blog → "Add the samples as posts" turns the 4 sample stories into editable posts).
- **Urdu version:** needs translations; plan an `ur` locale toggle (RTL).
- **Custom domain:** optional; if added, set it in Settings → Pages. The workflow reads the base path
  from `configure-pages`, so routing adapts automatically.
- Optional: per-page OG/meta images.

## Meezan Bank card payments (added 2026-12-12)
Built from the bank's pack (EPG 1.32 API spec, WooCommerce plugin, `https://acquiring.meezanbank.com/payment/rest`).
- Flow (`server/api/lib/payments.php`): `register.do` (amount in paisa, currency 586, orderNumber `<ref>-<n>`) → donor on the bank's
  hosted page → bank returns to `/donate/confirm/<ref>/<token>` (path, no query: the bank appends `?orderId=`) →
  `getOrderStatusExtended.do`; OrderStatus 2 = paid, 3/4/6 = declined. Paid only counts when order number, amount and currency match.
- Config: `payments` in `api/config.php` (see config.sample.php): provider `meezan`, `base_url`, merchant `username`/`password`.
  Credentials come from the bank and are never committed. Provider stays empty = pledges only, nothing charged.
- Every attempt is a row in `payments` (bank order id, bank status, masked card, approval code, bank message); the CMS donation
  detail lists them, "Check with bank" re-asks. Donors see all gifts at /account; unpaid card gifts have **Complete payment**
  (`donations/pay.php`) and received ones **Give again**.
- Cron (every 10 min): `php api/cms/cli.php reconcile` confirms payments where the donor paid but closed the tab.
- GitHub Pages / the single-file build have no PHP, so they cannot take payments; only the Hostinger build does.
- Tests: `npm run test:meezan` (local mock bank, 13 checks) and `npm run test:api`. Neither replaces a run in the bank's sandbox.
