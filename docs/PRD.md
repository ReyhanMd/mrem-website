# MREM Campus App: Product Requirements Document

| | |
|---|---|
| **Product** | MREM Campus App (code folder: `app-mren/`) |
| **Owner** | Malla Reddy Engineering College and Management Sciences (MREM), Kistapur, Medchal, Hyderabad |
| **Status** | Draft v0.1, 9 December 2026 |
| **Sources** | `docs/reference/MREM-Campus-App-Audit-and-User-Manual.pdf` (184 pages, pitch build of 5 Dec 2026); the public website in `website/` |
| **Next docs** | `ARCHITECTURE.md`, `DATA-FLOW.md`, `UI-UX.md` (to be written after this PRD and `SPRINT-PLAN.md` are agreed) |

---

## 1. What we are building

One Android and iPhone app for everyone on campus. A person signs in once and lands on the home screen of their own role: a student sees today's classes and attendance, a mentor sees what waits for approval, the guard sees the scanner. Each person sees only what their role allows.

The audit PDF documents a **pitch build** that already runs end to end on fictional data stored on the phone (417 students, 7 sections, 12 faculty, 94 screens, 11 roles). It proves the screens, the rules and the design. It is not connected to MREM's real records. This PRD defines the **real product**: the same experience, connected to MREM's own server and data, released in stages.

**How the three artefacts relate**

| Artefact | Role |
|---|---|
| Audit PDF + pitch build | The specification of behaviour: what every screen says and every rule does. We reimplement from it, we do not guess. |
| `app-mren/` | The production app (this PRD). |
| `website/` | The public marketing site (mrem.ac.in replacement). Separate codebase and release cycle. Shares brand and a few content feeds with the app (section 9). |

## 2. Problem and goals

**Today at MREM** (from the audit and the website brief): approvals move on paper and WhatsApp, circulars are noticeboards, gate passes are slips, attendance is tallied by hand, results and notices live on a separate ERP (`mremerp.in`) that students reach through a login link on the website.

**Goals**

1. **One place for campus life.** Attendance, timetable, requests, notices, exams, fees, library, clubs and safety in one app.
2. **Every request has a route you can see.** Who has it now, who decided, when. Nothing disappears.
3. **Gate control that works offline.** Signed passes verified on the guard's phone with no signal.
4. **Trust and privacy by default.** No ads, no trackers, role-scoped data, every action attributable.
5. **MREM decides the rules.** Thresholds, approval chains, fees and timings are settings, never hard-coded. Open values show "to be confirmed by MREM".

**Non-goals (v1)**

- Computing marks, SGPA or CGPA. The app shows exactly what the Examination Branch publishes.
- Setting fees. The app imports MREM's fee records and routes payment through MREM's gateway.
- Holding caste, religion, Aadhaar, income or category. These columns are dropped on import.
- Multi-college support, a college picker, or any other institution's branding.
- Replacing the public website or the accounts system.

## 3. Users and roles

Eleven roles, each with its own tab bar. The student role includes an optional **Club President** capability.

| Role | Tabs | Main job |
|---|---|---|
| Student | Today · Classes · Requests · Notices · Me | Know the day, ask the college for things |
| Parent | Today · Meetings · Fees · Notices · Me | Follow a ward, pay, meet staff, consent |
| Faculty / mentor | Today · Approvals · Meetings · Notices · Me | Approve mentees' requests, mark attendance, run class tests |
| HOD | Today · Meetings · Notices · Me | Department attendance, follow-ups, holds, letters, awards |
| Principal | Today · Meetings · Notices · Me | Institute view, decide letters, publish awards |
| Chairman | Today · Notices · Me | Read-only institute insights |
| Administration | Today · Notices · Me | Certificates, campus news review, clearance, club Presidents |
| Examination Branch | Today · Notices · Me | Exam plan, seating, results, final clearance |
| Library | Today · Circulation · Catalogue · Notices · Me | Desk entry and exit, issue and return, clearance |
| Training and Placement | Today · Notices · Me | Opportunities, eligibility, registrations |
| Guard | Scan · Log · Me | Scan passes at the gate |

