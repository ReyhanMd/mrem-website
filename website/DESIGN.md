# DESIGN.md: First Light

The design plan for the MREM website, written with the frontend-design process: a first plan, a review of that plan against `BRIEF.md` and the user's addendum, the revisions and why, then the final plan. Motion details live in `MOTION.md`. Facts quoted here come from the harvested site (`content/`) and the campus app repo; anything unverified is marked.

---

## 0. Subject, audience, job

- **Subject:** an engineering and management college founded in 2008 on about ten acres off the Hyderabad to Nagpur highway (Medchal Road), affiliated to JNTU Hyderabad. Eight B.Tech branches (840 seats a year), MBA (240), M.Tech Structural Engineering (18). Its seal is a rising sun over an open book inside a gear, ringed by saffron rays and laurel. Its slogan is "We give wings to your dreams". Its front lawn has a real aircraft parked in front of a long red-and-white main block with a cream central tower (seen in MREM's own aerial video, YouTube `6WIsBUKsy-s`).
- **Audience, by traffic:** prospective students and parents on mid-range Android phones, current students who want results and notices fast, management judging it on a laptop in a meeting, and accreditors who need documents.
- **Primary job:** make a first-time visitor want to apply; get a student to "Exam results" in two taps; keep every compliance document one link from the footer.

## 1. What the references taught, and how we beat them

| Reference | What works | What it gets wrong for us | How MREM beats it |
| --- | --- | --- | --- |
| InterGest Canada | One saturated colour field (warm amber `#E4AA67`), huge display type, a 3D landmark rendered as halftone dots, a live side panel with the CTA. Instantly memorable. | The landmark (CN Tower) is generic, not theirs. Halftone reads "pixely", which our brief bans. Tracked caps labels everywhere. | Our object is MREM's own campus, in 3D, lit by a real sun. Our colour field is earned: it is the sunlight at its peak, one moment in the story, not wallpaper. |
| GRAYA Institute | Their own building as a fine architectural line drawing, annotated with real levels (`+12.100`). Calm, credible, premium. | The drawing is static decoration; centred hero copy; system font. | The architect's drawing is the *pre-dawn state* of our 3D campus. As the sun rises the lines fill into a solid, lit model. The drawing becomes the building; that transition is the story. |
| The Moral Catch (oceans.faith) | Scroll scrubs a pre-rendered 3D film. It never stutters because a custom WebCodecs + WebGL2 renderer keeps decoded frames on the GPU ahead of the playhead and blends neighbouring frames, so 24 fps film plays at display rate. | Warm editorial look we should not copy; the technique is the lesson. | We use the same no-wait frame engine for our campus film, rendered from a physically lit model of MREM, on a black stage. As smooth on a mid-range phone as on a laptop. |

The user's addendum asks for a 3D version of the whole campus that "isn't choppy", and colours that management and students will love. Both are answered below (sections 5 and 2).

## 2. First plan (v1)

Written fast, on purpose, to see where instinct goes.

- **Colour v1:** black `#000000`, one accent saffron `#FF9933`, bone text `#F2F1ED`, grey `#8A8A8A` for secondary text.
- **Type v1:** Instrument Sans throughout; tracked uppercase eyebrow above each section ("ADMISSIONS", "PROGRAMMES").
- **Layout v1:** full-bleed campus photo in the hero with a dark gradient overlay; centred headline "Shape your future at MREM"; a stat row underneath (2008 / 10 acres / 12 departments) in big saffron numbers; programmes as a 3×4 grid of glass cards; a 360° panorama viewer as the hero on desktop.
- **Principles v1:** dark and premium, saffron accents, smooth fade-ins.

## 3. Review against the brief, and what changed

| v1 choice | Problem | v2 decision |
| --- | --- | --- |
| Black with one saffron accent | This is the "near-black with a single bright accent" default. It also fails the user's ask for colour that impresses. | A moving **light system** with four sampled hues (gear indigo, ray saffron, sun gold, seal cream) that shift across the scroll, plus one full **noon flood** where the light saturates the frame. Colour comes from light and from the real campus (red façade, teal courts, palms) in the 3D render, never from tinted boxes. |
| `#FF9933` provisional saffron | Not MREM's colour. | Use the values sampled from the seal by the campus app (`packages/core-tokens/src/colours.ts`): saffron `#EE8714`, gold `#FDD202`, indigo `#2E3092`, laurel `#146E36`, cream `#FEEDB7`. One brand, two siblings. |
| Full-bleed photo hero with gradient overlay | The best photos (the event galleries) are good but reach us at most 1,600 px wide; stretching one across a desktop is the fastest way to look cheap. Gradient overlays are template chrome. | The hero is the **3D campus at first light**, rendered, so resolution is never the limit. Real photos appear framed, up to about 800 CSS px on phones and 1,390 px on desktop, where they stay sharp (see `IMAGE_AUDIT.md`). |
| "Shape your future at MREM" | Could be any college. | The wordmark **MREM** sits on the horizon and the college's own slogan resolves under it. No invented tagline. |
| Stat row 2008 / 10 acres / 12 departments | The banned "big number, small label, gradient" row; "12 departments" is wrong (current intake lists 8 B.Tech branches). | One plain sentence in the noon flood, with a single count-in for a verified number (840 B.Tech seats from the intake table). |
| Uppercase eyebrows over every section | A typographic tell; the brief bans it. | Sections are announced by the change in light and by the `h2` itself. |
| 3×4 glass card grid for programmes | Identical rounded cards, glass as default surface: both banned. | A pinned **master–detail explorer**: rows on the left, the active one rim-lit; a detail pane that morphs by clip-path to the programme's own line-art motif. |
| 360° panorama viewer as the hero | The 2:1 files in the library turned out to be posters; the only 360° captures are MREM’s 26 Street View interiors on Google. A sphere in the hero would also cost 3–10 MB before first paint and read as a real-estate tour. | The Street View interiors live on `/campus/virtual-tour`, loaded only on request. |
| A GRAYA-style line drawing as hero art | Decoration copied from a reference. | The drawing is the pre-dawn state of our own model; it has a narrative job (drawing to building). |
| "Smooth fade-ins" | The generic default. | Every section has its own signature (see `MOTION.md`), and nothing fades up on entry. |

## 4. Final plan (v2)

### 4.1 Palette

Surfaces are pure black. Light is the only thing that changes colour. Hex values sampled from the MREM seal by the campus app (1 Dec 2026), plus derived text tones checked for contrast on `#000000`.

| Token | Hex | Role | On black |
| --- | --- | --- | --- |
| `void` | `#000000` | Page base, every surface | |
| `bone` | `#F2EFE8` | Primary text (warm, like the seal's cream ring) | 18.3:1 |
| `bone-dim` | `#A8A49B` | Secondary text | 8.5:1 |
| `bone-faint` | `#7C7870` | Captions, meta (13 px and up only) | 4.8:1 |
| `gear-indigo` | `#2E3092` | Pre-dawn and night *light* (glows, rim light). Never text. | 2.0:1 |
| `night-indigo` | `#0B0D2E` | The darkest ambient light, the edge of night | |
| `indigo-light` | `#AEB6F5` | Links and "you can act" on black (same role as the app's indigo) | 10.8:1 |
| `ray-saffron` | `#EE8714` | Sunrise light; the horizon line; focus rings; the Apply action's light ring | 8.1:1 |
| `sun-gold` | `#FDD202` | The sun itself; the noon flood's core | 14.4:1 |
| `pale-gold` | `#FFD48A` | Warm rim light, highlights, hover edge sweeps | 15.0:1 |
| `laurel` | `#146E36` / text `#6CC48A` | "Achieved, verified": accreditation status, success states (always with a word and an icon) | 9.9:1 (text tone) |

Rules: about 80% black, 15% bone text, at most 5% coloured light at any scroll position, except the noon flood (section 6.3) where the light takes the whole frame for one screen. Black type on the flood: 8.1:1 on saffron, 14.4:1 on gold. The 3D render carries the campus's real colours (red façade, white bands, teal courts, green palms); those are content, not tokens.

Avoided on purpose: purple-to-blue gradients, cream-and-terracotta, black-plus-one-accent, aurora washes.

### 4.2 Type

One family: **Instrument Sans** (OFL), variable, self-hosted and subset (Latin), axes `wght` 400–700 and `wdth` 75–100. The same family as the campus app's UI text; the app's serif (Fraunces) and mono are not used here.

| Role | Size (fluid) | Leading | Weight / width | Notes |
| --- | --- | --- | --- | --- |
| Wordmark | `clamp(3.25rem, 1.6rem + 5.2vw, 7.5rem)` | 0.8 | 600 / `wdth` 75 → 100 on scroll | The type widens as the sun rises. Tracking −0.015em. Set in the title band along the bottom, left-aligned with the name, so the film keeps the middle of the frame (revised December 2026 at the user's request: the centred 22vw wordmark covered the campus). |
| Display (h1) | `clamp(3rem, 8vw, 7.5rem)` | 0.92 | 650 / 88 | Tracking −0.03em |
| h2 | `clamp(2.5rem, 5.5vw, 4.5rem)` | 1.0 | 600 / 92 | Section titles also widen 88 → 100 as light reaches them |
| h3 | `clamp(1.75rem, 3vw, 2.25rem)` | 1.1 | 600 / 100 | |
| Lead | `1.3125rem` (21 px) | 1.5 | 400 / 100 | |
| Body | `1.0625rem` (17 px), 16 px under 400 px wide | 1.6 | 400 / 100 | Line length 60–70ch |
| Small | `0.9375rem` (15 px) | 1.45 | 500 / 100 | UI labels, table cells |
| Caption | `0.8125rem` (13 px) | 1.4 | 500 / 100 | Never below 13 px on black |

The scale follows a 4:3-ish progression (13, 15, 17, 21, 28, 40, 56, 72, 120). Tabular numbers (`font-variant-numeric: tabular-nums`) for intakes, fees and phone numbers. Sentence case everywhere. No uppercase labels, no single-word colour accents, no italics for emphasis in headlines, no middle-dot meta strings, no "→" suffixes. Buttons say what happens: "Apply for 2026-27", "Download brochure", "See exam results".

### 4.3 Layout

- 12-column grid, max content width 1320 px, side margins `clamp(20px, 4vw, 64px)`, 8 px spacing base (8, 12, 16, 24, 32, 48, 64, 96, 144).
- **Left-aligned** text everywhere, the hero wordmark included (it stands on the horizon line at the left of the title band).
- Asymmetric compositions: text in columns 1–6 or 2–7, imagery bleeding off one edge. No centred paragraphs.
- Separation by light, not boxes: an active or important element gets a 1 px rim of `pale-gold` light on the edge facing the sun, with a soft falloff. Radii: 0 on structural edges, 2 px on inputs, full pill only on the Apply action (it echoes the sun).
- Header: compact, 64 px. Seal (real size, never tiled), "MREM", primary nav, then a right-hand utility cluster: **Exam results**, Student login, Staff login, Search (Ctrl/Cmd K), and **Apply for 2026-27**. Results is one tap from anywhere; that is the student's two-tap promise.

#### Wireframe: hero, desktop (pinned, 300vh, four beats)

```
beat 0  pure black. the seal draws itself in light (stroke), 1.2 s, first visit only
        a 1 px saffron line ignites across the viewport: the horizon
┌────────────────────────────────────────────────────────────────────────────┐
│                                                                            │
│                                                                            │
│                                                                            │
│ ──────────────────────────── saffron horizon ───────────────────────────── │
│                                                                            │
└────────────────────────────────────────────────────────────────────────────┘

beat 1  pre-dawn. the campus appears as an architect's line drawing (indigo light)
        the wordmark sits on the horizon at wdth 75; header + Apply slide in
┌────────────────────────────────────────────────────────────────────────────┐
│ (seal) MREM   About Programmes Admissions Campus …   Exam results  [Apply] │
│                                                                            │
│        ╱╲  ┌─┬─┬─┬─┬─┬─┐┌──┐┌─┬─┬─┬─┬─┬─┐         line-drawn main block    │
│  ✈     ││  │ │ │ │ │ │ ││▓▓││ │ │ │ │ │ │         and tower, aircraft on   │
│ ───────┴┴──┴─┴─┴─┴─┴─┴─┴┴──┴┴─┴─┴─┴─┴─┴─┴─────── the lawn, palms          │
│                    M  R  E  M          (narrow, wdth 75)                   │
│ ─────────────────────────────── horizon ────────────────────────────────── │
└────────────────────────────────────────────────────────────────────────────┘

beat 2  sunrise. the sun climbs behind the tower; lines fill into a solid, lit
        model; the wordmark widens to wdth 100; the slogan resolves line by line
┌────────────────────────────────────────────────────────────────────────────┐
│ (seal) MREM   About Programmes Admissions Campus …   Exam results  [Apply] │
│                               ( sun )                                      │
│        ████████████████▓▓▓▓████████████████   lit: red bands, white,       │
│  ✈      palms   steps   palms                   cream tower, glass         │
│              M     R     E     M        (wide, wdth 100)                   │
│ ─────────────────────────────── horizon ────────────────────────────────── │
│  We give wings                                                             │
│  to your dreams                                                            │
│  Malla Reddy Engineering College and Management Sciences, Medchal          │
└────────────────────────────────────────────────────────────────────────────┘

beat 3  the camera lifts over the aircraft and rises: the whole campus from
        above (courts, ground, second block, bus bay); hand-off to the noon flood
```

Mobile hero: a separate portrait render (9:16) of the same scene, the camera starting low behind the aircraft's wing and rising up the tower; wordmark at `clamp` width across the screen; slogan below; Apply pinned to the bottom edge as a full-width bar. Not a crop of the desktop film.

#### Wireframe: the noon flood ("the college in one breath", 6.3)

```
┌────────────────────────────────────────────────────────────────────────────┐
│████████████████ the sun crests: gold-to-saffron light fills ███████████████│
│                                                                            │
│  Since 2008, MREM has taught engineering and management                   │
│  on ten acres off the Hyderabad to Nagpur highway in Medchal,             │
│  affiliated to JNTU Hyderabad.                     (black type, display)  │
│                                                                            │
│  840 B.Tech seats a year across eight branches. MBA 240. M.Tech 18.       │
│  (one count-in on 840, sourced from the intake table)                     │
└────────────────────────────────────────────────────────────────────────────┘
then the light moves on and black returns for the rest of the day
```

#### Wireframe: Programmes explorer (6.5, pinned master–detail)

```
┌────────────────────────────────────────────────────────────────────────────┐
│ Programmes                                                                 │
│                                                                            │
│ B.Tech, four years                    ┌──────────────────────────────────┐ │
│  Computer Science and Engineering 180 │                                  │ │
│▌ CSE (AI and Machine Learning)    180 │   switching network, drawn in    │ │
│  CSE (Data Science)               120 │   light on scroll; clip-path     │ │
│  Electronics and Communication    120 │   morph to the next motif        │ │
│  Information Technology            60 │                                  │ │
│  Electrical and Electronics        60 │   CSE (AI and Machine Learning)  │ │
│  Mechanical                        60 │   180 seats a year               │ │
│  Civil                             60 │   one plain line on what you do  │ │
│ Postgraduate                          │                                  │ │
│  MBA, two years                   240 │   [See the department] [Syllabus]│ │
│  M.Tech Structural Engineering     18 └──────────────────────────────────┘ │
│ Also                                                                       │
│  Humanities and Sciences                                                   │
│  CSE (Cyber Security), CSE (IoT)  status to confirm with MREM              │
└────────────────────────────────────────────────────────────────────────────┘
 ▌ = the active row's rim light. Arrow keys and clicks jump; scroll advances.
 Mobile: the list becomes a horizontal snap strip above the pane; no pin.
```

#### Wireframe: Admissions finale (6.13, night)

```
┌────────────────────────────────────────────────────────────────────────────┐
│ (final beat of the campus film: night; the main block's windows glow,     │
│  the tower lit from inside, the aircraft a silhouette)                    │
│                                                                            │
│  Admissions for 2026-27 are open.                                          │
│                                                                            │
│  ( Apply for 2026-27 )          magnetic on desktop; saffron light ring   │
│                                                                            │
│  Download brochure   Fee structure   Courses offered                       │
│  EAPCET cut ranks 2025-26   B-category notification                        │
│                                                                            │
│  Talk to admissions                                                        │
│  93460 09494   93460 09393   93460 09696            tap to call           │
└────────────────────────────────────────────────────────────────────────────┘
```

### 4.4 Principles

1. **Light is the only actor.** Nothing moves unless light reaches it, a person acts, or the scroll scrubs it.
2. **Real or nothing.** The campus is rendered from its real shape, photos are MREM's own, every number traces to a page or document. Gaps show as marked placeholders, never as plausible fiction.
3. **The aircraft is the punchline.** "We give wings to your dreams" is literal on MREM's lawn. The hero ends with the camera lifting off over it. We never invent a story about the plane; we only show it.
4. **Spend boldness once per section, and none on compliance.** The trust pages are plain, high-contrast and instant.
5. **Tool before film for students.** Results, notices and logins are one tap from the header on every page; the palette (Ctrl/Cmd K) finds any notice or PDF.
6. **Phones first.** Every pinned moment has a lighter portrait version designed for a 390 px screen, not a shrunk desktop.

## 5. The 3D campus

### 5.1 What we know about the real campus

From MREM's aerial video (`6WIsBUKsy-s`, "Aerial View ~ Malla Reddy Engineering College and Management Sciences") and the launch film: a long main block (about five storeys) with red horizontal bands over white, a cream central tower with "MREM" lettering and a glazed blue curtain-wall entrance, yellow-edged entrance steps, palm-lined lawns with flagpoles, a light aircraft on the front lawn, a second cream block (about four storeys) at right angles, painted sports courts (teal) with a red track strip, an open ground, a bus bay. The Independence Day drone film in the media library (an 848 × 478 WhatsApp copy, uploaded March 2026; `IMAGE_AUDIT.md` §6) adds straight-down views of the courts and the overall layout, and shows a concrete-frame building under construction beside the main block; the model shows it as built only once MREM says what it is (gap A1). OpenStreetMap has no building footprints for the campus (checked 6 Dec 2026), so the model's geometry must come from MREM's site plan (preferred) or be measured from the aerial video and public satellite imagery.

### 5.2 Approach (recommended): one model, two ways to show it

1. **Build one faithful, stylised model** of the campus in Blender, scripted in Python so it can be rebuilt when MREM sends a site plan: massing from the plan, façade rhythm (window bays, red bands, tower, glazing) as real geometry, palms and trees as a few instanced species, the aircraft, courts, ground, gate and buses. Materials match the real colours. Not photoreal; an architect's presentation model, which is honest about being a model and never ages like a photo.
2. **Home page: a pre-rendered film, scrubbed by scroll.** Render the First Light camera move in Blender Cycles with a physical sky whose sun elevation animates from below the horizon to dawn to noon (so the light on the model is real, not faked), plus a night pass for the finale with lit windows. Two framings: 16:9 for desktop and tablet, 9:16 for phones. Encoded as H.264 with no B-frames and a short GOP, about 2 to 4 MB per clip, and played through a **frame engine** like The Moral Catch's: WebCodecs decodes frames ahead of the playhead into a ring of WebGL2 textures, and the canvas blends the two nearest frames for any fractional scroll position. Result: perfectly smooth on any device that can play video, with Cycles-quality light that real-time WebGL on a mid-range phone cannot match.
3. **`/campus` page: the same model, interactive.** A real-time three.js (React Three Fiber) scene, loaded only when the visitor presses "Explore the campus in 3D": baked lighting (no real-time shadows), merged geometry, compressed textures (KTX2) and mesh (Meshopt), under about 100k triangles and 6 MB, DPR capped at 1.5, adaptive quality, `frameloop="demand"` when idle. Buildings are selectable and open their facility pages (library, labs, seminar halls, courts, transport).

**Why not real-time 3D on the home page:** the home route's budget is LCP ≤ 2.5 s and about 220 KB of JS on a throttled mid-range phone. A WebGL scene plus a model on first load breaks both, and when a phone throttles it stutters, which is exactly the "choppy" the user wants to avoid. The film costs nothing to render on the phone, and its first frame is an ordinary image, so it doubles as the LCP poster.

**Upgrade path:** a proper drone capture (an orbit at 40 m and 80 m, plus a façade pass) would let us build a photogrammetry mesh or a Gaussian splat for `/campus`, photoreal and real 3D. That is on the shopping list in `IMAGE_AUDIT.md`.

### 5.3 Fallbacks

- No WebCodecs or WebGL2: the frame engine falls back to a WebP image sequence on a 2D canvas (90 frames, about 1.5 MB on mobile).
- Reduced motion: no scrubbing. The hero shows three still, composed frames (pre-dawn drawing, sunrise, aerial) as a static stack with the text beside them.
- No JavaScript: the poster frame as an `<img>`, all text in HTML.

### 5.4 What we need from MREM for the model

Site plan or building drawings (any format; even a dimensioned sketch), number of floors per block, what each block contains (for labels and hotspots), the name and story of the aircraft if they want it told, and the original file of the aerial video. Logged in `CONTENT_GAPS.md`.

## 6. Information architecture

Eight top-level sections, each named for what a visitor is trying to do rather than how the old site was filed.

| Section | Why it is top level | Holds |
| --- | --- | --- |
| About | Parents and management check who runs the college. | Vision and mission (verbatim), leadership messages, governing body, approvals and affiliations, committees, contact |
| Programmes | The second thing every applicant asks. One page per department, the same structure everywhere. | 8 B.Tech branches, MBA, M.Tech, Humanities and Sciences, plus the Cyber Security and IoT pages (status to confirm) |
| Admissions | The conversion path. | Process, fee structure, EAPCET cut ranks, B-category notice and form, brochure, Apply |
| Campus | Facilities were split between "Infrastructure" and "Facilities" on the old site. | Library, seminar halls, hostels (partner-run, per the MoU page), transport routes, WiFi, medical centre, gym, yoga, NCC, NSS, sports, gallery, virtual tour, the 3D campus |
| Placements | A parent's real question. | Placement cell, training, career guidance, EDC, placed students (last three years only, no roll numbers), recruiters |
| Research | R&D, incubation, MoUs and professional bodies belong together and were scattered. | R&D, R&D cell, incubation centre, MoUs, professional bodies |
| Students | Everything a current student needs, fast and calm. | Exams (COE, calendar, notifications, schedules, results, regulations, fees, applications, question papers, internal marks), syllabus, alumni, feedback, grievance, logins |
| Trust | Accreditors and regulators; never animated, always one link from the footer. | NAAC (including the SSR criteria and DVV pages), NBA, NIRF, IQAC, AICTE approvals, UGC 2(f)/12B, mandatory disclosure, audit statements, strategic plan, OBE manual, HR policy, service rules, ombudsperson, online fee terms, privacy |

Every old URL maps to one of these in `lib/content/ia.ts`; the draft 301 map is in `docs/REDIRECTS.md` (422 paths, none unmapped). Documents under `/wp-content/uploads/` keep their exact paths.

## 7. Imagery rules (from the audit)

- Photos never go full-bleed unless they are at least 2,400 px wide and pass the sharpness check (`IMAGE_AUDIT.md` rule 3). None do yet; they appear framed, cropped tight, or duotoned into the light (indigo shadows, gold highlights).
- Each section draws photographs that match its time of day in the light system: noon pictures (Independence Day, Yoga Day) in the bright sections, dusk and night pictures (Ignite '24, Symphonia 2K24) toward the footer.
- Posters and creatives with baked-in text are never used as images. Their information becomes live type.
- Portraits are shown at their real resolution or smaller, with a 1 px rim of light, never a drop shadow.
- Captions name what is shown and when. Student photos only with MREM's confirmation of consent.

## 8. Accessibility floor

WCAG 2.2 AA. All text tokens above pass on black (lowest: `bone-faint` 4.8:1, used only at 13 px and up). Focus is a 2 px `ray-saffron` ring with a 2 px black offset, visible on every surface including the noon flood (where it switches to black). Status always pairs colour with a word and an icon. All motion has a reduced-motion version that is complete and composed, not missing.

## 9. Decisions for the user

1. **3D approach** (section 5.2): pre-rendered film on the home page plus an interactive model on `/campus`, built from MREM's site plan if they can send one, otherwise from the aerial video and satellite view.
2. **The noon flood** (section 4.1): one full-frame moment of saffron-gold light. It bends the brief's "surfaces stay black" rule in answer to the colour request; it can be dialled back to a glow if you prefer.
