# IMAGE_AUDIT.md

What MREM's existing pictures and films can do on the new site, what they cannot, and what to shoot. Snapshot: harvest of 6 Dec 2026. Every image measured is in [`docs/image-audit-full.md`](docs/image-audit-full.md) (native size, class, sharpness, the largest size it can be shown at, and the pages that use it); contact sheets are in [`docs/audit/`](docs/audit/). All 1,007 images are downloaded and measured.

## 1. The library in numbers

The WordPress media library holds 2,570 files: 656 images, 6 videos, 1,799 PDFs and 109 other documents. **Pages use another 351 images that the library does not list**, almost all of them in the event galleries: Republic Day 2026, Independence Day 2023, Symphonia 2K24 and Ignite '24, Women's Day 2024, Yoga Day 2024, Arena 2K23, the IQAC, gym, NSS and blood donation camp galleries. They hold 170 of the 177 camera photographs, so MREM's best pictures are in the galleries, not the library. The asset manifest (`assets/manifest.json`) covers both: 1,007 images in all.

The table counts the 656 library images at their original upload size, as WordPress records it. **What the public site actually serves is smaller:** the host's CDN re-compresses every image and caps it at 1,600 px wide (a 563 KB, 2,000 px photo arrives as 174 KB at 1,600 px). The originals are only on the server; getting them is gap A7 in `CONTENT_GAPS.md`. Until then, everything below the 1,600 px line is what we really have, and the two bottom rows are capped at 1,600 px wide.

| Long edge (px) | Images | Share | What that allows |
| --- | --- | --- | --- |
| under 600 | 364 | 55% | Thumbnails only (a card up to about 300 CSS px) |
| 600 to 899 | 53 | 8% | Small cards and inline figures |
| 900 to 1,199 | 66 | 10% | A half-width figure on desktop; full width on a phone |
| 1,200 to 1,919 | 117 | 18% | A contained figure up to 960 CSS px on a 2x screen |
| 1,920 to 2,559 | 36 | 5% | Wide figures; full-bleed on a phone or tablet |
| 2,560 and over | 20 | 3% | Full-bleed on desktop, if sharp. Five of these are 6,912 × 3,456 Canva posters, not photographs |

The 351 gallery images are larger. WordPress has no record of their original size, so they are counted as served: 304 are at least 1,200 px on the long edge, including 52 portrait frames up to 2,400 px tall. Across all 1,007 images as served, 36% are under 600 px and 47% are 1,200 px or more.

- **Format** (library): 340 PNG, 315 JPEG, 1 GIF. Many photographs were saved as PNG (several megabytes each); the media pipeline re-encodes everything to AVIF and WebP at fixed widths.
- **When** (library uploads): 185 in 2022, 270 in 2023, 148 in 2024, 21 in 2025, 32 in 2026. Most photography is from 2023 and 2024 events. The newest is the Republic Day 2026 gallery: 25 camera photographs, uploaded March 2026.
- **What**: most of the large library files are made graphics, not photographs: event posters and banners with the text set into the picture, certificates, circulars, header banners, screenshots of spreadsheets. The photographs are in the galleries: events shot on a camera (Republic Day 2026, Symphonia 2K24, Ignite '24) or a phone (Independence Day 2023, Women's Day 2024, Arena 2K23), plus staff portraits.
- **Stamped and named**: at least 40 photos (the blood donation camp gallery, two TASK AMA 2023 frames and a few lab and MoU pictures) carry a GPS Map Camera stamp, with address, coordinates and time burned into a corner. 63 unused library images are named after what look like university roll numbers (for example `19UJ5A0453.jpg`).

## 2. Rules the site follows

These are enforced by the media pipeline (`scripts/media`, Phase 1) from the numbers in the full audit, not left to judgement on each page.