**Sign-in:** students by roll number, staff by employee ID, parents by ward's roll number plus a code issued by the office. No self sign-up.

## 4. Product principles (carried from the audit)

1. **One glance.** Home answers "what do I need right now?" in seconds.
2. **It already knows.** Semester, section and role are chosen for the person. Never ask for what the app knows.
3. **Trust you can see.** Every record shows who did what and when. Every blank is explained.
4. **Private by default.** Each role sees only its own people. Reflections reach a mentor only if the student shares that day.
5. **Works offline.** Passes, the ID card and Today open without signal. Offline gate scans queue and sync.
6. **The college decides.** Rules live in settings. Unknown values are labelled, not invented.
7. **Calm and accessible.** Nine themes (light and dark), text up to 130%, motion can be reduced, contrast tested per theme.

## 5. Scope and release plan

Priority key: **P0** needed for the one-department pilot, **P1** needed for the full academic-year switch-over, **P2** next releases after launch.

### 5.1 Release stages

| Stage | Content | Entry criteria |
|---|---|---|
| **Alpha** (internal) | Foundations plus the student read-only core on real imported data | Server, auth, import centre, design system |
| **Pilot** (one department, one term) | Circulars with read receipts, events, gate passes with guard scanner, leave and on-duty, certificates and no-dues, notifications | P0 features complete and tested per role |
| **Academic switch-over** | Attendance marking, timetable, marks and exams, parents, all roles | Pilot exit review; start of an academic year |
| **Public launch** | Published from MREM's own Google Play and Apple developer accounts | Store accounts, privacy policy, MREM sign-off |
| **Next releases** | The P2 list in section 6.14 | After launch |

### 5.2 Pilot department

To be chosen by MREM (open question Q1). The PRD assumes one department with its HOD, mentors, about 60 to 70 students per section, one guard post, one librarian and the Administration office.

## 6. Feature list

Feature IDs (F-xx) are the backlog keys used in `SPRINT-PLAN.md`. "Audit §" points to the section in the PDF that defines the behaviour.

### 6.1 Platform and shell

| ID | Feature | Pri | Audit § |
|---|---|---|---|
| F-01 | Sign-in for student, staff and parent; session, sign-out, password reset | P0 | 2.3 |
| F-02 | Role-based home and tab bar for 11 roles; one app, one codebase (React Native / Expo) | P0 | 1 |
| F-03 | Launch film and seal scene (MREM-approved assets) | P1 | 2.1, 2.2 |
| F-04 | Today screen: class now and next, attendance card, next exam, shortcuts, requests in motion, notices, week's events; reorderable cards; "Edit" four shortcuts | P0 | 3.1, 15.3 |
| F-05 | Notification centre (bell) plus push notifications with lock-screen-safe wording and quiet hours | P0 | 3.14, 16 |
| F-06 | Offline mode for passes, ID card and Today | P0 | 1 |
| F-07 | Appearance: nine themes, accent colour, text size to 130%, motion setting | P1 | 15.1 to 15.3 |
| F-08 | Demo "View as" role switcher (internal builds only, never in store builds) | P1 | 2.4 |
| F-09 | Settings engine: MREM-controlled thresholds, approval chains, fees and timings with "to be confirmed" states | P0 | 16 |

### 6.2 Data, import and administration back office

| ID | Feature | Pri |
|---|---|---|
| F-10 | Import centre: Excel/CSV for students, sections, timetables, attendance, marks, fees; row-level validation report before anything saves | P0 |
| F-11 | Forbidden-column filter (caste, religion, Aadhaar, income, category dropped on import) | P0 |
| F-12 | Account provisioning from imported lists; parent codes issued by the office | P0 |
| F-13 | Audit log: who did what and when, visible per record | P0 |
| F-14 | Row-level security with an automated allow and refuse test per role per table | P0 |
| F-15 | Admin web console for the import centre and settings (browser, not in the phone app) | P1 |

