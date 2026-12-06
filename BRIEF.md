# MREM Website: Master Build Prompt

For Claude Code (primary) or Codex. Create an empty repo called `mrem-website`, save this file in it as `BRIEF.md`, and tell the agent: "Read BRIEF.md completely, then follow it phase by phase. Stop at every checkpoint."

## Addendum from the user (2026-12-06)

- References to beat: https://www.intergestcanada.com/ and https://grayainstitute.com.au/ ("we want to be better than them"), and https://www.oceans.faith/moralcatch for the quality of 3D/immersive motion.
- Add a 3D version of the entire campus, and it must not look choppy: "something better".
- Colours must be very attractive: the management who review it should love the colour, and students should love it too.

## 0. Read this first

You are building the public website of Malla Reddy Engineering College and Management Sciences (MREM), Kistapur Village, Mediciti Road, Medchal, Hyderabad 501401, Telangana. The current site is https://mrem.ac.in/, a WordPress site: static pages, banner sliders, WhatsApp-compressed photos, Google Form links. It works as a notice board. It does not feel like a college that gives its students wings (that is MREM's own slogan: "We give wings to your dreams").

Your job is to rebuild it as a scroll-driven, cinematic, heavily animated website that is also professional enough for a parent, a regulator and a Chairman to trust. Both words in that sentence are requirements. When they pull against each other, resolve it like this: showcase pages (home, department headers, campus, placements) get the full performance, and utility pages (exam section, disclosures, regulations, fee structure) stay calm, fast and readable.

The quality target is an Awwwards-level site, not a template. If a section could appear on any other college's website with the name swapped, it is not finished.

Non-negotiables, which apply to everything below:

