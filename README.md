# Alkhidmat Khawateen — website

Marketing + donations site for **Alkhidmat Khawateen Trust Pakistan** (women-led welfare NGO,
alkhidmatkhawateen.org), designed after alkhidmat.org with brand blue `#0060AE`.

**Stack:** Vite + React (no Next.js), hand-crafted CSS (no Tailwind), self-hosted Satoshi +
Instrument Serif fonts, single-file production build (all images/fonts inlined).

## Quickstart

```bash
npm install
npm run dev          # http://localhost:5173
```

## Production build

```bash
npm run build
node scripts/inline-images.mjs   # inlines all images/fonts → dist/index.html (one file, ~6.4 MB)
node scripts/ssr-check.mjs       # sanity: renders all 12 routes without errors
```

`dist/index.html` is fully self-contained — host it anywhere (Netlify Drop, GitHub Pages, S3, a USB stick).

## Deploy to GitHub Pages (recommended)

1. Push this repo to `github.com/umerwebrons-lab/alkhidmat-khawateen`.
2. Repo **Settings → Pages → Source: GitHub Actions**.
3. `.github/workflows/deploy-pages.yml` builds and publishes automatically on every push to `main`.

## Agent handoff

See [`CLAUDE.md`](./CLAUDE.md) — full architecture, design-system rules, media provenance,
git state, and known gotchas. Claude Code reads it automatically each session.