1. **No upscaling, ever.** Each image is published at its native size and below. The component that shows an image receives its native width and refuses a layout slot wider than it can fill.
2. **Largest display size.** On phones and retina screens an image is shown no wider than half its native width in CSS pixels ("Crisp @2x" in the full audit). On 1x desktop screens it may go to native width ÷ 1.15 ("OK @1x"). A 1,280 px photo is therefore at most a 640 px figure on a phone-class screen.
3. **Full-bleed needs 2,400 px and sharpness.** Only an image at least 2,400 px wide, with a sharpness score of 8 or more, may run edge to edge on desktop. Today nothing qualifies: the copies we can download are at most 1,600 px wide. The library originals reach 2,560 px; the gallery originals are unknown until MREM sends the files (A7), and the Republic Day 2026 camera files are the likeliest to qualify. The home page hero is carried by the campus film and type (`DESIGN.md` §4–5), not a stretched photo.
4. **Posters are documents, not imagery.** A graphic with text set into it is never used as decoration or cropped. Its words are transcribed into the page (event title, date, guests) and the poster is offered whole, as an attachment that opens at full size, with the transcription as its alternative text.
5. **Scans and screenshots become text.** Certificates and circulars link to their PDF. The bus routes (eight spreadsheet screenshots on the transport page, July 2026) become real tables; see `CONTENT_GAPS.md` B21.
6. **People.** Crowd and stage photos are fine. Close-ups of identifiable students are used only once consent is confirmed (`CONTENT_GAPS.md` C8). The 2022 placement portraits are not used (outside the three-year window, and they appear with roll numbers). File names never reach the page: the media pipeline renames every file on import, so names like `19UJ5A0453.jpg` cannot leak a roll number into a URL or alt text.
7. **Stamps.** A photo with a GPS Map Camera stamp is used only cropped clear of the stamp, at card size, or not at all.
8. **No generated or stock pictures of the campus, students or staff.** Where a real picture is missing, the slot shows type, the campus model, or a marked placeholder.
9. **Every picture keeps its source.** The manifest records the original URL, upload date, WordPress media ID and the pages that used it, so MREM can trace any picture on the new site to its original.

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

Picked by eye from the contact sheets, from the 393 candidates (real photographs at least 900 px on the long edge; posters, banners, scans, screenshots, stock pictures and student ID-style portraits excluded). "Local" is the copy we have; "Original" is what WordPress records, and "not listed" means a gallery image WordPress has no record of (gap A7). Display limits are for the local copy; "Sharpness" is the audit's score (below about 8 reads soft).

| # | File | Original | Local | What it shows | Best use | Largest display |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `2024/01/IMG_8921.jpg` | not listed | 1,600 × 1,200 | Independence Day 2023: the flag going up in front of the main block, the college name in red over the porch, palms, staff saluting. Sharpness 55 | About, Campus: the clearest daytime view of the main entrance | 800 px (2x), 1,390 px (1x) |
| 2 | `2024/05/College_Image-1.png` | 1,440 × 961 | same | Drone still in low, soft light: the main block from the front, central entrance with the MREM lettering, palms, steps, the aircraft on the lawn | About, Campus; the main reference for the 3D model | 720 px (2x), 1,250 px (1x) |
| 3 | `2026/03/DSC02451.jpg` | not listed | 1,600 × 1,067 | Republic Day 2026: the NCC contingent marching past. A camera photograph from March 2026, the newest on the site | Life at MREM (NCC), Students | 800 px (2x), 1,390 px (1x) |
| 4 | `2026/03/DSC02229.jpg` | not listed | 1,600 × 1,067 | Republic Day 2026: guests led out of the SRK Block by NCC cadets, with "SRK BLOCK" and "AN UGC AUTONOMOUS INSTITUTION" lettered over the door | Campus (SRK Block) | 800 px (2x). The lettering shows the claim; it is not evidence for it (B19) |
| 5 | `2024/01/IMG_8857.jpg` | not listed | 1,600 × 1,200 | Independence Day 2023: staff, cadets and students in formation on the ground under a big monsoon sky, a block to the right | About, Life at MREM | 800 px (2x), 1,390 px (1x) |
| 6 | `2024/11/968717624.jpg` | not listed | 1,080 × 1,080 | Yoga Day 2024 on the blue courts, the long cream-and-red blocks and palms behind, bright sky. The most colourful daytime picture | Life at MREM (sports, yoga), Campus | 540 px (2x), 939 px (1x) |
| 7 | `2024/07/AND01494.jpg` | not listed | 1,600 × 1,067 | Ignite '24 annual day: the stage rig lit at dusk in front of the red block, MREM lettering on the building | Life at MREM; the dusk end of the light system | 800 px (2x), 1,390 px (1x) |
| 8 | `2024/07/DSC09261-2.jpg` | not listed | 1,600 × 1,067 | Symphonia 2K24: students in the crowd at night under falling confetti, blue stage light | Life at MREM; the night end of the light system | 800 px (2x); students' faces, so figure size only until consent (C8) |
| 9 | `2024/07/DSC09387-2.jpg` | not listed | 1,600 × 1,067 | Symphonia 2K24: a guitarist and a violinist on stage in purple light | Life at MREM | 800 px (2x), 1,390 px (1x) |
| 10 | `2024/01/IMG_0742.jpg` | not listed | 1,600 × 1,067 | Arena 2K23: a kabaddi tackle on the dirt court, spectators on the bank behind | Life at MREM (sports) | 800 px (2x), 1,390 px (1x) |

