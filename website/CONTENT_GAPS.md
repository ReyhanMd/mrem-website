# CONTENT_GAPS.md

Everything the new site needs that the old site does not provide, or provides out of date. Each gap has the placeholder the site shows until it is filled, and the office at MREM best placed to supply it. Nothing in this list is filled with plausible fiction; a gap stays visibly a gap.

Placeholders render as a plain, dashed-rim note in the page ("Awaiting MREM: …") on the pitch build, and are hidden (the block is omitted) on the public build. Snapshot: harvest of 6 Dec 2026.

## A. Blocking: needed before the related section can be finished

| # | Gap | Needed for | Placeholder until supplied | Owner at MREM |
| --- | --- | --- | --- | --- |
| A1 | **Campus site plan** or building drawings (any format), floors per block, what each block contains | The 3D campus model (DESIGN.md §5) | Model built from the aerial video and public satellite view, labelled "Model of the campus" | Principal's office / Admin |
| A2 | **Original drone footage**: the Independence Day drone film (on the old site only as an 848 × 478 WhatsApp copy, uploaded March 2026), the aerial video on YouTube (`6WIsBUKsy-s`, "Flying over MREM"), and any other raw drone files | Reference for the 3D model; a real-footage beat on the home page | The WhatsApp copy as model reference only; YouTube as a click-to-load embed | Media team |
| A3 | **Official seal** as SVG, or PNG ≥ 1024 px with transparent background | Header, opening stroke-draw, favicon, OG images | The 457×437 JPEG from the app repo, at small sizes only; opening uses a mask reveal instead of a stroke-draw | Principal's office |
| A4 | **Current placement data**: for 2023-24, 2024-25 and 2025-26, students placed (name, company, package, year) with **consent** for name and photo | Placements route and card stack (6.8) | Route and training journey shown; stack and statistics omitted. The only records on the old site are 11 students from Dec 2022 (with roll numbers); they are outside the three-year window and are not shown | Training & Placement cell |
| A5 | **NAAC status**: grade, cycle, certificate, validity dates | Trust section, About | The old site's header banner (on every page since March 2025) says "Accredited by NAAC & NBA", but the certificate page is empty and an "Appeal" page exists. The new site says "Accredited by NAAC" (MREM's own published claim) with no grade, and links the certificate once supplied | IQAC coordinator |
| A6 | **Status of CSE (Cyber Security) and CSE (IoT)**: still admitting? | Programmes explorer | Shown under "Also" with "status to confirm"; not in the intake table | Principal / Admissions |
| A7 | **Original image files**: a copy of `wp-content/uploads` from the hosting account (Hostinger hPanel, File Manager or a backup), or the CDN's image optimisation switched off for a day | Every photograph on the new site | The public site only serves re-compressed copies at most 1,600 px wide (the CDN shrinks them: `2022/07/04.jpg` is 563 KB at 2,000 px in WordPress, 174 KB at 1,600 px over the web). The best camera photos and the 2,560 px Principal and Secretary portraits exist only on the server. Until then the 1,600 px copies are used, within the size rules in `IMAGE_AUDIT.md` | Web admin |

## B. Facts to confirm or update