1. Every fact, number, name and photo comes from MREM's own sources. Never invent a statistic, ranking, quote, recruiter, package, faculty name or photo. Gaps are logged and shown as clearly marked placeholders in a content-gaps report, never filled with plausible fiction.
2. No stock photography and no AI-generated "campus", "students" or "faculty" imagery presented as MREM. If a section lacks a good real photo, solve it with typography, motion and graphic design instead.
3. Pure black (#000000) is the page background. The user wants a bold, premium, dark site. Do not substitute near-black greys (#0B0B0B, #111) for it.
4. One typeface family for the whole site (see section 5).
5. No interactive particle backgrounds, no floating gradient blobs, no "pixely" or empty-looking visuals.
6. Scroll must never feel trapped. Every pinned section has a bounded length, and keyboard, anchor links, the back button and `prefers-reduced-motion` all work.
7. Work in small, committed, revertable steps (section 13). If something goes wrong, the right fix is usually to revert to the last good commit and redo it, not to patch on top.

## 1. Who this is for and what it must do

Audiences, in order of traffic: prospective students and their parents (mostly on mid-range Android phones over 4G, often arriving from a WhatsApp link or an EAPCET search), current students and staff (they want exam results, notifications, syllabus, login links, fast), the Chairman and management (they judge the site in a meeting, on a laptop, in the first ten seconds), and regulators and accreditors (NAAC, NBA, NIRF, AICTE: they need disclosures that are always findable).

Primary jobs of the site: make a first-time visitor want to apply (Admissions CTA always one tap away), make a current student reach results and notifications in two taps, and make every compliance document reachable without hunting.

Success looks like this: a first-time visitor remembers one specific moment from the scroll; a student finds "Exam Results" in under 5 seconds; a parent on a mid-range phone gets a smooth experience; nothing the college is legally obliged to publish has gone missing.

## 2. Skills and tools you must use

Before writing any code, list every skill, plugin and MCP tool available in your environment and read the ones relevant to this job. Record in `PROGRESS.md` which ones you used and which were unavailable. At minimum:

- frontend-design (mandatory). Follow its process literally: write a compact design plan first (named palette hex values, type roles, layout concept with ASCII wireframes, principles), review that plan against this brief for anything that reads like a generic default, revise it and say what you changed and why, and only then build. Critique your own work with screenshots as you go, and "remove one accessory" before calling a section finished.
- Any skill for Next.js or React best practices, web animation (GSAP, scroll-driven animation), Playwright or webapp testing, accessibility auditing, image or video optimisation, and SEO. Use whichever exist.
- A documentation lookup tool (Context7 or similar) for current API details of Next.js, Tailwind v4, GSAP/ScrollTrigger, Lenis and Motion. Do not write these APIs from memory.
- Playwright (or equivalent) for screenshots, scroll-position captures and console-error checks; Lighthouse and axe for performance and accessibility.
- `ffmpeg` and `sharp` for the media pipeline.

Do not use Higgsfield or any generative image/video tool for campus imagery.

## 3. Source of truth: harvest MREM's content and assets first

Everything on the new site starts as a typed content snapshot harvested from https://mrem.ac.in/. Build a crawler (Node script in `/scripts/harvest`) that:

- Is polite: respects `robots.txt`, one request per second at most, identifies itself in the user agent, and never touches login-gated areas (`mremerp.in`, the staff login on `mrem.schoolsera.com`). Those stay as outbound links.
- Starts from the home page and follows the real navigation. The structure known today is: About College (About, Vision & Mission, Governing Body, Chairman, Secretary, Principal, Director Finance & Accounts, Director Training & Placements); Admissions (Admissions, Fee Structure, Courses Offered, EAPCET cut ranks 2025-26, B-category notification and form); Affiliations; Facilities (Seminar Halls, Library, NCC, NSS, Hostels, Transport, WiFi-enabled campus, Medical Centre); Placement Cell (intro, Student Training, Students Placed, Career Guidance, Entrepreneur Development Cell); Departments (CSE, CSE-AIML, CSE-Data Science, CSE-Cyber Security, CSE-IoT, IT, ECE, EEE, Civil, Mechanical, Humanities & Sciences, MBA, plus M.Tech Structural Engineering); Exam Section (Controller of Examinations, Academic Calendar, Notifications, Exam Schedules, Exam Results, Academic Regulations, Exam Fee, Exam Applications, Previous Question Papers, Consolidated Internal Marks, Syllabus); Professional Bodies; Institutional Committees; IQAC; NBA; NAAC; NIRF; Sports; R&D; Incubation Center; Alumni; MoUs; Gallery; Virtual Tour; Grievance; Feedback; Brochure PDF; and the footer quick links (Mandatory Disclosure, Terms and Conditions of Online Fee, IT Returns and Audit Reports, Governing Body roles PDF, HR Policy, Strategic Plan 2020-25, OBE manual, AICTE approvals, UGC 2(f)/12B, Ombudsperson). Discover pages beyond this list; do not assume it is complete.
- Extracts each page into a Zod-typed JSON or MDX record under `/content`, keeping the source URL on every record. Page copy, headings, tables, lists, contact details, and PDF links are all captured.
- Downloads every image, video and PDF it references into `/assets/raw` with a manifest (`source_url`, local path, width, height, bytes, alt text if any). Never hot-link to mrem.ac.in; the old site will change or disappear.

WordPress stores resized copies (filenames like `photo-768x867.jpg` or `-300x300.jpg`). For each image, try to fetch the original upload by removing the size suffix, and keep the largest available.

### The image audit (do this before designing anything)

The biggest threat to a "super good looking" site is the source photography. From what is visible on the home page today: many photos are WhatsApp forwards and InShot exports, the course slider images are 300×300 admission posters with text baked into them, the events video is a WhatsApp video file, and the placement photos date from 2022. Produce `IMAGE_AUDIT.md` listing every asset with its native resolution and the largest size it may be displayed at without visible softness. Rules that follow from it:

- Never stretch a low-resolution photo into a full-bleed hero. Use small, framed, masked, duotoned or cropped treatments, or do not use it.
- Posters with baked-in text (the "Admissions-Banner" images) are not photographs. Do not use them as imagery. Recreate the information as live typography.
- Identify the 10 best real photographs and the best video. Those carry the hero and the key moments. Everything else supports.
- The campus app already has MREM's launch film: the national flag unfurling in front of the MREM building at sunrise, portrait 720×1280, 2.5 MB. It is the strongest brand asset available and ties the site to the app. It is portrait, so on desktop it must live in a tall panel or phone-shaped frame or be used with deliberate blur-extension, never stretched. If you can see the app repo or its `/assets`, use the clip; otherwise leave a clearly marked slot.
- In `IMAGE_AUDIT.md`, end with a short shopping list for the user: the shots that would transform the site (drone pass of the campus, golden-hour building exterior, labs in use, library, students in a class, annual-day stage, a 20-second landscape campus film). Be specific.

### Content rules

- Fix obvious typos and inconsistencies in harvested copy, and list every change in `CONTENT_CHANGES.md`. Example already spotted: the About text spells "Educational Society" as "Edcuational". The society is Vemula Raghava Reddy Lakshmamma Educational Society.
- Known facts, usable once verified against the live pages: founded 2008; affiliated to JNTU Hyderabad; located on the Hyderabad-Nagpur National Highway (Medchal Road) on about 10 acres; contacts 9346009494, 9346009393, 9346009696; info@mrem.ac.in; map position about 17.6327 N, 78.5036 E. Social handles are listed in the footer; test every social link because several look malformed (for example LinkedIn without a `/company/` path) and fix or flag them.
- Freshness: today the site says "Admissions Open for Year 2026", links 2026-27 B-category notices, and still shows EAPCET cut ranks for 2025-26. Put the admissions year, current notices and cut-off year in a single `site.config.ts` so the college can roll them forward in one place, and flag stale content in the gaps report.
- Superlatives such as "Top Engineering College in Hyderabad" (the current SEO title) only appear if MREM can substantiate them from a document. Otherwise use factual descriptions.
- Student data: the placements pages show student names, roll numbers and photos. On the new public site, never display roll numbers. Show name, company, package and year only, and only for placements dated within the last three academic years or otherwise confirmed current. Mark in the gaps report that student photos need MREM's confirmation of consent.
- Produce `CONTENT_GAPS.md`: everything the design needs that the old site does not provide (current placement statistics, recruiter logos, faculty counts, lab lists, timeline milestones, accreditation validity dates, high-res leadership portraits). Each gap has a placeholder and an owner at MREM who should supply it.

## 4. Information architecture

Keep every destination that exists today reachable, under cleaner structure. Proposed top level, which you may refine but must justify in `DESIGN.md`:

- About (Vision & Mission, Leadership messages, Governing Body, Affiliations and approvals, Campus and location)
- Programmes (B.Tech branches, M.Tech, MBA, with one page per department, Humanities & Sciences included, and a Courses Offered overview)
- Admissions (process, fee structure, EAPCET cut ranks, B-category notification and form, brochure download, the Apply action)
- Campus (library, seminar halls, hostels, transport, WiFi, medical centre, NCC, NSS, sports, virtual tour, gallery)
- Placements (placement cell, training, career guidance, EDC, placed students, recruiters)
- Research and Innovation (R&D, incubation centre, MoUs, professional bodies, institutional committees)
- Exams and Students (COE, academic calendar, notifications, schedules, results, regulations, fees, applications, question papers, syllabus, consolidated internal marks, student and staff login, grievance, feedback, alumni)
- Trust and Compliance (NAAC, NBA, NIRF, IQAC, AICTE approvals, UGC 2(f)/12B, Mandatory Disclosure, audit statements, Strategic Plan, OBE manual, HR policy, Ombudsperson, online fee terms)

Two things are permanent on every page: a compact header with the seal, primary navigation, Student login and Staff login (outbound to `https://mremerp.in/` and the staff portal), and a persistent Apply action. A command palette (Ctrl/Cmd+K) searches every page, notification and PDF title from the harvested index; it is the fastest route for students and is itself a showpiece interaction.

Compliance rule: Trust and Compliance pages are plain, fast, high-contrast and linkable (stable URLs, real HTML text, PDFs hosted by you). They are never hidden behind animation, never gated by scroll, and always one link from the footer.

## 5. Creative direction

### The concept: First Light

The whole home page is one continuous sunrise. It begins in pure black, with a single line of saffron on the horizon; as the visitor scrolls, the sun climbs, and its light is what reveals the college. The campus does not "fade in"; it is lit. By the Admissions finale the light has travelled across the page and settled into evening, with the campus building lit from inside. This gives the scroll a reason to exist, ties directly to MREM's slogan ("wings", ascent, a new day), the sunrise flag film already in the app, and the "Dawn" theme in the app's design system.

Implementation principle: surfaces stay pure black; light is the only thing that changes. A single scroll-linked system (one CSS custom property set, driven by the master ScrollTrigger) shifts the hue, position and intensity of the ambient glow, rim-lighting on elements, and the horizon/sun element as the page progresses: pre-dawn indigo, saffron, pale gold, long saffron evening, indigo night. Cards and panels are not grey boxes; they are separated by how light falls on them (edge light, soft falloff, occasional glass only where it earns its place). This one idea gives the site a signature without a single decorative blob.

### Palette

Name and tokenise, and sample the real values from the MREM logo and from the app's `DESIGN.md` / design tokens if you can see them. The college's own look in the app is "warm paper, indigo and saffron"; the website inverts it into a dark sibling of the same brand. Provisional tokens, to be replaced by sampled values:

- `void` #000000, page base
- `indigo` deep brand indigo, around #1C2570
- `night-indigo` darker, for pre-dawn and night light
- `saffron` #FF9933 (also the saffron of the flag in the launch film)
- `pale-gold` warm light, around #FFD48A
- `bone` text on black, around #F2F1ED, with a dimmer text token for secondary copy, both passing WCAG AA

Do not drift toward the generic AI palettes: no cream-and-terracotta, no black with a single acid green or vermilion, no purple-to-blue gradient wash.

### Typography

One family, used boldly. Instrument Sans (the app already uses it), as a variable font with weight and, if available, the width axis, self-hosted and subset. The width axis is a feature: the hero wordmark and section titles widen as the light rises (a scroll-linked `font-stretch` or `wdth` axis change), which only variable fonts can do and which makes type itself a moving part of the design. Tight, confident display sizes with fluid `clamp()` scaling, generous line-height for body text, line length under about 70 characters, a real type scale. If you decide another single family fits better, write the reasoning in `DESIGN.md`, and do not add a second family. Do not use the app's serif (Fraunces) here.

### Avoid these typographic tells

Do not put a tracked-out ALL-CAPS eyebrow above every heading. Do not accent one word of a headline with a colour or italic. Do not use numbered markers (01/02/03) except where the content truly is a sequence (the student training journey, the admissions steps, a timeline). Do not join meta strings with middle dots, and do not append "→" to every button. Buttons say what happens: "Apply for 2026-27", "Download brochure", "See results".

### Voice

Plain, specific, human, sentence case, active voice. Written for a parent and a student, not for an accreditation body. Rewrite harvested copy where it is stiff or padded, but never change a fact. No "Welcome to…", no "world-class", "state-of-the-art" or "holistic" unless it is a quoted mission statement. The vision and mission text is MREM's and stays verbatim.

## 6. The home page scroll story

Total length about 12 to 16 screen heights on desktop. Every section has a different signature behaviour so the page never repeats itself. Each is its own self-contained component with its own timeline factory, so any one can be reverted or rebuilt without touching the others. Do not use a generic fade-and-slide-up entrance on sections; motion must be scrubbed to scroll, tied to the light system, or answer a user action.

6.1 Opening (first visit only, under 2 seconds, skippable). Black. The seal appears via a stroke-draw or a light sweep (vectorise the seal; if you cannot, use a mask reveal). A saffron horizon line ignites across the viewport and hands off directly into the hero, so the opening is the first frame of the hero, not a separate splash.

6.2 Hero: First Light (pinned, about 300vh). The wordmark MREM sits huge at the horizon, in the variable font, widening as the sun rises behind it. The slogan "We give wings to your dreams" resolves line by line below it (masked line reveals, one orchestrated sequence, not scattered effects). Behind and around: the best campus photograph (or the launch film) is lit progressively by the rising light, scrubbed to scroll rather than autoplayed. For the scrubbed visual, use a pre-extracted frame sequence on canvas (60 to 90 WebP frames, preloaded on idle, total under about 2 MB for mobile) or an all-keyframe video, since normal video seeks badly. Persistent header and the Apply action arrive with the first scroll movement. On mobile, this is a separate choreography designed for a tall viewport (the portrait launch film fits naturally), not a shrunk desktop version.

6.3 The college in one breath. Verified facts only (founded 2008, JNTUH affiliation, 10-acre Medchal Road campus, programmes offered, the number of departments, and any confirmed figures from the brochure, NAAC or NIRF documents). Interaction type: horizontal timeline track driven by vertical scroll if there are three or more dated milestones; otherwise a restrained single statement with a count-in that only fires for real, verified numbers. No gradient-and-big-number stat row.

6.4 Vision and Mission. The Vision statement is revealed word by word as a scroll-linked colour fill (text goes from dim to full light with the scroll), at large size. Then the three missions (Student Supporting Systems, Industry Needs, Society Needs) arrive as sticky stacking panels: each new panel settles over the previous one, which scales back and dims. Interaction types: text-scrub, stacking.

6.5 Programmes explorer (pinned master-detail). A pinned layout with the list of programmes on one side and a large detail pane on the other. Scrolling advances the active programme and the detail pane morphs with a clip-path transition to that programme's own visual, tagline and links (each department's motif is described in section 7). Clicking or using arrow keys jumps directly. This section is the best place to show that the site is a tool as well as a film. All 12 departments plus M.Tech and MBA appear.