### 6.3 Student

| ID | Feature | Pri | Audit § |
|---|---|---|---|
| F-20 | Timetable by day with NOW marker, substitutions, cancellations, colour key | P0 | 3.2 |
| F-21 | Attendance: overall %, by subject weakest first, "can miss N more", per-class strip; on-duty counts present; cancelled not counted | P0 | 3.3 |
| F-22 | Exams: hall ticket with date, session, room, seat; "seating not published yet" state | P1 | 3.4 |
| F-23 | Requests hub: gate pass, leave/OD, certificate, appointment; filters; route and progress per request; cancel | P0 | 3.5 |
| F-24 | Gate pass: duration, reason, note to mentor only, four-character pass code | P0 | 3.6 |
| F-25 | Live Pass: signed QR, ticking clock, moving light, brightness up and screenshots blocked (production) | P0 | 3.7 |
| F-26 | Leave and on-duty with photo attachment visible to approvers only | P0 | 3.8 |
| F-27 | Certificate request with QR-verified output | P0 | 3.9 |
| F-28 | Appointment booking (mentor, HOD, Principal, office) | P1 | 3.10 |
| F-29 | Notices: circulars (full view, read receipts) and calendar of events | P0 | 3.11 to 3.13 |
| F-30 | Me and digital ID card (daily server-signed, works offline) | P0 | 3.15 |
| F-31 | Fees and dues with receipts and payment gateway | P1 | 3.16 |
| F-32 | Hall of Fame | P1 | 3.17 |
| F-33 | Anonymous mid-semester teaching feedback | P1 | 3.18 |
| F-34 | Campus life hub, personal introduction (stays on phone), reflections shared with mentor only if student chooses | P1 | 3.19, 3.20 |
| F-35 | Class tests (take), my exams, semester recap | P1 | 3.21 to 3.23 |
| F-36 | Clubs: browse, apply to openings, membership | P1 | 3.24 |
| F-37 | Club President tools: openings (up to six questions), applicants, accept or decline (irreversible), edit club page | P1 | 3.25 |
| F-38 | Opportunities board with eligibility and reasons (department, year, attendance, backlogs, CGPA) and registration | P1 | 3.26 |
| F-39 | Campus news: write, preview, send for review | P1 | 3.27 |
| F-40 | Talk of the day, certificates and clearance tracker, my ratings | P2 | 3.28 to 3.30 |

### 6.4 Parent

| ID | Feature | Pri | Audit § |
|---|---|---|---|
| F-50 | Ward's day on campus (multi-ward aware) | P1 | 4.1 |
| F-51 | Meetings with staff, including Principal's evening online slots | P1 | 4.2 |
| F-52 | Pay a child's dues | P1 | 4.3 |
| F-53 | Notices, consent for college visits, library alerts, registrations, certificate requests followed | P1 | 4.4 to 4.8 |
| F-54 | Hold banner on parent's Today | P1 | 14.7 |

### 6.5 Faculty and mentors

| ID | Feature | Pri | Audit § |
|---|---|---|---|
| F-60 | Approvals inbox: gate pass, leave, OD; approve or decline with note; second-step to HOD where MREM sets it | P0 | 5.2 |
| F-61 | Mark attendance per period: everyone present by default, tap A / L / OD; correction needs a reason and is logged | P1 | 5.4 |
| F-62 | Meetings | P1 | 5.3 |
| F-63 | Class tests: build by hand, paste, or import Word/text; unresolved answer keys block publishing; never counts to internal marks | P2 | 5.5 |
| F-64 | Student ratings, own evaluations, follow-ups, shared reflections | P2 | 5.6 to 5.9 |
| F-65 | Faculty notices, library alerts, own audits | P1 | 5.10 to 5.12 |