| # | Gap | What the old site says | Placeholder | Owner |
| --- | --- | --- | --- | --- |
| B1 | Fee structure for 2026-27 | B.Tech Rs 70,000; M.Tech Rs 57,000; MBA Rs 40,000 (page last edited Jan 2024) | Shown with "as published January 2024" until confirmed | Accounts / Admissions |
| B2 | EAPCET cut ranks 2026-27 | 2025-26 PDF only | 2025-26 shown, labelled by year (`site.config.ts`) | Admissions |
| B3 | B-category notification and form for 2026-27 | Admissions page still links 2025-26 documents; home page announces 2026-27 | 2026-27 links from the home page used; 2025-26 archived | Admissions |
| B4 | Current brochure PDF | None found | "Download brochure" hidden | Admissions |
| B5 | AICTE approval letters for 2025-26 and 2026-27 | 2018-19 to 2024-25 only | Listed years only | Principal's office |
| B6 | JNTUH affiliation orders for 2020-21 and 2024-25 onwards | 2018-19, 2019-20, 2021-22 to 2023-24 | Listed years only | Principal's office |
| B7 | Audit statements and IT returns for F.Y. 2023-24 and 2024-25 | F.Y. 2019-20 to 2022-23 | Listed years only | Accounts |
| B8 | NBA after June 2027 | ECE, EEE, CSE, IT accredited, Cycle 1, A.Y. 2024-25 to 2026-27 (to 30 June 2027) | Shown as published | IQAC |
| B9 | Faculty lists | 183 people across 12 department pages, most last edited April 2024 | Shown with "as of April 2024" until confirmed | HODs |
| B10 | Heads of department | Named on 8 of 12 department pages (Civil, Cyber Security, IoT, EEE, ECE, H&S, MBA, Mechanical); empty for CSE, CSE-AIML, CSE-DS, IT | Name omitted where missing | HODs |
| B11 | Recruiters | A table of companies that visited, 2020-21 to 2022-23 (TCS, Accenture, Wipro, Deloitte and others); no logos or permission | Placements page lists names by year, clearly dated; no logos; nothing on the home page | T&P cell |
| B12 | "More than 100 top and well established companies" (placement intro) | Unsubstantiated | Sentence omitted until a list supports it | T&P cell |
| B13 | Hostels | Run by "Sri Gayatri Hostel" service providers under an MoU, near campus | Described exactly that way; no "our hostels" | Admin office |
| B14 | Admissions WhatsApp number | None | Not shown | Admissions |
| B15 | Facebook and Instagram handles | Linked as `MREMOFFICIAL08`; automated checks were blocked | Linked but unverified | Media team |
| B16 | Website field in Mandatory Disclosure | Shows the principal's Gmail address | Shows `https://mrem.ac.in` | Principal's office |
| B17 | Superlatives ("Top Engineering College in Hyderabad" SEO title) | No supporting document | Factual title instead | Management |
| B18 | The aircraft on the front lawn | Visible in the aerial video; no information on the site | Shown in the model and photos, never described | Management |
| B19 | **UGC autonomous status**: the UGC order (date, period) | Only the header banner image: "(An UGC Autonomous Institution)", uploaded March 2025. No page, PDF or notice mentions it; exam pages still read as JNTUH-run | Stated as MREM publishes it ("UGC Autonomous, affiliated to JNTU Hyderabad") in the footer and About, linked to the order once supplied. Not used as a headline until confirmed | Principal's office |
| B20 | ISO certificates (9001:2015, 45001:2018, 14001, 21001, 50001:2018) | Logos in the header banner only | Not shown until certificates (with validity) are supplied | Principal's office |
| B21 | Bus routes 2026-27 | Eight routes published in July 2026 as screenshots of a spreadsheet (boarding points, times, fees), each naming a driver and a bus in-charge with mobile numbers | Routes rebuilt as accessible tables (route, stop, time, fee) from the screenshots; personal mobile numbers left out unless MREM confirms they are meant to be public | Transport committee |

## C. Missing material the design would use well

