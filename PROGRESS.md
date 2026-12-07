# PROGRESS.md

Handoff file. Another agent (Claude Code or Codex) must be able to resume from this alone. Read `BRIEF.md` first (it includes the user's addendum at the top), then this.

## Current phase

**Phase 4: inner page templates.** Phase 0 is tagged `p0-recon`, Phase 1 `p1-foundation`, Phase 2 `p2-hero`, Phase 3 `p3-home`. The user approved Phase 1 and then said: do not stop at checkpoints, and push the UI and UX as far as it will go ("continue make it even better"). Each phase is still committed and tagged on completion.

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

### Phase 2: hero, vision and mission, programmes (tag `p2-hero`)

- The campus model and film (`scripts/film/`):
  - `scene.mjs` builds MREM's main block in three.js from the college's own photographs and the drone film: five storeys, the twelve-bay red and white wings, the cream side block, the tower with the MREM sign, the arched glass entrance, porch and fascia, the planter with the national flag (confirmed by the app's launch film), palms, shrubs and the aircraft on the lawn.
  - It renders offline in headless Chromium on the GPU with accumulated samples (soft sun shadows, a sky light, anti-aliasing), bloom, haze and a sky shader keyed through night, a blue horizon, a saffron sunrise and a golden morning.
  - `render.ts` writes 96 PNG frames per framing (landscape 1600×900, portrait 720×1280) to `.cache/film/`; `encode.ts` makes the WebP sequence, posters and three stills under `public/media/film/hero/` (8.7 MB in all, loaded progressively) with `manifest.json`.
- Frame engine `lib/motion/frames.ts`: loads every 8th frame first, then 4th, 2nd and the rest (Save-Data and slow connections stop at every 4th); decodes only the frames near the playhead at the drawn size into a 72 MB budget; blends the two nearest frames so 96 frames move continuously. Loading starts after the page's `load` event.
- Light: `lib/motion/light.ts` (the times of day as numbers, the hero's dawn keyframes) and `components/motion/LightDriver.tsx` (the section under the middle of the viewport sets the light; it blends into the next across the last quarter).
- Hero (`components/sections/hero/`): pinned 300vh (220vh in portrait). The film runs from the night line drawing to morning; the wordmark widens 75 to 100 on the `wdth` axis; the slogan rises out of two masks; the title hands the frame to the film; a note says the film is a model. Reduced motion: the morning still with everything shown, then the night and sunrise stills. No script: the poster and all text.
- Vision and mission (`components/sections/vision/`): the vision (verbatim) lights word by word with a soft three-word edge and a glow on the edge; MREM's flag film from the campus app runs beside it in a tall frame, scrubbed by `currentTime` (seeks chained, never stacked; it loads a viewport ahead); the three missions (verbatim labels and text) stack as sticky panels, the one beneath stepping back to 0.94 and dimming to 0.4. Phones: the film first and full width, panels stack without scaling. Reduced motion and no script: everything lit, the poster in place of the film, panels listed.
- Programmes explorer (`components/sections/programmes/`): pinned 280vh on screens at least 768 wide and 560 tall. Scroll moves the rim light down the list; the detail pane wipes in along a slanted edge and draws the programme's own line drawing (`Motif.tsx`, computed geometry: a butterfly switching network, a neural network, a fitted scatter, a network ring, an AM carrier, transmission towers, meshing gears, a Warren truss, a decision tree, a loaded frame, an atom and a benzene ring). Rows are buttons: a click, the arrow keys, Home and End, or tabbing onto a row scroll the page to that programme's beat. Phones and short windows: a strip of choices over swipeable panes, no pin. Reduced motion and no script: every pane in a grid with its drawing complete. One plain line per programme, condensed from the department's own page (`lib/content/programme-notes.ts`); intakes from MREM's courses-offered table; M.Tech says plainly that its course details are not published yet and points to admissions.
- `npm run screens` (`scripts/qa/screens.ts`): each pinned section at 0, 10, 25, 50, 75 and 100% of its range at 390×844, 768×1024, 1440×900 and 1920×1080, plus one contact sheet per section and size, in `docs/screens/` (`--reduced` for the reduced-motion pass).
- Self-critique and the accessory removed: the wordmark came back to the design's own scale (22vw, 22rem cap) so it stops hiding the building at 1920; the active programme row lost its light wash (the rim bar and the gold intake already say "active"); drawings may grow to 680 px in large panes; mission panels shortened and their text set on a diagonal from the title.
- Home page JavaScript: 167 KB gzip for modern browsers (budget 220 KB): the three section drivers add 5 KB. The build also lists a 39 KB polyfill chunk that only browsers without module support download. Home HTML is 51 KB gzip (the line drawings are server-rendered SVG).

### Phase 3: the rest of the home page (tag `p3-home`)

Home now runs night, dawn, noon, morning, afternoon, evening and back to night: hero, one breath, vision and mission, programmes, campus, life, placements, research and partners, leadership, the record, the admissions finale. The Phase 1 "Explore MREM" index is gone from home (the footer sitemap covers it).

- 6.3 The college in one breath (`components/sections/breath/`): a saffron and gold flood rises and falls with the section, the text turns black on it, and 840 (the sum of MREM's eight B.Tech intakes) counts in once. The MBA and M.Tech seats, 2008, ten acres and 25 km from Secunderabad follow in one line.
- 6.6 Campus (`components/sections/campus/`, content in `lib/content/campus.ts`): revised to an editorial sequence with no pin and no second film. Buses, the courts and the Arena gym are photographs that open from an inset clip and settle; the library is set as type (33,961 books, 72 national and 12 international journals, 150 seats) under a rule of light; medical care and the hostels close it as two plain columns.
- 6.7 Life at MREM (`components/sections/life/`): eight event photographs ordered from noon to night move sideways in a 300vh sticky stage; each drifts inside its frame; a rule shows progress; a native-dialog lightbox opens the full photo with its caption. Phones swipe; reduced motion gets a grid.
- 6.8 Placements (`components/sections/placements/`, content in `lib/content/record.ts`): MREM has published no placement results for 2023-24 to 2025-26, so the section is the training route MREM does publish (first-year soft skills, online aptitude tests, third-year CRT and the seven-day programme, the final-year C and data structures refresher, interviews) with a line of light that lights each stop, the T&P director's name, and a dashed, marked gap for the missing results. No company names: the only lists are from 2022-23 and earlier.
- 6.9 Research and partners: the incubation centre's aim quoted as written, the Centre of Excellence (IT), the Technology Business Incubator (CSE Data Science) and the R&D cell as a ruled list, nine professional bodies as a wall of initials with full names and dates where MREM gives them (IETE forum 2014, TASK 2017, HMA 2023), and the 13 MoU partners from the collaborations page as plain names. No logos.
- 6.10 Leadership: Chairman, Principal and Secretary from their own pages; the principal's line is his own words in quotation marks, the others are MREM's description, condensed. Portraits drift inside their frames.
- 6.11 On the record: NBA (CSE, IT, ECE, EEE, 2024-25 to 2026-27), AICTE approvals 2018-19 to 2024-25, JNTUH proceedings, NIRF 2023-24 and 2024-25, audit reports 2019-20 to 2022-23, each as a row with a rail of years that fills once; then UGC 2(f), NAAC, mandatory disclosure, IQAC and the four statutory committees. No NAAC grade.
- 6.13 Admissions finale (`components/sections/finale/`): the night drawing from the hero film (captioned as the model, not a photograph) with its windows coming on; "Admissions for 2026-27 are open."; Apply leans toward a fine pointer; fee structure, EAPCET cut ranks 2025-26, programmes, how admission works; the three admissions numbers as tap-to-call; address, Maps and email. On home the footer's own apply band is hidden so it is not said twice.
- 6.12 Campus app: not built; needs the app's screens (CONTENT_GAPS C11).
- Checked at 1440×900 and 390×844 with `npm run screens` (contact sheets in `docs/screens/`). Fixes from that pass: the bodies wall set three by three, a year no longer breaks across lines in the gap title, the record's year labels stay on one line on phones, the Chairman's portrait (only 665 px tall at source) is shown no larger than its pixels allow.
- All 37 links in the new content resolve to real routes. Home page JavaScript: 168.7 KB gzip for modern browsers (budget 220 KB); CSS 18.5 KB; HTML 67.5 KB gzip.

### After Phase 3: First Light realism pass, more motion, Phase 4 begun

The user asked for the film to look "very very very realistic", then "even better, more animation". In order:

- **The film is path traced.** `scripts/film/pt.mjs` drives `three-gpu-pathtracer` (WebGPU) in headless Chromium; `skypass.mjs` renders the sky and clouds on the GPU; `post.mjs` composites distance haze, lens, an AgX grade (matrices as three.js writes them; a transposed pair had given every frame a blue cast), sharpening and grain. White balance follows the illuminant; the sky's share of the lighting is scaled down by day (`kEnv`) so shade reads as shade. Large scenes need `requiredLimits` for storage buffers over 128 MB; `render.ts` stops on the first GPU validation error.
- **The model** (`scene.mjs`, `flora.mjs`, `nature.mjs`, `land.mjs`, `town.mjs`, `traffic.mjs`): palms built leaf by leaf, topiary, areca and ti beds, a Norfolk pine, gold duranta hedges, leafy trees with limbs, a tiled fountain, mown lawns with stripes, weathered paint; a pastel town with bare-brick houses and tarps; generic traffic (cars, SUVs, autos, buses, lorries; no people) on the roads around the campus.
- **Dawn is animated:** streetlights, town windows and campus windows switch off in groups, headlights fade as the sun rises, clouds drift. The camera opens on the whole campus from high above the fields before dawn and comes down to the main entrance in the morning.
- **144 frames** per framing (was 96) at 128 samples; the land render takes about 40 minutes on this machine. `encode.ts` stills are now `night`, `sunrise`, `morning`; hero, stills and finale captions say "3D model … not a photograph".
- **More scroll motion:** 6.9's wall of initials gets a front of light on a diagonal (`ResearchDriver.tsx`), and rules draw under the research units.
- **Phase 4 so far:** the twelve department pages carry their discipline's line figure beside the title, drawn on arrival and finished by the first third of a screen of scrolling (`FigureDriver.tsx`; new figures for Cyber Security and IoT), and list their own pages in the brief's order with the head of the department named where MREM publishes one (four departments publish none). Inner pages are marked showcase or utility; showcase photos open from an inset as they scroll in. Numbered paragraphs become a numbered sequence on a rail (the admissions instructions). Content fixes: doubled `&amp;amp;`, the "> >" link prefixes, emoji before document names, and stray headings from old pages with no body.
- **Layout corrected from the NCC unit's drone film** (Capture Crew, supplied by the user as reference only; not published on the site): the long wing runs the whole depth of the compound; the main gate (two cream pillars, a flat white canopy, the college's name above, sliding gates, a cream wall and a security cabin) stands past its far end with an earth road out to the west; the flat "red track" was a red-roofed shed, and the long shed beside it is the two-wheeler parking, now full of motorcycles, with the road along the front and a small car park by the gate; the bare ground right of the block has its lime-marked track and pitch and the college's yellow buses parked along the east wall; the single-storey building by the block's right end is in. The aircraft was turned round.
- **Honest limit:** the film is a model built from MREM's photographs and an 848 px drone copy. True photorealism needs MREM's original drone files (CONTENT_GAPS A2) for exact geometry and textures.

## Next

1. Phase 4, the rest of the inner page templates (`BRIEF.md` §7): department pages' own sections (labs, faculty) set in the department template, admissions (cut ranks with the year in the title; the fee table has three rows and needs no filter), campus and facilities, placements (the route, the dated recruiter lists by year, the gap), research, trust (documents by year, the same rails), students (ERP links), and the leadership pages. The real-time `/campus` model, if the user approves it.
2. Content pass: typos carried over from the old site (for example "Blood dotation camp", "Capacty building") and stale 2025-26 labels; each change logged in `CONTENT_CHANGES.md`.
3. The sun-arc progress control on home; 6.12 once the app's screens arrive.

## Decisions made

- Pure black `#000000` base; palette from the seal colours the app sampled (`DESIGN.md` §4.1). One "noon flood" of saffron-gold light (awaiting the user's OK).
- One typeface: Instrument Sans variable (`wght` 400–700, `wdth` 75–100).
- 3D campus: one model, shown as a pre-rendered film scrubbed on the home page, and later as an interactive real-time model on `/campus` (awaiting the user's OK). OpenStreetMap has no campus footprints.
- Phase 2 changed how the film is made and played:
  - The model is built and rendered in three.js offline (headless Chromium, GPU, accumulated samples) instead of Blender, which is not installed; the same scene code can drive the real-time `/campus` model later.
  - Playback is a WebP image sequence on a 2D canvas instead of WebCodecs and WebGL2: no decoder or GL code ships, it works in every browser, and frame blending keeps it smooth. `MOTION.md` §5 is revised accordingly.
  - The model has five storeys (counted on MREM's photographs, not four); the flag stands in front of the entrance because MREM's own launch film shows it there; the aircraft's nose points out across the lawn toward the parade ground, its tail to the building (corrected from the NCC unit's drone film, December 2026; it had been modelled the wrong way round).
- The launch film in vision and mission is scrubbed with `currentTime` on an H.264 file encoded with short keyframe intervals (no B-frames), so each seek decodes a few frames.
- IA: eight sections (About, Programmes, Admissions, Campus, Placements, Research, Students, Trust); rules in `lib/content/ia.ts`.
- `/wp-content/uploads/*` keeps its exact paths on the new site (rewrite to object storage); no redirects for documents.
- Placements from Dec 2022 (with roll numbers) are not shown; outside the three-year window.
- Phase 3 revisions to `MOTION.md` §4 (recorded there): 6.6 is a photo sequence without a pin or a second film (the only usable footage is the 848 px drone copy); 6.8 has no card stack because there are no current results; 6.9 is not a bento (a ruled list, a wall of initials and plain names carry it without identical cards); 6.12 waits for the app's screens. Four pins in all.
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

Used in Phase 2: `frontend-design` (hero, vision and mission, explorer), three.js (offline renderer only, dev dependency), Playwright (`npm run screens`), the built-in browser pane.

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
npm run screens             # section screenshots at four sizes (-- --only=hero --vp=1440x900 --reduced)
node scripts/film/render.ts --variant=land   # render film frames (also --variant=port, --frames, --samples, --force)
node scripts/film/encode.ts                  # frames to WebP sequence, posters, stills, manifest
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
