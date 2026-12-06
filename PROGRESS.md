# PROGRESS.md

Handoff file. Another agent (Claude Code or Codex) must be able to resume from this alone. Read `BRIEF.md` first (it includes the user's addendum at the top), then this.

## Current phase

**Phase 0: Recon and plan.** Status: done and tagged `p0-recon`. Awaiting the user's go-ahead at the Phase 0 checkpoint before Phase 1. The tail of the asset download (small images) may still be running or need a re-run; it resumes from disk.

## Done

- `BRIEF.md` saved, with the user's addendum (references to beat, a non-choppy 3D campus, attractive colour).
- References studied (`DESIGN.md` §1): InterGest Canada, GRAYA Institute, The Moral Catch (its WebCodecs + WebGL2 frame engine is the model for our film playback).
- Harvester in `scripts/harvest/` (Node 24, TypeScript run directly with type stripping):
  - `lib/polite.ts`: one global request queue, 3 s between requests by default (the host returns HTTP 429 at 1 req/s), backs off on 429, honours robots.txt, refuses `mremerp.in` and `mrem.schoolsera.com`, disk cache in `.cache/harvest` so runs resume.
  - `rest.ts`: WordPress REST API dump to `content/_wp/` (406 pages, 6 posts, 11 placements, 9 slider images, 2 recruiters, 3 courses, 2,570 media records).
  - `fetch-html.ts`: optional; fetches every page's rendered HTML into the cache.
  - `pages.ts`: Zod-validated page records in `content/pages/<old-path>.json` (426), the nav tree in `content/nav.json`, and indexes in `content/index/` (`pages.json`, `files.json`, `image-refs.json`, `external-links.json`). Uses the REST body when usable, otherwise the rendered page.
  - `assets.ts`: downloads images and videos (originals where WordPress served a resized copy) to `assets/raw/` (git-ignored) and writes `assets/manifest.json`. PDFs and documents are manifest-only by default (about 7.1 GB); `-- --documents` downloads them.
  - `redirects.ts`: draft 301 map in `content/redirects.json` and `docs/REDIRECTS.md` (422 paths, 0 unmapped).
  - `audit.ts`: image measurements, contact sheets in `docs/audit/`, full table in `docs/image-audit-full.md`.
- Shared modules: `lib/content/schema.ts` (Zod: PageRecord, Block, NavItem, AssetRecord), `lib/content/ia.ts` (old path to new route, used by redirects and later by the loader).
- `site.config.ts`: admissions year, notices, links, phones, social links (tested), feature flags.
- Campus app repo found at `../MREM CAMPUSHUB`: read its `docs/DESIGN.md` and `packages/core-tokens` (seal colours sampled there are reused); extracted its launch film (`res/PX.mp4` in the APK, 720×1280, 8 s, 24 fps) to `assets/raw/app/launch-film.mp4`, and the seal JPEG to `assets/raw/app/mrem-seal-provided.jpg`.
- Docs: `DESIGN.md`, `MOTION.md`, `IMAGE_AUDIT.md`, `CONTENT_GAPS.md`, `CONTENT_CHANGES.md`, `docs/REDIRECTS.md`, `docs/image-audit-full.md`, contact sheets in `docs/audit/`.
- Concept board: `docs/concept/first-light-board.html` (self-contained, font embedded): drag the time of day to see the light system, palette, type width axis and the noon flood.
- Findings from the audit that change the plan:
  - The host's CDN (Hostinger `hcdn`) serves every image re-compressed and at most 1,600 px wide; originals are only on the server (gap A7). Local copies are the 1,600 px versions; the manifest records both sizes (`originalWidth` etc.).
  - The live header banner states "UGC Autonomous" and "Accredited by NAAC & NBA" plus five ISO certifications; no page text backs it. Recorded in `site.config.ts` `status` and gaps A5, B19, B20.
  - The five 6,912 × 3,456 files are Canva posters, not 360° panoramas. The only 360° material is 26 Google Street View interiors on the old virtual tour pages.
  - Best footage: the Independence Day drone film (848 × 478 WhatsApp copy) and the app's launch film (flag at sunrise in front of the main block).
  - Extractor fixes: images inside tables (bus routes, lab photos) are no longer dropped; re-runs keep `harvestedAt` for unchanged pages.
  - Asset download complete: 2,925 manifest entries, 1,007 images and 6 videos on disk (only five YouTube thumbnails skipped). 351 of the images are not in the WordPress media library; they are the event galleries and hold 170 of the 177 camera photographs, so the top ten in `IMAGE_AUDIT.md` §4 was re-picked from the full set.

## Next

1. Phase 1 (after go-ahead): scaffold Next.js (App Router, TS strict, Tailwind v4) in this repo without disturbing `scripts/`, `content/`, `lib/content/`; tokens in `tokens.css`; Instrument Sans variable self-hosted; layout shell, header, footer, Lenis/GSAP wiring, the light system, content loaders (Zod), command palette, route transitions, media pipeline (`scripts/media`, using `@ffmpeg-installer/ffmpeg` and `sharp`).

## Decisions made

- Pure black `#000000` base; palette from the seal colours the app sampled (`DESIGN.md` §4.1). One "noon flood" of saffron-gold light (awaiting the user's OK).
- One typeface: Instrument Sans variable (`wght` 400–700, `wdth` 75–100).
- 3D campus: one Blender model, shown as a pre-rendered film scrubbed by a WebCodecs/WebGL2 frame engine on the home page, and as an interactive real-time model on `/campus` (awaiting the user's OK). OpenStreetMap has no campus footprints.
- IA: eight sections (About, Programmes, Admissions, Campus, Placements, Research, Students, Trust); rules in `lib/content/ia.ts`.
- `/wp-content/uploads/*` keeps its exact paths on the new site (rewrite to object storage); no redirects for documents.
- Placements from Dec 2022 (with roll numbers) are not shown; outside the three-year window.
- The site never claims a NAAC grade until IQAC supplies the certificate.

## Open questions (for the user / MREM)

See `CONTENT_GAPS.md` section A (blocking) and `DESIGN.md` §9 (design decisions).

## Skills and tools

Used in Phase 0:
- `frontend-design` (mandatory; process followed in `DESIGN.md` §2–4).
- Firecrawl scrape (reference sites, branding extraction).
- Overpass API (OpenStreetMap footprint check).
- `@fontsource-variable/instrument-sans` (self-hosted font, OFL; used by the concept board and Phase 1).
- `sharp`, `cheerio`, `zod`, `@ffmpeg-installer/ffmpeg` (bundled ffmpeg 4.1 for Windows; `ffmpeg-static` was rejected because npm 12 blocks its install script).

Available and planned for later phases: `hzblj-skills:gsap-scroll-trigger`, `gsap-react`, `gsap-timelines`, `gsap-performance`, `ui-motion`, `ui-typography`, `nextjs-routing`, `tailwind`, `unslop`; `vercel:react-best-practices`, `vercel:deployments-cicd`; `design-skills:accessibility-audit`, `design:accessibility-review`; `marketing:seo-audit`; `website-design:web-review`; `modern-web-guidance`; `watch-video` (to study the aerial video if MREM sends the file); the built-in browser pane for screenshots.

Not available in this environment: Context7 (use the version-matched docs in `node_modules/next/dist/docs/` and package READMEs instead); a Playwright MCP (install `@playwright/test` in Phase 1); Lighthouse and axe (install `lighthouse` and `@axe-core/playwright` in Phase 5); Blender (needed for the campus renders; install in Phase 2 with the user's OK). The Figma MCP needs authorisation and is not needed. Higgsfield and all generative image tools: not used, by rule.

## Commands

```powershell
npm install
npm run harvest:rest        # WordPress REST dump (polite, cached)
npm run harvest:pages       # page records, nav, indexes
npm run harvest:assets      # images + videos to assets/raw (slow: host throttles)
npm run harvest:redirects   # draft redirect map
npm run harvest:audit       # image audit + contact sheets
```

Set `HARVEST_OFFLINE=1` to rebuild from the cache without touching the network. Set `HARVEST_INTERVAL_MS` to change the request gap (default 3000).

## Environment notes

- The repo is inside a OneDrive-synced folder. OneDrive will try to sync `node_modules`, `.next` and `assets/raw`; if it causes file locks or slowness, move the repo outside OneDrive or exclude those folders.
- `assets/raw/` and `.cache/` are git-ignored; they are reproducible with the commands above. `assets/manifest.json` is committed.
