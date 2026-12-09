# CONTENT_CHANGES.md

Every change made to harvested copy, so MREM can review it. Facts are never changed; only spelling, grammar, casing and obvious slips. The vision and mission text is MREM's and stays verbatim. Corrections are applied in the content loader (Phase 1), never by editing the harvested snapshot, so the original stays auditable.

Status: draft from the Phase 0 harvest (6 Dec 2026). The full copy edit happens in Phase 5.

## Spelling and grammar

| Page (old URL) | Was | Becomes | Note |
| --- | --- | --- | --- |
| `/about-college/about/`, `/` | Vemula Raghava Reddy Lakshmamma **Edcuational** Society | …**Educational** Society | Spotted in the brief; appears twice |
| `/about-college/about/` | MREM **is high with the sole objective** of providing… | MREM **was established with the sole objective** of providing… | Garbled sentence; meaning unchanged. MREM to confirm |
| `/about-college/about-principal/` and 6 department pages | **MallaReddy**, **Mallareddy** | **Malla Reddy** | |
| `/rd/intro/` | **Maila** Reddy Engineering College | **Malla** Reddy… | |
| `/rd/intro/` | to **pushthe** boundaries | to **push the** boundaries | |
| `/infrastructure/library/` | a plinth area of **early** 650 sq.m | **nearly** 650 sq.m | |
| `/incubation-center/`, `/incubation-center/introduction/` | enables students **is get** firsthand experience | enables students **to get** first-hand experience | |
| `/incubation-center/commitee/`, grievance committee page | **Commitee** | **Committee** | Also in the page title; new URL uses the correct spelling |
| `/capacty-building-and-skills-enhancement/` | **Capacty** Building | **Capacity** Building | New URL uses the correct spelling |
| `/gallery/blood-dotation-camp-by-rotary-club/` | Blood **Dotation** Camp | Blood **Donation** Camp | |
| `/about-college/about-secretary/` | with his hardships and inbuilt entrepreneurship of technical education to reach one and all | Rewrite for clarity in Phase 5, keeping every claim; MREM to approve | Too garbled to fix with a spelling change |

## Casing and naming

| Where | Was | Becomes |
| --- | --- | --- |
| Department name, menus | CIVIL Engineering | Civil Engineering |
| Page title | ADMISSION Process | Admission process |
| Menu | Principal's Welcome Address | Principal |
| Everywhere | headings in ALL CAPS ("NATIONAL ASSESSMENT AND ACCREDITATION COUNCIL", "STUDENTS PLACED 2023") | Sentence case; acronyms stay capitalised |
| Admissions | TSEAPCET / TGEAPCET used inconsistently | TGEAPCET (the exam's name since 2024) |

## Wrong or confusing data on the old site (fixed in presentation, flagged to MREM)

| Where | Problem | What the new site does |
| --- | --- | --- |
| Main menu "Hostels" | Links to `/infrastructure/admin-office/`. The page's content is the hostel MoU, so the label is right and the URL is wrong. | Lives at `/campus/hostels`; the old URL redirects there. |
| Mandatory Disclosure, item 6 "Website Address" | Shows `Principal.mrem@gmail.com` | Shows `https://mrem.ac.in`. MREM to confirm. |
| Footer "Ombuds" link | File is named `713Ombudsperson-Cir.pdf.crdownload.pdf` (a half-finished browser download renamed) | Labelled "Ombudsperson circular"; MREM asked for a clean upload. The old path keeps working. |
| Footer "Roles and Responsibilities of Governing Body" | File is named `Governing-Boy-RoR.pdf` | Label fixed; old path kept. |
| Footer social links | LinkedIn link has no `/company/` and returns 404; Twitter link redirects to X | Fixed in `site.config.ts` (`linkedin.com/company/mremofficial08`, `x.com/MREMOFFICIAL08`). Facebook and Instagram could not be checked automatically. |
| `/admissions/admissions/` | Links to "B-category seats **2025-2026**" while the home page announces 2026-27 | New site reads the year from `site.config.ts`; the 2025-26 links are kept as an archive item. MREM to confirm the 2026-27 documents. |
| Main menu "Departments" | Omits CSE (Cyber Security) and CSE (IoT), although their department pages exist | Both shown under "Also", marked "status to confirm" until MREM says whether they still admit students (the current intake table lists neither). |
| SEO title "Top Engineering College in Hyderabad" | Unsubstantiated superlative | Replaced with a factual title. |
