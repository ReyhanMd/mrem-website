# IMAGE_AUDIT.md

What MREM's existing pictures and films can do on the new site, what they cannot, and what to shoot. Snapshot: harvest of 6 Dec 2026. Every image measured is in [`docs/image-audit-full.md`](docs/image-audit-full.md) (native size, class, sharpness, the largest size it can be shown at, and the pages that use it); contact sheets are in [`docs/audit/`](docs/audit/). The download ran largest-photographs-first, so every candidate for section 4 is measured; the remaining small images are still downloading (the host throttles hard) and the full table fills in as `npm run harvest:assets` and `npm run harvest:audit` finish.

## 1. The library in numbers

The WordPress media library holds 2,570 files: 656 images, 6 videos, 1,799 PDFs and 109 other documents. Pages also reference a few images outside the library; the asset manifest (`assets/manifest.json`) covers both.

The table counts original uploads as WordPress records them. **What the public site actually serves is smaller:** the host's CDN re-compresses every image and caps it at 1,600 px wide (a 563 KB, 2,000 px photo arrives as 174 KB at 1,600 px). The originals are only on the server; getting them is gap A7 in `CONTENT_GAPS.md`. Until then, everything below the 1,600 px line is what we really have, and the two bottom rows are capped at 1,600 px wide.

| Long edge (px) | Images | Share | What that allows |
| --- | --- | --- | --- |
| under 600 | 364 | 55% | Thumbnails only (a card up to about 300 CSS px) |
| 600 to 899 | 53 | 8% | Small cards and inline figures |
| 900 to 1,199 | 66 | 10% | A half-width figure on desktop; full width on a phone |
| 1,200 to 1,919 | 117 | 18% | A contained figure up to 960 CSS px on a 2x screen |
| 1,920 to 2,559 | 36 | 5% | Wide figures; full-bleed on a phone or tablet |
| 2,560 and over | 20 | 3% | Full-bleed on desktop, if sharp. Five of these are 6,912 × 3,456 Canva posters, not photographs |

- **Format**: 340 PNG, 315 JPEG, 1 GIF. Many photographs were saved as PNG (several megabytes each); the media pipeline re-encodes everything to AVIF and WebP at fixed widths.
- **When**: 185 uploads in 2022, 270 in 2023, 148 in 2024, 21 in 2025, 32 in 2026. Little is recent.
- **What**: most of the large files are made graphics, not photographs: event posters and banners with the text set into the picture, certificates, circulars, header banners, screenshots of spreadsheets. Real photographs are mostly events (graduation day, guest lectures, festivals) taken on a phone or a compact camera, and staff and student portraits.

## 2. Rules the site follows

These are enforced by the media pipeline (`scripts/media`, Phase 1) from the numbers in the full audit, not left to judgement on each page.

1. **No upscaling, ever.** Each image is published at its native size and below. The component that shows an image receives its native width and refuses a layout slot wider than it can fill.
2. **Largest display size.** On phones and retina screens an image is shown no wider than half its native width in CSS pixels ("Crisp @2x" in the full audit). On 1x desktop screens it may go to native width ÷ 1.15 ("OK @1x"). A 1,280 px photo is therefore at most a 640 px figure on a phone-class screen.
3. **Full-bleed needs 2,400 px and sharpness.** Only an image at least 2,400 px wide, with a sharpness score of 8 or more, may run edge to edge on desktop. Today nothing qualifies (the copies we can download are at most 1,600 px wide), and even the originals hold only a handful of camera photos at 2,560 px; the home page hero is carried by the campus film and type (`DESIGN.md` §4–5), not a stretched photo.
4. **Posters are documents, not imagery.** A graphic with text set into it is never used as decoration or cropped. Its words are transcribed into the page (event title, date, guests) and the poster is offered whole, as an attachment that opens at full size, with the transcription as its alternative text.
5. **Scans and screenshots become text.** Certificates and circulars link to their PDF. The bus routes (eight spreadsheet screenshots on the transport page, July 2026) become real tables; see `CONTENT_GAPS.md` B21.
6. **People.** Crowd and stage photos are fine. Close-ups of identifiable students are used only once consent is confirmed (`CONTENT_GAPS.md` C8). The 2022 placement portraits are not used (outside the three-year window, and they appear with roll numbers).
7. **No generated or stock pictures of the campus, students or staff.** Where a real picture is missing, the slot shows type, the campus model, or a marked placeholder.
8. **Every picture keeps its source.** The manifest records the original URL, upload date, WordPress media ID and the pages that used it, so MREM can trace any picture on the new site to its original.

## 3. Classes

From the measured set in the full audit. Names are guessed from file names and dimensions, then checked on the contact sheets.

| Class | What it is | Use on the new site |
| --- | --- | --- |
| camera-photo | Camera or phone originals (DSC, IMG_, grad photos) | Figures, galleries, Life at MREM, within the size rules |
| photo-other | Photographs with renamed files | Same, after a look |
| whatsapp-or-inshot | Photos and graphics passed through WhatsApp or the InShot app (heavily compressed) | Small cards only, or not at all |
| poster-or-creative | Event posters, banners, greetings, flyers | Transcribed; poster offered as an attachment (rule 4) |
| document-scan | Certificates, circulars, approvals, report pages | Linked as documents |
| logo-or-icon | Logos, seals, header banners | Not reused: the site gets a clean seal (gap A3) |