### 6.6 HOD, Principal, Chairman

| ID | Feature | Pri | Audit § |
|---|---|---|---|
| F-70 | Department attendance by section, before and after lunch; absent today and follow-ups | P1 | 6.2, 6.3 |
| F-71 | Defaulters and holds on exams and labs, with reasons, lifts and audit | P1 | 14.6 |
| F-72 | Faculty notices: send; FDPs, papers, audits | P1 | 6.5, 6.6 |
| F-73 | Letters to the Principal (HOD, Exam, Admin, Library, T&P): versions, decisions kept | P1 | 6.9, 7.4 |
| F-74 | Best Student of the Semester: propose (HOD), approve and publish (Principal); notices to bodies per record | P1 | 6.8, 7.5 |
| F-75 | Incidents; clearance; class test results; examinations view | P1 | 6.4, 6.7, 6.10, 6.15 |
| F-76 | Institute attendance by department; insights; thought of the day; club President list | P1 | 7.2, 7.6 to 7.8 |
| F-77 | Chairman: read-only institute insights from ratings and evaluations | P2 | 8.1 to 8.3 |

### 6.7 Administration

| ID | Feature | Pri | Audit § |
|---|---|---|---|
| F-80 | Certificate queue: issue from MREM template with QR | P0 | 9.1 |
| F-81 | No-dues clearance for accounts, hostel and transport; clear or block with remark | P0 | 9.7 |
| F-82 | Campus news review: publish, return with note, decline | P1 | 9.3 |
| F-83 | Schedule thought of the day; send faculty notices; prepare Best Student notifications | P1 | 9.4 to 9.6 |
| F-84 | Appoint club Presidents; office letters to the Principal | P1 | 9.8, 9.9 |

### 6.8 Examination Branch

| ID | Feature | Pri | Audit § |
|---|---|---|---|
| F-90 | Plan exam: title, course code, sections, format, maximum marks, times; draft, publish, revise, cancel with reason | P1 | 10.3 |
| F-91 | Seating by room capacity; overlap checks for rooms and staff; invigilators and squads | P1 | 10.3 |
| F-92 | Exam attendance; mark conducted; enter results; moderation decisions; declare | P1 | 10.3 |
| F-93 | Final no-dues clearance; certificate fees and timing; letters | P1 | 10.4 to 10.6 |

### 6.9 Library, Training and Placement, Guard

| ID | Feature | Pri | Audit § |
|---|---|---|---|
| F-100 | Library desk: entry and exit by ID QR, issue and return, catalogue and shelf lookup | P1 | 11.1 to 11.3 |
| F-101 | Required library visits check; library no-dues; letters; new arrivals; remove outdated stock | P1 | 11.5 to 11.7, 14.8, 14.9 |
| F-102 | Training and Placement: post opportunities, eligibility rules, registrations, no-dues, letters | P1 | 12.1 to 12.5 |
| F-103 | Guard Scan: camera used only while scanning; validates signed pass on device, offline; refuses forged or edited codes | P0 | 13.1 |
| F-104 | Guard Log: scans today, who is out right now | P0 | 13.2 |
| F-105 | Offline scan queue synced when signal returns | P0 | 16 |
| F-106 | Guard roll-number lookup when a phone will not scan | P2 | 16 |

### 6.10 Care, safety and community

| ID | Feature | Pri | Audit § |
|---|---|---|---|
| F-110 | Grievances: private writing, answer thread, escalation to Principal or Chairman | P1 | 14.1 to 14.3 |
| F-111 | Get help now (anti-ragging alert reaching squad phones instantly), squad on-duty, on the way, resolved with record | P0 | 14.4, 14.5 |
| F-112 | Feedback on the Principal's subjects | P2 | 14.11 |
| F-113 | Monthly magazine and editor's desk | P2 | 14.12, 14.13 |
| F-114 | Birthday wishes | P2 | 14.14 |

