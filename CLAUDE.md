# CLAUDE.md — Alkhidmat Khawateen website

Handoff notes so any session (or agent) can continue this project without re-discovering it.
Client demo site for **Alkhidmat Khawateen Trust Pakistan** (women-led NGO, content from
alkhidmatkhawateen.org, design language modeled on alkhidmat.org). Repo:
`https://github.com/umerwebrons-lab/alkhidmat-khawateen` (public).

## Stack & commands
- **Vite + React** (react-router-dom, BrowserRouter). NOT Next.js. NO Tailwind — all styling is
  hand-crafted CSS in `src/styles/global.css` (this is a client requirement; don't introduce utility frameworks).
- `npm install` → `npm run dev` (port 5173)
- `npm run build` → `node scripts/inline-images.mjs` → produces **`dist/index.html`**: one fully
  self-contained file (~6.4 MB) with every image and font inlined as data URIs
  (vite-plugin-singlefile, assetsInlineLimit 1e8). Deployable anywhere as a single file.
- `node scripts/ssr-check.mjs` — renders all 12 routes server-side; must print "ALL PAGES RENDERED WITHOUT ERROR".
- After every build ALWAYS run the inliner and verify: leftover `/images` refs = 0, no 404s, ssr-check passes.

## Architecture
- `src/data/content.js` — ALL copy and data: `navGroups` (mega menu), `heroSlides`
  (note the `title` + `accent` split: the accent line renders italic serif), `programs`,
  `featuredCauses`, `appeals`, `news`, `gallery`, `reachStats`, `impactStrip`, `getInvolved`,
  `socials` (the `short` keys F/I/L/Y/T/W map to the footer's `socialIcons` SVG path map).
- `src/components/`: `Hero` (slide rotation + pointer parallax + DonateCard), `Navbar`
  (hover mega-menu panels + grouped mobile drawer), `Footer`, `Tilt` (3D tilt + glare wrapper),
  `Reveal` (IntersectionObserver fade-up), `CountUp` (replayable counters), `DonateCard`, `SectionHeading`,
  `MailReady` (form hand-off to the visitor's email app), `CopyButton`, `Faq`, `BackToTop`.
- `src/lib/contact.js` builds mailto links. There is no backend: forms and pledges must never claim
  that something was sent or charged.
- Page titles and hash scrolling (`/about#impact`, `/contact#faqs`) live in `App.jsx`.
- `/zakat` is a client-side calculator; metal prices are entered by the visitor, never hardcoded.
- `src/pages/`: Home, About, Programs (supports deep links `/programs#slug` — cards have ids and
  `scroll-margin-top`), Appeals, Events, Gallery, News, Donate (4-step flow), Volunteer, Contact, NotFound.
- `/donate?cause=<slug>&amount=<n>&freq=one|monthly` is the canonical deep link into the donation flow.

## Design system (client-approved — do not drift)
- Brand blue **#0060AE** scale in `:root` as `--brand-900 … --brand-50` (global.css). Deep navy
  background `--bg-deep: #011d36`, ink `#0b1a2b`, gold accent `--gold-500: #d6a23c` used sparingly
  (eyebrow ticks, glow orbs). No green anywhere.
- Typography is **self-hosted** in `src/assets/fonts/`: Satoshi variable (display + body, weight 300–900)
  and Instrument Serif (regular + italic, used for the hero's second line `<em>`). Registered via
  `@font-face` at the top of global.css; inlined at build. Do NOT add Google Fonts <link> tags.
- Signature elements: eyebrow chips with gradient tick, hero bottom `clip-path: ellipse(...)` curve,
  frosted-glass impact stat cards (backdrop blur + drifting glow orbs from `.section--deep::before`),
  3D tilt cards with `translateZ` depth layers on icon/title, mega menu (`.nav__mega`),
  serif italic hero accents.
- All motion respects `prefers-reduced-motion` (guards near the end of global.css).

## Media provenance (which image goes where)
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
- Routing under the subpath: `BrowserRouter basename` reads `VITE_BASE_PATH`; the workflow copies
  `index.html` to `404.html` so deep links (e.g. `/donate?cause=zakat`) load the app.
- Use router `<Link>` for internal links, never a raw `href="/..."` (it would skip the subpath).

## Known gotchas (learned the hard way)
- Full-page screenshots of unscrolled pages show blank bands: Reveal sections animate only after
  scrolling into view (IntersectionObserver). Scroll through the page before capturing. Not a bug.
- Playwright horizontal-overflow checks flag `.hero__slide` — intentional (oversized for parallax/zoom). False positive.
- CSS font URLs are relative to `src/styles/` → must be `../assets/fonts/...`.
- The hero carousel rotates every 6.5s; slides need a long transform transition for the Ken-Burns feel.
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
- **Payment gateway:** Donate flow is UI only (bank / JazzCash / EasyPaisa states). Needs gateway
  credentials before it can take real payments.
- **Bank details are placeholders:** `bankDetails` in content.js has `0000-…` account numbers and
  IBANs. Replace with the real Askari Bank and UBL details.
- **Events:** give dated events an `isoDate` so they move to "Past" automatically. Confirm that
  "Vocational Graduation — Batch 14" (April 20, 2026) took place.
- **Imagery:** hero and gallery use alkhidmat.org (Alkhidmat Foundation) campaign posters, including a
  QR code and unrelated campaigns. Needs the client's own photos or permission.
- **Appeal progress** (19 / 63 / 81 %) needs confirmed figures from the client.
- **Dependencies:** npm audit reports react-router (high) and vite/esbuild (moderate) advisories;
  fixes need major upgrades.
- **News / Events / Gallery** are static samples from alkhidmatkhawateen.org; decide whether the client
  sends updates or a CMS/JSON feed is needed.
- **Urdu version:** needs translations; plan an `ur` locale toggle (RTL).
- **Custom domain:** optional; if added, set it in Settings → Pages. The workflow reads the base path
  from `configure-pages`, so routing adapts automatically.
- Optional: per-page OG/meta images.