Also usable, from the same galleries: `IMG_8963.jpg` (NCC cadets lined up on the main block steps), `IMG_8929.jpg` (the same morning: a speech on the lawn before the main block), `DSC02559.jpg` and `DSC02354.jpg` (the march past, the red block behind), `DSC02300.jpg` (a cadet, a tall frame 2,400 px high), `IMG_5978.jpg` (the main block hung with Techsphere 2K23 banners), `1512026989.jpg` and `940428606.jpg` (Yoga Day 2024), `DSC09620-1.jpg` (the Symphonia crowd at night). From the library: `2022/11/DSC00023.jpg` (the SRK Block foyer, original 2,560 px), `grad1.jpg` to `grad6.jpg` (Graduation Day), and the Freshers' Orientation Day 2023 dance (`504f376e….jpg`).

Leadership: `2024/05/principal-1.jpg` and `2024/05/Sec.jpg` (originals 2,560 px) stay the Principal's and Secretary's portraits until new ones are taken (section 8, item 7).

Not usable: `2024/01/IMG_7710.jpg` (WordPress records a 2,560 px camera photo, but the CDN serves an 11 KB black frame), `2022/07/study-abroad-1200.jpg`, `iot.jpg`, `ds.jpg` and `04.jpg` (stock pictures), the 2022 student portraits (consent, roll numbers, outside the three-year window), and the GPS-stamped blood donation camp photos (rule 7).

Faces: photos 1, 3 to 5 and 7 to 10 show identifiable people at public college events: staff, guests, NCC cadets and students. They are used as MREM published them in its galleries. Students' faces stay at figure size, never cropped to a single face, until consent is confirmed (C8).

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

- The home page cannot open on a photograph without stretching one: even the best are 1,600 px wide as served, short of the 2,400 px a desktop full-bleed needs. It opens on the light system and the campus film (`DESIGN.md` §4–5), which need no photography to look finished, and photographs come in at the sizes they can carry.
- The 3D campus model is the one large visual that does not depend on photo quality. Its accuracy depends on the site plan (gap A1).
- The gallery photographs (section 4) are good enough for contained figures across About, Campus and Life at MREM: up to 800 CSS px on phones and retina screens, about 1,390 px on an ordinary desktop screen. With the originals (A7), the Republic Day 2026 and Symphonia 2K24 camera files may go wider.
- The photographs fall into the light system's times of day: Independence Day and Yoga Day are bright noon, Ignite '24 is dusk, Symphonia is night. Each section of the page can draw photographs that match the light it is in.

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