## 4. The ten best photographs

Picked by eye from the contact sheets, from the 50 candidates (real photographs at least 900 px on the long edge; posters, banners, scans, screenshots, stock pictures and student ID-style portraits excluded). "Local" is the copy we have; "Original" is what WordPress holds (gap A7). Display limits are for the local copy.

| # | File | Original | Local | What it shows | Best use | Largest display |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `2024/05/College_Image-1.png` | 1,440 × 961 | same | Drone still in low, soft light: the main block from the front, central entrance with the MREM lettering, palms, steps, the aircraft on the lawn | About, Campus; the main reference for the 3D model | 720 px (2x), 1,250 px (1x) |
| 2 | `2022/11/DSC00023.jpg` | 2,560 × 1,707 | 1,600 × 1,067 | Staff and two army officers in the Sarvepalli Radhakrishnan (SRK) Block foyer, block name in full view | Campus (SRK Block), Life at MREM | 800 px (2x) |
| 3 | `2023/09/grad2.jpg` | 1,280 × 853 | same | Graduation Day stage: guests and faculty in robes, strong colour | Life at MREM, Admissions | 640 px (2x) |
| 4 | `2023/09/grad6.jpg` | 1,280 × 853 | same | Graduates in gowns taking the oath, a wide crowd | Life at MREM, Students | 640 px (2x) |
| 5 | `2023/09/504f376e-cd2d-461c-80f0-16c27034abda.jpg` | 1,280 × 853 | same | Classical dance at the Freshers' Orientation Day 2023 | Life at MREM | 640 px (2x) |
| 6 | `2023/06/WhatsApp-Image-2023-06-24-at-7.32.02-PM.jpeg` | 1,600 × 1,067 | same | A speaker at the MREM lectern under blue stage light, evening | Life at MREM (a night beat, fits the light system) | 800 px (2x), WhatsApp-compressed |
| 7 | `2022/11/DSC01605.jpg` | 2,560 × 1,707 | 1,600 × 1,067 | Guests on stage at a 2022 event, college banner behind | Events archive | 800 px (2x) |
| 8 | `2023/06/IMG_8561.jpg` | 2,560 × 1,707 | 1,600 × 1,067 | A ribbon-cutting, used on the old Medical Centre page | Campus (Medical centre) | 800 px (2x); softish (sharpness 15) |
| 9 | `2024/05/principal-1.jpg` | 2,560 × 2,521 | 1,600 × 1,576 | The Principal, seated at the office desk | Leadership | 800 px (2x) |
| 10 | `2024/05/Sec.jpg` | 2,560 × 2,433 | 1,600 × 1,521 | The Secretary, seated at the office desk | Leadership | 800 px (2x); softish (sharpness 15) |

Also usable: `grad1.jpg`, `grad4.jpg`, `grad5.jpg` (more Graduation Day frames). Not usable: `2024/01/IMG_7710.jpg` (WordPress records a 2,560 px camera photo, but the CDN serves an 11 KB black frame), `2022/07/study-abroad-1200.jpg`, `iot.jpg`, `ds.jpg` and `04.jpg` (stock pictures), and the 2022 student portraits (consent, roll numbers, outside the three-year window).

Faces: photos 2 to 8 show identifiable people at public college events, staff and guests mostly; they are used as published on the old site. Photos 4 and 5 show students; they stay at figure size, never cropped to a single face, until consent is confirmed (C8).

## 5. Panoramas and the virtual tour

- **No panoramas in the media library.** Five files have the 2:1 shape of a 360° photo (6,912 × 3,456 PNG, June and July 2022), but on inspection they are Canva posters: two placement-drive notices, the Ecstasy 2K22 annual day poster, and two copies of the farewell day poster. They are classed as posters.
- **26 Google Street View interiors** are embedded on the old virtual tour pages: canteen, central library, a classroom, CSE labs 1 to 4, ECE analog circuits, IC applications and project labs, EEE control systems, elements and project labs, the first-year chemistry, EEE and electrical machines labs, halls 1 and 2, IT labs 1 and 2, the mechanical workshop and lab, seminar halls 1 and 2, and Training and Placement. They are MREM's own captures hosted by Google. The new tour keeps them as click-to-load embeds (no Google request until a visitor asks), listed by block and floor once the site plan (gap A1) says where each room is.

## 6. Films

