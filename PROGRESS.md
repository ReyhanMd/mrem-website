# PROGRESS.md

Handoff file. Another agent (Claude Code or Codex) must be able to resume from this alone. Read `BRIEF.md` first (it includes the user's addendum at the top), then this.

## Current phase

**Phase 2: Hero, vision and mission, programmes.** Phase 0 is tagged `p0-recon` and Phase 1 `p1-foundation`. The user approved Phase 1 and then said: do not stop at checkpoints, and push the UI and UX as far as it will go. Each phase is still committed and tagged on completion.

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

### Phase 1: foundation (tag `p1-foundation`)

- Next.js 16.5 (App Router, Turbopack), React 19.3, TypeScript 5.9 strict, Tailwind 4.3. All 407 routes are static (`npm run build`): 400 content pages from one catch-all template, plus home, 404, sitemap, robots, the search index and the icons.
- Tokens in `styles/tokens.css` (colour, type scale, motion, the registered light properties and the seven times of day); chrome styles in `styles/chrome.css` (components layer, so utilities still win).
- Font: Instrument Sans variable (wght 400 to 700, wdth 75 to 100) self-hosted through `next/font/local` from `app/fonts/` (OFL included).
- Media pipeline `npm run media` (`scripts/media/build.ts`): the seal cut out of its paper (favicons, apple icon, 64 to 512 px), 14 curated photos as AVIF and WebP at 480 to 1,600 px with blurred previews, 237 content images re-hosted under hashed names (no roll numbers in file names), the launch film re-encoded (H.264, no audio, all-keyframe-friendly GOP) with a poster. Output in `public/media/` (48 MB) and `public/media/manifest.json`; read by `lib/media.ts`.
- Content loader `lib/content/loader.ts`: route table from the harvested records (merges old pages that map to one route, creates section and folder index pages, withholds the 2022 placement records), breadcrumbs, children, siblings, verbatim vision and mission, programme intake, the search index. Titles are sentence-cased conservatively (`lib/content/titles.ts`); links inside content are re-pointed to new routes (`lib/content/links.ts`).
- Layout shell: fixed header (seal and wordmark that widens on hover, eight-section mega menu with a line of light under each trigger, exam results, log in, search, Apply), a native-dialog phone menu, a phone action bar (Call and Apply) that steps aside for the footer, and a night footer (apply and phones, the whole sitemap, every disclosure document, address and map, logins, social, the wordmark on the horizon).
- Light system: `html[data-time]` per section (`TimeOfDay`), cross-faded on route change through the registered properties; a fixed sky layer draws the sun glow and the ambient wash; rims and rules read `--rim` and `--sun-x`.
- Route transitions: React `<ViewTransition>` around each page; the header, sky and action bar are anchored and do not animate; the new page is revealed top-down.
- Search palette (Ctrl or Cmd + K, or "/"): 548 pages and documents plus quick actions; its code loads only when first opened.
- Content renderer `components/content/Blocks.tsx`: headings (old capitalised labels turned into real headings), prose, tables in a scrollable region, document lists, image galleries from the re-hosted copies (a marked placeholder where a photo is missing), and click-to-load facades for YouTube (no-cookie) and Street View.
- Redirects: the 847-entry map is served by `next.config.ts`; the old `/placements` redirect no longer hides the new placements page, and old placement-record URLs land on `/placements/students-placed`. `npm run qa:redirects` checks that no redirect shadows a live page or lands nowhere (0 and 0).
- Checked in the browser at 1440 × 900 and 375 × 812: header fit, mega menu, log-in list, palette, phone menu (focus returns to the trigger, scroll unlocks), tables and galleries, no sideways overflow.
- Home page JavaScript: 162 KB gzip (budget 220 KB), down from 230 KB after the changes under Decisions.

## Next

1. Phase 2: the hero (First Light) with the campus film, vision and mission, and the programmes explorer, each with designed phone and reduced-motion versions; screenshots at 0, 10, 25, 50, 75, 100% of each section at four viewports into `docs/screens/`; self-critique; tag `p2-hero`.
2. Content pass (Phase 3): typos carried over from the old site (for example "Blood dotation camp", "Capacty building"), stray "> >" prefixes in admissions links, and stale 2025-26 labels; each change logged in `CONTENT_CHANGES.md`.
3. Gallery lightbox; magnetic Apply; the sun-arc progress control on home.

## Decisions made

- Pure black `#000000` base; palette from the seal colours the app sampled (`DESIGN.md` §4.1). One "noon flood" of saffron-gold light (awaiting the user's OK).
- One typeface: Instrument Sans variable (`wght` 400–700, `wdth` 75–100).
- 3D campus: one Blender model, shown as a pre-rendered film scrubbed by a WebCodecs/WebGL2 frame engine on the home page, and as an interactive real-time model on `/campus` (awaiting the user's OK). OpenStreetMap has no campus footprints.
- IA: eight sections (About, Programmes, Admissions, Campus, Placements, Research, Students, Trust); rules in `lib/content/ia.ts`.
- `/wp-content/uploads/*` keeps its exact paths on the new site (rewrite to object storage); no redirects for documents.
- Placements from Dec 2022 (with roll numbers) are not shown; outside the three-year window.
- The site never claims a NAAC grade until IQAC supplies the certificate.
- Phase 1, for the 220 KB budget (`BRIEF.md` §7) and smoother scrolling:
  - GSAP is not shipped to the browser. Pins are CSS `position: sticky` inside tall sections and scrubbed values come from one small rAF engine (`lib/motion/scroll.ts`), so scroll is never trapped and the browser does the pinning. Lenis runs on its own `autoRaf` loop and writes the real scroll position, so anchors, find-in-page and the back button work. GSAP stays installed in case a later section needs it; adding it costs about 45 KB gzip on that page.
  - The phone menu is a native modal `<dialog>` and the log-in list is a disclosure; the Radix dialog and dropdown are gone from the first load. Radix Navigation Menu stays for the desktop mega menu.
  - The command palette (cmdk) loads on first use.
- Home page uses `data-time` from its own sections; inner pages hold their section's time of day (About dawn, Programmes morning, Admissions evening, Campus and Research afternoon, Placements noon, Students and Trust plain).
- `robots.txt` disallows everything unless `VERCEL_ENV=production` and `SITE_LAUNCHED=true`, so previews stay out of search.

## Open questions (for the user / MREM)

See `CONTENT_GAPS.md` section A (blocking) and `DESIGN.md` §9 (design decisions).

## Skills and tools

Used in Phase 1: `frontend-design` (header, menus, inner page template), the Next.js docs shipped in `node_modules/next/dist/docs` (view transitions, `next/font/local`), Lenis's type definitions, the built-in browser pane (checks at desktop and phone sizes).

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
npm run dev                 # http://localhost:3000
npm run build               # static build of all 407 routes
npm run typecheck
npm run media               # media pipeline (-- --only=brand,curated,content,film, -- --force)
npm run qa:redirects        # redirect map vs live routes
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