| # | Gap | Where it would go | Placeholder | Owner |
| --- | --- | --- | --- | --- |
| C1 | Timeline milestones with dates: founding (27 May 2008 is known), first batch, each programme's launch year, NBA (2024), NAAC, MBA and M.Tech start | 6.3 horizontal timeline (needs three or more dated milestones) | A single statement instead of a timeline | Principal's office |
| C2 | High-resolution leadership portraits: Chairman, Directors (Principal and Secretary exist at 2560 px) | 6.10 Leadership | The Chairman's portrait is the 1000 × 665 copy on his page, so it is shown no wider than 560 px; the Directors are not on the home page | Management |
| C3 | Lab lists per department, current | Department pages | Harvested lab pages shown as published | HODs |
| C4 | MoU dates, scope and logos | 6.9 Research and partners | The `/mous` page is empty, but `/placements-cell/collaborations-mous` names 13 partners; they are listed as plain text with no dates and no logos | T&P / R&D |
| C5 | R&D publications, incubation startups, R&D committee | 6.9, Research pages | Those pages are empty on the old site; omitted | R&D coordinator |
| C6 | Exam notifications, schedules, previous papers, internal marks, syllabus pages | Students section | These old pages are empty; the new pages link to the ERP (`mremerp.in`) where the live data is | Controller of Examinations |
| C7 | Alumni association content | Students / Alumni | Alumni pages partly empty; shown as published | Alumni coordinator |
| C8 | Student photos: consent for every identifiable student in placements and gallery photos | Placements, gallery, Life at MREM | Only crowd and event photos without close-ups until consent is confirmed | Principal's office |
| C9 | Captions for TechSprint Hackathon 2026 and MERAK 2026 (found on MREM's YouTube channel) | 6.7 Life at MREM | Titles from YouTube only | Media team |
| C10 | Photography: see the shopping list at the end of `IMAGE_AUDIT.md` | Everywhere | Typography and the 3D campus carry the design | Media team |
| C11 | Campus app screens for each role (student, parent, staff) and its store links | 6.12 Campus app (flagged) | Section not built; the app's launch film is used in 6.4 | App team |

## D. Pages that are empty on the old site (89)

These exist as URLs but contain only a title (often just a parent page for a sidebar menu). Each still gets a redirect. Parents become section index pages on the new site; the rest are omitted until content is supplied.

<details>
<summary>Full list</summary>

`/about-college/`, `/academics/`, `/academics/iqac-internal-quality-assessment-cell/iqac-manual/`, `/admissions/`, `/admissions2023/`, `/alumni/`, `/alumni/alumni-minutes/`, `/alumni/annual-alumni-meets/`, `/annual-report-for-the-celebration-events/`, `/capacty-building-and-skills-enhancement/`, `/criteria-1-7/`, `/departments/`, `/departments/civil-engineering/achievements/`, `/departments/civil-engineering/class-coordinators/`, `/departments/civil-engineering/curriculum-planning/`, `/departments/computer-science-and-engineering/class-coordinators/`, `/departments/computer-science-and-engineering/curriculum-planning/`, `/departments/computer-science-and-engineering/head-of-the-department/`, `/departments/computer-science-and-engineering/innovations-in-teaching/`, `/departments/cse-aiml/class-coordinators/`, `/departments/cse-aiml/curriculum-planning/`, `/departments/cse-aiml/head-of-the-department/`, `/departments/cse-cyber-security/achievements/`, `/departments/cse-cyber-security/class-coordinators/`, `/departments/cse-cyber-security/course-outcomes-cos/`, `/departments/cse-cyber-security/innovations-in-teaching/`, `/departments/cse-data-science/achievements/`, `/departments/cse-data-science/class-coordinators/`, `/departments/cse-data-science/curriculum-planning/`, `/departments/cse-data-science/head-of-the-department/`, `/departments/cse-iot/achievements/`, `/departments/cse-iot/class-coordinators/`, `/departments/electrical-and-electronics-engineering/class-coordinators/`, `/departments/electrical-and-electronics-engineering/curriculum-planning/`, `/departments/electronics-communications-engineering/class-coordinators/`, `/departments/electronics-communications-engineering/curriculum-planning/`, `/departments/humanities-sciences/achievements/`, `/departments/humanities-sciences/class-coordinators/`, `/departments/humanities-sciences/course-outcomes-cos/`, `/departments/humanities-sciences/innovations-in-teaching/`, `/departments/information-technology/class-coordinators/`, `/departments/information-technology/curriculum-planning/`, `/departments/information-technology/head-of-the-department/`, `/departments/master-of-business-administration-mba/curriculum-planning/`, `/departments/master-of-business-administration-mba/innovations-in-teaching/`, `/departments/mechanical-engineering/achievements/`, `/departments/mechanical-engineering/class-coordinators/`, `/departments/mechanical-engineering/curriculum-planning/`, `/departments/mechanical-engineering/laboratories/`, `/dvv-clarification/`, `/dvv-clarification/extended-profile/`, `/environmental-promotional-activities-beyond-the-campus/`, `/exam-section/`, `/exam-section/consolidated-internal-marks/`, `/exam-section/exam-fee/`, `/exam-section/exam-schedules/`, `/exam-section/nominal-rolls/mba/`, `/exam-section/notifications/`, `/exam-section/previous-question-papers/`, `/exam-section/syllabus/`, `/extended-profile/`, `/facilities/`, `/incubation-center/commitee/`, `/incubation-center/policies/`, `/incubation-center/startups/`, `/infrastructure/`, `/institutional-bodies-committees/`, `/institutional-bodies-committees/institutional-committees/`, `/institutional-bodies-committees/institutional-committees/bos/`, `/institutional-bodies-committees/professional-bodies/`, `/mous/`, `/naac/`, `/naac/appeal/`, `/naac/naac-accredited-certificate/`, `/nirf/`, `/placement-cell/`, `/placement-cell/student-trainings/`, `/placements-cell/`, `/placements/`, `/quick-links/`, `/quick-links/aicte-approvals/`, `/quick-links/feedback-2/`, `/quick-links/service-rules/`, `/rd/`, `/rd/committee/`, `/rd/publications/`, `/research-development-cell/`, `/research-development-cell/committee/`, `/syllabi/`

</details>

Note: `/quick-links/aicte-approvals/` (a footer compliance link) is empty on the old site; the AICTE approval PDFs are listed on `/academics/affiliations/` instead. The new `/trust/aicte-approvals` page pulls them from there.

## E. Stale content

79 pages with real content were last edited before January 2024. The content loader shows each page's last-edited date in its footer on utility pages, so staleness is visible rather than hidden. The full list is in `content/index/pages.json` (with `modified` dates in each record).