| Film | Size | Length | What it shows | Verdict |
| --- | --- | --- | --- | --- |
| **Independence Day drone film** (`2026/03/WhatsApp-Video-2026-02-27-at-2.08.27-PM.mp4`, titled "Independence Day Celebrations") | 848 × 478, 60 fps | 2 min 21 s | Drone footage: the whole campus from above, the L-shaped main block, the painted courts, the aircraft, the entrance fountain, a building under construction to one side, straight-down views of the layout, the NCC parade, a long tricolour carried through the streets near the campus | **The best footage MREM has**, and the main reference for the 3D model with photo 1. Too small for a hero (a WhatsApp copy; the college seal is burned into a corner). Ask for the drone originals (gap A2) |
| **App launch film** (`assets/raw/app/launch-film.mp4`, from the campus app) | 720 × 1,280 portrait, 24 fps | 8 s | The national flag unfurling in front of the main block, the sun breaking behind it | Beautiful and on-concept (it is literally first light). Portrait only: usable as a tall panel beside text on desktop and full screen on phones; small for anything wider |
| Solar panels (`2024/07/2.-Solar-Panel.mp4`) | 720 × 1,280 | 19 s | Rooftop solar array, handheld | Evidence for a sustainability page only; not imagery |
| LED bulbs (`2024/07/3.-LED-Bulbs.mp4`) | 848 × 478 | 21 s | Ceilings and lights, handheld | Not usable |
| Rainwater harvesting pits (`2024/07/4.-Harvesting-Pit.mp4`) | 478 × 850 | 21 s | Signposted pits, handheld | Evidence only |
| Green campus (`2024/07/5.-Green-Campus.mp4`) | 720 × 1,280 | 43 s | Walk past the aircraft, hedges, lawns, the main block | Evidence only; a few frames are useful model reference |
| Disabled-friendly environment (`2024/07/6.-Disabled-friendly-environment.mp4`) | 720 × 1,280 | 29 s | Ramp, lift, accessible toilet, handheld | Evidence for the accessibility statement only |

The four July 2024 clips were made for an assessment (one per criterion), not for viewing. On YouTube, MREM's channel also has "Flying over MREM" (`6WIsBUKsy-s`), TechSprint Hackathon 2026 and MERAK 2026; these play only as click-to-load YouTube embeds.

**Best video: the Independence Day drone film**, for what it shows. **Best for the site as it stands: the launch film**, for how it looks.

## 7. What this means for the design

- The home page cannot open on a photograph without stretching one. It opens on the light system and the campus film (`DESIGN.md` §4–5), which need no photography to look finished, and photographs come in at the sizes they can carry.
- The 3D campus model is the one large visual that does not depend on photo quality. Its accuracy depends on the site plan (gap A1).
- The best event photographs (section 4) are good enough for contained figures in Life at MREM, at up to about 640 CSS px wide.

## 8. Shopping list: photography and film to commission

In priority order. Each item names where it goes on the site. A single two-day shoot by one photographer with a drone operator covers items 1 to 9. Every person photographed signs a consent form (the template comes with the Phase 3 content work).

1. **Drone: campus orbit.** A slow, steady 360° orbit around the whole campus at about 40 m and again at about 80 m, camera pointed at the centre, at golden hour (about 40 minutes before sunset) and again just after sunrise. 4K, 24 or 25 fps, the highest bitrate the drone offers, flat colour profile. Use: reference and texture for the 3D model; a real-footage beat on the home page; `/campus`.
2. **Drone: façade pass.** A level pass along the front of each block at second-floor height, and a rising shot from the main gate to the full campus. Same settings. Use: model textures, `/campus` block pages.
3. **Exteriors at golden hour.** Each block from its best angle, with clear sky behind; the main entrance, the lawn and the aircraft, the gate and signage, the approach from Mediciti Road. Full-frame or APS-C camera, at least 24 MP, raw files. Use: About, Campus, Admissions.
4. **Labs in use.** Two or three photographs in every department's main labs with students working (hands on equipment, screens on, people looking at the work, not the camera). Use: each programme page and the programmes explorer.
5. **Library and reading rooms**, in use, and the empty space in good daylight. Use: Campus.
6. **Classrooms and seminar halls** during a real lecture, from the back and from the side. Use: Programmes, Admissions.
7. **Portraits of the leadership**: Chairman, Secretary, Principal and the Directors, in the same light and against the same background, plus heads of department. Use: About and Leadership (gap C2).
8. **Student life**: the canteen at lunch, sports ground, NCC and NSS activity, clubs, the transport fleet in the morning. Use: Life at MREM, Students.
9. **A 20-second landscape campus film**: a sequence of slow, steady shots (gimbal), arrival at the gate to a class in progress, 4K at 25 fps, no music needed. Use: the home page's real-footage beat and the social preview.
10. **Events, from now on**: shoot the annual day stage, graduation, fests and guest lectures with a camera (not a phone), and keep the originals. Send originals, not WhatsApp forwards: WhatsApp cuts a photo to about 1,600 px and recompresses it.
11. **Placement drives and placed students** (with consent) for 2023-24 onwards: on-campus drives, interview days, a portrait of each placed student who agrees. Use: Placements (gap A4).

Technical brief for every picture delivered: the original file straight from the camera (JPEG at full size, or raw), never a screenshot, a WhatsApp forward or an Instagram download; landscape unless the brief says otherwise; date and place in the file name or a short list alongside.