### 6.11 Notifications and communications

| ID | Feature | Pri |
|---|---|---|
| F-120 | Push pipeline (FCM and APNs) triggered by approvals, circulars, exam schedules, fees, library alerts | P0 |
| F-121 | Lock-screen-safe copy rules: no reasons, marks or medical detail | P0 |
| F-122 | Circulars with live read receipts; remind only those who have not read | P0 |
| F-123 | Event passes: QR for registered events scanned at the door | P2 |

### 6.12 Payments

| ID | Feature | Pri |
|---|---|---|
| F-130 | Payment gateway integration (route confirmed by MREM, open question Q4), receipts from MREM's accounts system | P1 |

### 6.13 Quality and operations

| ID | Feature | Pri |
|---|---|---|
| F-140 | Automated test suites: core rules (attendance, passes, fees, eligibility, exams, clubs, grievances, defaulters) and design system (contrast of every theme) | P0 |
| F-141 | Crash and performance monitoring with no advertising or tracking SDKs; privacy-preserving only | P1 |
| F-142 | Backups, restore drill, data retention policy, access reviews | P1 |
| F-143 | Store release pipeline from MREM's own developer accounts | P1 |

### 6.14 Next releases (P2, rules already specified in the audit)

Daily 5 quiz and leaderboards; bus pass with route strip; backlog notice (counts only, never names); paper-presentation teams; inter-department games and points table; publication rewards flow; certificate preview and verify page; event passes; guard look-up by roll number.

## 7. Key business rules (non-negotiable behaviours)

| Area | Rule |
|---|---|
| Attendance % | attended ÷ held. Approved on-duty counts as present. Cancelled classes are not counted. |
| "Can miss N more" | Largest N that keeps the student at or above the threshold (75% pending MREM confirmation). |
| Half-day count | First period only or every period: a setting MREM confirms; the rule is shown on screen. |
| Correction trail | Changing marked attendance needs a reason, stored with who and when. |
| Gate pass | Goes to the student's mentor; optional HOD second approval for long passes; monthly limit is a setting; note is visible to the mentor only; never printed on the pass. |
| Pass signing | Ed25519, private key on the server only; guards' phones hold the public key; edited or forged codes are refused. |
| Holds | Marked from attendance below the limit or too many absences or lates in the last ten working days. While on hold, exam roster will not mark present and lab sheet takes no present mark. Student, parent and mentor are told. Lifting needs a reason. |
| Clubs | A seat is taken only when the President accepts. Acceptance is final. Times are IST. |
| Eligibility | Checked against department, year, attendance, backlogs and CGPA. A missing figure is named ("Your CGPA hasn't been imported yet"), never guessed. |
| Exams | Seating checks room capacity; rooms and staff checked for overlaps; declaration blocked until every proposed mark change is decided. |
| Letters | Only writer and Principal can open. Every version, decision, decider and time is kept; editing after a decision restarts review. |
| Results | Shown exactly as published. The app never computes marks, SGPA or CGPA. |
| Privacy | Student's introduction stays on the phone. Reflections reach the mentor only if shared that day. Backlog notice shows counts, never names. |

## 8. Non-functional requirements

| Area | Requirement |
|---|---|
| Platforms | Android and iPhone from one React Native / Expo codebase. Android mid-range phones are the reference device. |
| Performance | Today usable within 2 s on warm start on a mid-range Android; scan-to-verdict under 1 s offline. |
| Offline | Passes, ID card and Today open with no signal. Guard verification offline. Queued writes retried and idempotent. |
| Security | Row-level security, closed by default; every privileged action re-checked on the server; signed passes; no secrets on devices; screenshots blocked on Live Pass in production. |
| Privacy | No ads, analytics or tracking SDKs. No sale or sharing of student data. Data hosted in India (Mumbai region). |
| Accessibility | Text to 130%, nine themes tested for contrast, reduced motion, screen-reader labels on all controls. |
| Reliability | Pilot target 99.5% monthly for server; documented backup and restore. |
| Observability | Audit log for every state change; crash reports without personal content. |
| Quality gate | Type check, lint (including check that every internal link opens a real screen), and all automated tests pass on every build. |
| Localisation | English first. Telugu and Hindi as a later release (open question Q7). |