6.6 Campus walk (horizontal pinned track). Library, seminar halls, hostels, transport, WiFi campus, medical centre, NCC, NSS, sports. Scroll moves the viewer sideways through layered parallax (foreground, mid, background move at different rates). Selecting a facility expands it into a full detail view via a shared-element transition (Motion `layoutId` or View Transitions), and the Virtual Tour link is a prominent action here. On mobile this becomes a native swipe carousel, not a pinned track.

6.7 Life at MREM (film strip). Event and campus video. Poster frames in a strip; scroll scrubs through them; on desktop a preview follows the cursor; selecting one opens a lightbox. Use a YouTube facade (lite embed, privacy-enhanced domain) so no heavy iframes load until clicked. The known event videos are YouTube IDs `B3jhrOGWE4I`, `6WIsBUKsy-s`, `o1Y33mdMSz0`, `81XloqARCMg`, `22C7dw6ye_Q`; verify them, and use the best quality. The WhatsApp mp4 is low quality and should only be used small.

6.8 Placements: the route. A scroll-drawn SVG route from campus to the recruiter, whose stops are the real training journey (this is a true sequence, so numbered or ordered markers are appropriate): student training, career guidance, entrepreneur development cell, the placement drive. Then the placed students as a draggable card stack (name, company, package, year; no roll numbers). Recruiter logos only if harvested or supplied. If current statistics are missing, show the route and the stack and leave the statistics out; do not fake them.

