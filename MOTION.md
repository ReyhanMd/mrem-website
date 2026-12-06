# MOTION.md

How the site moves. Every animation uses only the tokens below. Every scrubbed or pinned sequence has a phone version and a reduced-motion version that are designed, not stripped.

## 1. Engines and their jobs

| Engine | Used for | Never used for |
| --- | --- | --- |
| GSAP + ScrollTrigger | Pinning, scrubbing, the master light timeline, SVG line draws | UI state, hover |
| Lenis | Gentle smooth scrolling on desktop (`lerp` 0.1, `wheelMultiplier` 0.9) | Touch devices (native scroll), reduced motion (off) |
| Motion (Framer Motion) | Layout and shared-element transitions, the palette, the lightbox, drag (placed-student stack), magnetic button | Anything scroll-scrubbed |
| Frame engine (`components/motion/film`) | The campus film: WebCodecs decode into a WebGL2 texture ring, frame blending | Anything else |
| CSS scroll-driven animations | Trivial effects only (header hairline, progress arc fallback), behind `@supports (animation-timeline: scroll())` | Pinned sequences |

API details are taken from current docs (Context7 or the packages' own docs) at build time, never from memory.

## 2. Tokens

Three easings, four durations. Scrubbed animations map scroll to progress linearly; their feel comes from scroll smoothing, so they do not use an easing token.

| Token | Value | Use |
| --- | --- | --- |
| `ease-rise` | `cubic-bezier(0.22, 1, 0.36, 1)` | Things arriving: menus, the palette, a detail view opening |
| `ease-drift` | `cubic-bezier(0.65, 0, 0.35, 1)` | Things changing place: clip-path morphs, route transitions, the light's hand-offs |
| `ease-set` | `cubic-bezier(0.64, 0, 0.78, 0)` | Things leaving |
| `dur-quick` | 160 ms | Press feedback, hover edge sweep |
| `dur-base` | 280 ms | Menus, tabs, palette open, row changes in the explorer |
| `dur-slow` | 600 ms | Clip-path morphs, shared-element expands, route transitions |
| `dur-signature` | 1200 ms | The opening seal draw and horizon ignite (whole opening under 2 s) |

Springs (Motion, for touched things only): `spring-touch` stiffness 320, damping 26; `spring-magnet` stiffness 180, damping 18 (the Apply button's pull).

Easings match the campus app's `ease.out`, `ease.inOut` and `ease.in`, so the two products move alike.

Stagger is chosen per section and never uniform across the site: slogan lines 140 ms, mission panels arrive on scroll (no stagger), explorer rows none, route stops by scroll position, footer none.

## 3. The light system

One ScrollTrigger on the home `<main>` drives one progress value `p` from 0 to 1. A small interpolator writes CSS custom properties on `:root`; every section reads them. Nothing else writes these properties.

| Property | Meaning |
| --- | --- |
| `--sun-elev` | Sun elevation, −1 (below horizon) to 1 (zenith) |
| `--sun-x`, `--sun-y` | Sun position in viewport percent |
| `--light-color` | Current key light colour |
| `--light-intensity` | 0 to 1 |
| `--ambient-color`, `--ambient-intensity` | The faint wash at the page edges |
| `--rim-color` | Rim light used on edges and active rows |
| `--horizon-y` | The horizon line's position |

| p | Moment | Key light | Ambient | Rim |
| --- | --- | --- | --- | --- |
| 0.00 | Night | none | `night-indigo` 0 | none |
| 0.04 | Horizon ignites | `ray-saffron` line, 1 px glow | `night-indigo` 0.2 | none |
| 0.12 | Pre-dawn | `gear-indigo` | `gear-indigo` 0.35 | `gear-indigo` |
| 0.22 | Sunrise | `ray-saffron` 0.8 | `ray-saffron` 0.15 | `pale-gold` |
| 0.30 | Noon flood | `sun-gold` → `ray-saffron`, full frame | flood | none (black type) |
| 0.40 | Morning | `pale-gold` 0.5 | 0.05 | `pale-gold` |
| 0.60 | Afternoon | `seal-cream` 0.4 | 0.04 | `seal-cream` |
| 0.80 | Evening | `ray-saffron` 0.6, low angle | `ray-saffron` 0.08 | `ray-saffron` |
| 0.92 | Night | `gear-indigo` 0.5; windows in the film glow | `night-indigo` 0.3 | `indigo-light` |
| 1.00 | Footer | `night-indigo` | 0.2 | none |

Inner pages hold a fixed time of day per section (Programmes: morning; Campus: afternoon; Placements: late morning; Students and Trust: plain, no light beyond a faint ambient) and keep it continuous across route transitions.

The scroll-progress indicator is the sun's arc: a thin semicircle at the right edge whose sun dot follows `--sun-elev`. It is also a control (click a point on the arc to jump to that section; keyboard via the section list it labels).

## 4. Section signatures (home)

Each section is a folder in `components/sections/<name>/` with its own `timeline.ts` factory that returns `{ create, kill }`, so any one can be reverted alone. Six pins at most; no pin longer than 300vh; at most three heavy scrubbed elements at once.

| # | Section | Interaction type | Pin | Phone version | Reduced motion |
| --- | --- | --- | --- | --- | --- |
| 6.1 | Opening | Seal stroke-draw, horizon ignite (time-based, once per visit, skippable by any input) | none | Same, shorter (900 ms) | Seal shown, horizon static |
| 6.2 | Hero: First Light | Film scrub (frame engine) + wordmark `wdth` 75 → 100 + masked slogan line reveals | 300vh | Portrait film, 220vh, Apply bar fixed at bottom | Three composed stills stacked with the text |
| 6.3 | The college in one breath | Light flood + one count-in (840) | none | Same | Flood shown at full, number static |
| 6.4 | Vision and mission | Vision: word-by-word light fill scrubbed. Missions: sticky stacking panels (previous scales to 0.94, dims to 0.4). Launch film in a tall panel beside the vision, scrubbed | 200vh (missions) | Film full-width above the text, missions stack without scale | Full text lit, panels listed |
| 6.5 | Programmes explorer | Pinned master–detail; scroll advances; clip-path morph of the pane; arrow keys and clicks jump | 280vh | Snap strip + pane, no pin | List and panes as a static list |
| 6.6 | Campus walk | Second film clip along the front lawn, with facility hotspots; selecting one expands by shared element | 260vh | Native swipe carousel of facility cards | Facility list with stills |
| 6.7 | Life at MREM | Film strip scrubbed sideways; cursor preview on desktop; lightbox with YouTube facade | none (horizontal transform within a 160vh sticky) | Swipe strip | Static grid |
| 6.8 | Placements: the route | SVG route draws with scroll; numbered stops; then a draggable card stack | 200vh | Route vertical, cards swipe | Route drawn, cards listed |
| 6.9 | Research and partners | The one bento; tiles light in order of importance as the light passes | none | Single column | Static |
| 6.10 | Leadership | Portrait and text parallax at different rates; pull quotes verbatim | none | No parallax | Static |
| 6.11 | Trust | None. Plain list, high contrast | none | Same | Same |
| 6.12 | Campus app (flagged) | Pinned phone frame swaps screens by role | 240vh | Phone frame full-width, swipe | Screens listed |
| 6.13 | Admissions finale | Film's night beat (held frame, windows glow); magnetic Apply | none | Apply full width | Same, no magnet |
| 6.14 | Footer | None | none | Same | Same |

Pins: 6.2, 6.4, 6.5, 6.6, 6.8, 6.12 = six (6.12 is off for public launch, leaving five).

## 5. The frame engine

Revised in Phase 2 (see `PROGRESS.md`, Decisions): a WebP image sequence on a 2D canvas, not WebCodecs and WebGL2.

- Input: the offline render (`scripts/film/`), 96 frames per framing, landscape 1600×900 and portrait 720×1280, encoded as WebP at quality 66, plus AVIF and WebP posters and three stills.
- Load: every 8th frame first, then every 4th, 2nd and the rest, four requests at a time, after the page's `load` event. Save-Data and 2G/3G stop at every 4th frame.
- Decode: only the frames near the playhead, at the size they are drawn, into a least-recently-used set of bitmaps capped at 72 MB (6 to 32 frames); the frame furthest from the playhead goes first.
- Draw: the two frames nearest the scroll position are blended by the fractional part, so 96 frames move continuously at any refresh rate. A light follow (`1 - e^(-12 dt)`) on top of Lenis. Until a frame is decoded the nearest decoded one holds, never black.
- Budgets: DPR capped at 1.25 for the film canvas.
- Fallbacks: the poster image, which is also the first paint (a plain `<img>` with `fetchpriority="high"`, so LCP never waits for JavaScript).
- Short clips that come from MREM as video (the launch film) are scrubbed with `currentTime` on an H.264 file with short keyframe intervals and no B-frames; seeks are chained on `seeked`, never stacked.

## 6. Engineering rules

- Animate `transform`, `opacity`, `clip-path`, and sparingly `filter`. Never `width`, `height`, `top`, `left` or margins. The wordmark's width change uses the font's `wdth` axis via `font-variation-settings`, measured to confirm no layout shift outside its own line box.
- `will-change` only while an animation runs.
- One master timeline per section. Register ScrollTriggers inside `useGSAP` with a scope; kill them on route change and on breakpoint change (`gsap.matchMedia`). Call `ScrollTrigger.refresh()` after fonts (`document.fonts.ready`) and the film poster load.
- Never hide content behind animation. All text is server-rendered HTML; animation starts from a visible state if JavaScript fails.
- Keyboard, anchor links, the back button and find-in-page all work while pinned. Focus moving into a pinned section scrolls it to the right beat.
- Lenis off for `prefers-reduced-motion` and on touch devices.

## 7. How motion is checked

- Playwright captures each section at 0, 10, 25, 50, 75, 100% of its scroll range at 390×844, 768×1024, 1440×900 and 1920×1080 (Phase 2 onwards), saved under `docs/screens/`.
- Chrome DevTools performance with 4× CPU throttle and a mid-tier mobile profile: no long frames over 50 ms during scrubs; record results in `QA.md`.
- A reduced-motion pass and a no-JavaScript pass of every template.