## 9. Relationship to the public website

The website is a separate Next.js project (`website/`). The app and site should share, not duplicate:

| Shared thing | Direction | Notes |
|---|---|---|
| Brand: seal, saffron palette, slogan "We give wings to your dreams" | Both | Seal and tokens already exist in both; the website's `DESIGN.md` records colours sampled from the app |
| App download CTA | Site to stores | Add a "Get the app" link once store listings exist |
| Login menu | Site to app / ERP | `LoginMenu.tsx` currently links to `mremerp.in` (ERP and exam results). Decide in the architecture doc which links stay once the app takes over (Q8) |
| Notices and events | App to site (optional) | Public circulars and events could feed the site's notice strip; private ones never |
| Campus-film assets | Site to app | Launch film and seal come from MREM, approved before launch |

## 10. Risks and open questions

**Risks**

| Risk | Impact | Mitigation |
|---|---|---|
| MREM's data is messy or exported inconsistently | Import fails or wrong numbers on Today | Import centre with row-level reports; pilot on one department first |
| Rules not confirmed by MREM (threshold, chains, fees) | Wrong behaviour on launch | Settings engine; "to be confirmed" states; sign-off checklist per rule before pilot |
| Offline gate scans create duplicates or disputes | Guard log mismatch | Idempotent scan IDs; signed passes with expiry; server reconciliation |
| Push notification leaks sensitive detail on lock screen | Privacy incident | Lock-screen-safe copy rules, tested |
| Scope: 94 screens, 11 roles | Late delivery | Stage by role value; pilot P0 first; P2 explicitly deferred |
| Store publication under MREM's name takes time | Launch slips | Start developer account setup in Sprint 0 |

**Open questions for MREM**

| # | Question |
|---|---|
| Q1 | Which department and term is the pilot? |
| Q2 | Attendance threshold (75%?) and the half-day rule |
| Q3 | Approval chains per request type and the monthly gate-pass limit |
| Q4 | Payment gateway and receipt system for fees |
| Q5 | Source of truth for students, timetable, marks (current ERP exports, formats, cadence) |
| Q6 | Who names the anti-ragging squad and committee, and the answer time for grievances |
| Q7 | Languages beyond English |
| Q8 | What happens to the ERP (`mremerp.in`) links on the website when the app is live |
| Q9 | Data retention periods and who may approve data-protection requests |
| Q10 | Who owns Google Play and Apple developer accounts |

## 11. Success metrics (pilot)

| Metric | Target |
|---|---|
| Pilot students active weekly | ≥ 80% of the pilot department |
| Gate passes issued through the app instead of paper | ≥ 90% |
| Median time from request to mentor decision | Reported against the paper baseline (baseline to be measured in Sprint 0) |
| Circular read rate within 24 hours | ≥ 70% |
| Crash-free sessions | ≥ 99% |
| Forged-pass acceptance | 0 |
| Privacy incidents | 0 |

## 12. Document map

| Doc | Status |
|---|---|
| `docs/PRD.md` | this document |
| `docs/SPRINT-PLAN.md` | drafted with this PRD |
| `docs/UI-FLOW-AUDIT.md` | done: panel map, shared screens, cross-role flows |
| `docs/DATA-FLOW.md` | done: entities, state machines, sequences, access matrix, offline rules |
| `docs/ARCHITECTURE.md` | done: containers, repo layout, client tiers, RLS, signing, import, security, ADRs |
| `docs/UI-UX.md` | done: archetypes, components, wireframes, states, accessibility, copy, test plan |