6.9 Research, incubation and partners. R&D, Incubation Centre, MoUs, professional bodies. One bento-style arrangement is allowed on the whole site, and it is here: tiles of deliberately different sizes and treatments sized by importance, never identical rounded cards with the same shadow. MoU partner logos if harvested.

6.10 Leadership. Chairman, Secretary, Principal, Directors. Each message is shown with the real portrait and a pull quote taken verbatim from the person's own page, with parallax between portrait and text. No invented quotes. Full message one click away.

6.11 Trust and Compliance (the quiet section). Spend boldness in one place, and keep this section disciplined. NAAC, NBA, NIRF, IQAC, AICTE approvals, UGC 2(f)/12B, Mandatory Disclosure, audits. Plain list with real links, minimal motion, high contrast. The restraint here is the point: it shows the college has nothing to hide.

6.12 The campus app (feature-flagged). A pinned phone frame that swaps screens as the visitor scrolls through the roles (Student, Parent, Faculty, HOD, Principal, Guard…), using real screens from the MREM Campus App. Controlled by `FEATURE_CAMPUS_APP` in `site.config.ts`; on for the pitch build with the label "Preview", off for the public launch until MREM confirms the rollout. No store badges or download buttons, because none exist. Do not claim availability dates.

6.13 Admissions finale: night. The light has moved on; the campus building glows from inside. Content: Apply for the current admissions year (link to MREM's existing form, held in `site.config.ts`), Download brochure, Fee structure, Courses offered, EAPCET cut ranks, B-category notification, three phone numbers as tap-to-call, and WhatsApp if MREM confirms a number. A magnetic primary button (pulled by the cursor on desktop, plain on touch). Phase 2 replaces the outbound form with a native enquiry form.

6.14 Footer. Full sitemap, address, a custom dark map of the campus (static, styled image or a lightweight map with a link out to Google Maps; no heavy embedded iframe), social links that work, and the quick links list.

Global interaction layer (each of these is a different interaction type, and together they give the "reactive everywhere" feel): the Ctrl/Cmd+K command palette; a scroll-progress indicator drawn as the sun's arc; subtle custom cursor states on desktop only (never replacing the real cursor in forms or text); magnetic buttons; page-to-page route transitions that keep the header and light continuous (View Transitions API with fallback, or Motion `AnimatePresence`); hover states with real feedback (a light-edge sweep, not a colour fade).

## 7. Inner pages

Use two motion tiers.

Showcase tier (department pages, facility pages, leadership, placements, about): richer motion, same design language, a distinct signature per page type. Utility tier (exam section, notifications, regulations, syllabus, fee structure, mandatory disclosure, forms): calm layout, strong typography, fast, searchable, filterable (for example exam notifications by year and type), with only the global light system and basic transitions.

Department pages are where "different animation per page" lives. Each of the 12 departments gets the same information structure (overview, HOD message, programmes and specialisations, faculty, labs and facilities, research, placements, syllabus and regulations links, as harvested) with a bespoke animated line-art motif that matches the discipline and draws itself on scroll: circuit traces for ECE, a loaded truss for Civil, meshing gears for Mechanical, a switching network for CSE-AIML, a data-flow graph for Data Science, a lock and signal path for Cyber Security, connected nodes for IoT, power waveforms for EEE, a market curve for MBA. Hand-built SVG, scroll-drawn, in the site's light system. Not particles, not stock icons. Show 2 to 3 of these first, review them, and only then do the rest.

Programme and admissions pages: fee structure as a clear, filterable table; the admissions steps as a true numbered sequence; clear "what to do next" action.

Every inner page needs a real `<h1>`, breadcrumb, previous/next context where it helps, and a footer with the same persistent Apply action.

## 8. Motion engineering rules

- Engines: GSAP with ScrollTrigger for anything pinned or scrubbed; Lenis for smooth scrolling, configured to be gentle and disabled for `prefers-reduced-motion`; Motion (Framer Motion) for layout animation, shared elements, gestures and UI state. CSS scroll-driven animation only for trivial effects, behind `@supports`.
- Properties: animate `transform`, `opacity`, `clip-path`, and sparingly `filter`. Never animate layout properties (`width`, `height`, `top`, `left`, margins). Use `will-change` only during an animation. Keep one master timeline per section; register and kill ScrollTriggers on route change and resize; call `ScrollTrigger.refresh()` after fonts and images settle.
- Budgets: no more than about 6 pinned sections on the home page; no pin longer than 300vh; no more than 3 heavy scrubbed elements animating at once. Target 60 fps on a mid-range Android phone; verify with 4× CPU throttling in DevTools.
- Easing and timing: define a small motion token set (three easings, four durations) in `MOTION.md` and use only those. Stagger values are deliberate and vary by section; uniform stagger on everything is a tell.
- Reduced motion: when `prefers-reduced-motion` is on, every pinned or scrubbed sequence is replaced by a static, well-composed, fully readable version (not a broken or empty one) and Lenis is off.
- Never hide content behind animation: all text is real HTML in the DOM and readable without JavaScript. Animation enhances; it does not gate.

## 9. Technical architecture

- Stack: Next.js (App Router, current stable), TypeScript strict, Tailwind CSS v4 with design tokens as CSS variables in one `tokens.css` (colour, type scale, spacing, motion, light-system variables), GSAP + ScrollTrigger, Lenis, Motion, Radix UI primitives for accessible dialogs, menus and tabs, Lucide for icons where an icon is needed, `next/image` with `sharp` for images, deployed on Vercel. Use static generation for all content pages.
- Content layer: `/content` (JSON/MDX from the harvest) behind a single loader interface (`getPage`, `getDepartment`, `getNotifications`, and so on) validated with Zod. Components never read files directly. In Phase 2 the loader is swapped for MREM's WordPress as a headless CMS (REST or WPGraphQL) so staff keep editing in the tool they know, with no component changes. Say so in the README; do not build the CMS integration now.
- Folder shape: `/app` (routes), `/components/sections` (one folder per home section with its timeline), `/components/ui`, `/components/motion` (Lenis provider, scroll-light system, helpers), `/content`, `/assets`, `/scripts/harvest`, `/scripts/media`, `/docs`.
- Media pipeline (`/scripts/media`): resizes and exports AVIF/WebP at defined widths, builds the hero frame sequence with `ffmpeg`, produces posters, and writes a manifest. Videos are H.264 MP4 with `faststart`, with a poster and a reduced-size mobile variant. Everything is self-hosted.
- Redirects: produce a map from every old WordPress URL (including `/wp-content/uploads/...` PDFs, many of which are linked from other sites and from notices students saved) to its new location, with 301s. Do not assume the old PDFs can be dropped; either re-host every one at an equivalent path or keep the WordPress install running on a subdomain until they are migrated.
- Environment: secrets in `.env`, never committed. No analytics by default. If the user asks for admissions-conversion tracking later, use a privacy-respecting, cookie-light option and say so on the page.

## 10. Mobile

Assume most visitors are on a phone. Design mobile first for the hero and every pinned section: a separate, lighter choreography, not a scaled-down desktop version. On touch devices, replace horizontal pinned tracks with native swipe carousels, reduce simultaneous layers, and keep Lenis gentle or off. Tap targets at least 44 px, no hover-only functionality, no horizontal page overflow at 360 px wide, and the Apply and tap-to-call actions always reachable.

## 11. Performance, accessibility, SEO

- Targets on throttled 4G mid-tier Android: LCP at or under 2.5 s, CLS under 0.05, INP under 200 ms, initial JavaScript for the home route about 220 KB gzipped or less (excluding media), hero media lazy-staged with a poster shown instantly.
- Accessibility: WCAG 2.2 AA. Visible keyboard focus everywhere, skip link, correct heading order, captions or transcripts for any video with speech, sufficient contrast on black (check the dim text token), no information conveyed by colour alone, all interactive widgets operable by keyboard (the explorer, the carousels, the lightbox, the palette). Run axe on every template.
- SEO: server-rendered text, unique titles and descriptions, `EducationalOrganization` JSON-LD with the real address, phone and sameAs links, Open Graph images generated per page type, sitemap and robots, canonical URLs, and the redirect map. A college site lives on search; it must not lose ranking in the rebuild.
- Fallbacks: if JavaScript fails or the visitor prefers reduced motion, they still get a complete, handsome, readable site.

## 12. What "AI slop" means here (hard bans)

No fade-up-and-slide on every section. No identical rounded cards with identical soft shadows. No three-icon feature rows. No gradient blob or aurora backgrounds. No particle fields. No glassmorphism as the default surface. No emoji as icons. No stock or AI-generated people or campus. No lorem ipsum, ever. No fake counters, fake testimonials, fake logos. No eyebrow-caps above every heading, no middle-dot meta strings, no "→" on every link. No Inter, Roboto, Arial or system-default UI fonts. No purple-blue gradient, no cream-and-terracotta, no black-plus-acid-accent. No auto-playing audio. No scroll-jacking that overrides native scroll direction or traps focus. If you catch yourself reaching for any of these, that is the sign you have not made a decision yet; make one specific to MREM.

## 13. Process, checkpoints and resumability

The work is long and your session may end at any time (usage limits are real). So:

- Maintain `PROGRESS.md` as a handoff file: current phase, what is done, what is next, decisions made, open questions, skills used, and exact commands to run the site and the checks. Update it at every commit. Another agent (Claude Code or Codex) must be able to resume from it with no other context.
- Commit after every meaningful step with clear messages, and tag each milestone (`p0-recon`, `p1-foundation`, `p2-hero`, …). Each home section is isolated so it can be reverted alone.
- At each checkpoint below, stop, summarise, and wait for the user's go-ahead before starting the next phase.

Phase 0: Recon and plan (no UI code). Harvest the site; produce `IMAGE_AUDIT.md`, `CONTENT_GAPS.md`, the content snapshot, and the redirect map draft. Read the app's `DESIGN.md` and tokens if available. Then produce `DESIGN.md` and `MOTION.md`: the design plan per the frontend-design process (palette, type, layout concept with ASCII wireframes of the hero and two other sections, principles), reviewed and revised against this brief, with what you changed and why. Checkpoint: present it.

Phase 1: Foundation. Scaffold, tokens, font, layout shell, header and navigation, footer, Lenis/GSAP wiring, scroll-light system, content loaders, command palette, route transitions, media pipeline. Pages render real content with no sections styled yet. Checkpoint.

Phase 2: The hero and two more sections (hero, Vision and Mission, Programmes explorer), polished to final quality on desktop and mobile, with screenshots at scroll positions 0, 10, 25, 50, 75 and 100% of each section, at 390×844, 768×1024, 1440×900 and 1920×1080. Critique them yourself, remove one accessory, fix, and show the screenshots. Checkpoint. This is the quality gate: if these three do not feel exceptional, nothing after matters.

Phase 3: The rest of the home page (sections 6.3 and 6.6 to 6.14). Checkpoint.

Phase 4: Inner page templates (department with 2 to 3 motifs first, then the rest; facility; leadership; placements; utility pages; compliance hub). Checkpoint.

Phase 5: Hardening. Performance pass on throttled mobile, accessibility pass (axe plus a keyboard-only walkthrough), reduced-motion pass, SEO and redirects, cross-browser check (Chrome, Safari, Firefox, at least one low-end Android profile), broken-link crawl of the new site, final copy edit. Record results in `QA.md`. Checkpoint.

Phase 6: Handover. README, a short "how MREM updates content" guide, the Phase 2 headless-WordPress plan, a list of everything still needed from MREM (from `CONTENT_GAPS.md`), and a deployment guide for Vercel with the domain and redirect plan.

## 14. Definition of done and how to report

The site is done when: every destination on today's site is reachable; the hero and the Admissions finale each leave a strong impression on a first-time viewer; the home page has the distinct interaction types described above and none of the banned patterns; reduced-motion and no-JS fallbacks are complete; the performance and accessibility targets are met on the mid-tier mobile profile; there are no invented facts; `CONTENT_GAPS.md` is honest and complete; and a different agent could continue the project from `PROGRESS.md` alone.

At each checkpoint, report in plain prose: what you built, what the screenshots show (with file paths), what you are unsure about, what you cut and why, any content gap that blocks something, and the one decision you need from the user. Do not report success you have not verified. If a section is not good yet, say so and fix it before asking to move on.
