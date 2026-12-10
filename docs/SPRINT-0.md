# Sprint 0 Plan: Ground Work

Detailed plan for the first sprint in `SPRINT-PLAN.md`. Sprint 0 ships no features. It removes the biggest unknowns, sets up a repo anyone can build, and gets MREM's answers and data, so Sprint 1 can start without surprises.

**Status.** Draft v0.1, 9 December 2026. Dates are relative (Day 1 to Day 10) until a start date is set.
**Assumptions.** Team of about four (two mobile, one backend, one designer/QA) plus a part-time MREM product owner. Two-week sprint, ten working days. Technology as proposed in `ARCHITECTURE.md`; Sprint 0 either confirms or overturns it.

---

## 1. Goal and exit criteria

**Goal:** by Day 10 we know the stack works for the three riskiest things (offline signed gate pass, relationship-based access, MREM's real data), the empty app builds on CI, and MREM has answered the questions that block design.

**Exit criteria (all must be true)**

| # | Criterion | Evidence |
|---|---|---|
| E1 | Spikes S1 to S4 each have a written result against their pass criteria | `app-mren/docs/spikes/S*.md` |
| E2 | Backend hosting decision made with MREM IT (managed vs self-hosted) | Signed-off ADR A2 |
| E3 | `app-mren/` monorepo builds for Android and iOS on CI; type check, lint, tests run | Green pipeline on `main` |
| E4 | Staging backend exists in the Mumbai region with migrations, seed data, and one passing RLS test | Staging URL, test log |
| E5 | MREM has chosen the pilot department and answered Q1 to Q3 (PRD) | Meeting notes in `docs/decisions/` |
| E6 | Real sample exports received for students, timetable, attendance, fees | Files in secure storage; format notes written |
| E7 | Store developer accounts started under MREM's name | Application receipts |
| E8 | Baseline of the paper process measured | Baseline sheet |
| E9 | Sprint 1 backlog refined and estimated | Board |

If E2 or any spike fails, the sprint is **extended by up to one week** rather than starting Sprint 1 on an unproven base.

## 2. Workstreams

| WS | Name | Lead | Days |
|---|---|---|---|
| A | MREM decisions and data | Product owner + backend | 1–10 |
| B | Repo, CI, tooling | Mobile lead | 1–4 |
| C | Backend foundation | Backend | 2–7 |
| D | Technical spikes | Mobile + backend | 2–8 |
| E | Accounts and compliance | Product owner | 1–10 |
| F | Design groundwork | Designer | 1–10 |
| G | Baseline measurement | Designer/QA + product owner | 3–9 |

## 3. Workstream A: MREM decisions and data

### A1. Kick-off workshop with MREM (Day 1, 2 hours)

Attendees: Principal or delegate, an HOD, Administration superintendent, Examination Branch, IT contact, a mentor, the guard supervisor.

Agenda and decisions needed:

| # | Item | Decision | Doc ref |
|---|---|---|---|
| 1 | Pilot department and term | Name one | PRD Q1 |
| 2 | Attendance threshold and half-day rule | Value or "to be confirmed" with date | PRD Q2 |
| 3 | Approval chains per request type, monthly pass limit | Table of who approves what | PRD Q3 |
| 4 | Hosting: managed Supabase in Mumbai acceptable? | Yes/No, constraints | ARCH AQ1 |
| 5 | Data source of truth and export cadence | Who exports, how often, which files | PRD Q5, DATA Q-D1 to Q-D4 |
| 6 | Who owns store accounts and holds the signing key (two named people) | Names | ARCH AQ4, PRD Q10 |
| 7 | Anti-ragging squad and committee: who, contact numbers | List or date it will be provided | PRD Q6 |
| 8 | Password reset and parent code delivery (SMS, email, office) | Method | ARCH AQ3 |
| 9 | Minimum supported phones (Android and iOS versions) | Floor | ARCH AQ7 |
| 10 | Payment gateway and accounts system in use | Names, contacts | PRD Q4, ARCH AQ2 |

Output: a one-page decision record in `docs/decisions/0001-kickoff.md` with owner and date for every item left open.

### A2. Data request (send Day 1, receive by Day 6)

Ask MREM for sample files. Use **anonymised or small** samples where possible; real personal data goes only to the backend lead, stored encrypted, never in the repository or chat.

| File | Why | Minimum sample |
|---|---|---|
| Student list for the pilot department | Import schema, roll-number format, sections | 100 rows, any year |
| Staff list | Employee ID format, departments, roles | All pilot staff |
| Section and subject list | Offerings, teachers | Pilot department |
| Timetable (the Excel the department keeps) | Parse variety, merged cells, labs | One section, one semester |
| Attendance history | Import and rule parity | One section, one month |
| Fee records | Item structure, due dates | 50 rows |
| Marks / results file | Format Exam Branch publishes | One exam |
| Mentor assignments | MentorLink import | Pilot department |
| Library catalogue sample | Later import | 100 titles |

Deliverable by Day 8: `app-mren/docs/data-notes.md` describing each file's columns, quirks, forbidden columns present, and proposed import mapping. **No personal data in this file.**

### A3. Standing rule

Forbidden columns (caste, religion, Aadhaar, income, category) are dropped at the first touch. If a received file contains them, the backend lead removes those columns before the file is shared inside the team.

## 4. Workstream B: Repository, CI, tooling (Days 1–4)

| # | Task | Done when |
|---|---|---|
| B1 | Create workspace in `app-mren/` per `ARCHITECTURE.md` §4 (apps/mobile, apps/admin, packages/core, api, ui, offline, config, backend) | `npm install` works from root |
| B2 | Language and style baseline: TypeScript strict, ESLint, formatter, commit hooks | Lint passes on empty workspaces |
| B3 | Expo app skeleton with role route groups (empty), development build config | App launches on a physical Android phone |
| B4 | Internal-link check: lint rule that every route link resolves to a real screen (from the PDF's quality gate) | Fails on a deliberate broken link in a test |
| B5 | Test runners: unit (`core`, `ui`), component, database tests | One passing test in each |
| B6 | CI pipeline: type check, lint, tests, build Android and iOS (cloud build), report bundle size | Green on a pull request |
| B7 | Branch protection on `main`; PR template with the definition of done | Settings applied |
| B8 | Secrets policy and `.env.example`; secret scan in CI | Scan runs and catches a planted test secret |
| B9 | Decision records folder and template (`docs/decisions/`) | First record merged |

The website in `website/` is **not** in the app pipeline; it keeps its own scripts.

## 5. Workstream C: Backend foundation (Days 2–7)

| # | Task | Done when |
|---|---|---|
| C1 | Create staging project in Mumbai (ap-south-1); record region and plan | Console shows region |
| C2 | Migrations tooling and first migration: person, account, role_grant, capability, department, section, enrolment, mentor_link, parent_link, audit_log, setting | Applies cleanly to empty database; rollback script written |
| C3 | RLS helpers: `is_self`, `is_mentor_of`, `is_ward_of`, `in_scope`, `is_party` as security-definer functions with indexes | Unit tests pass |
| C4 | Fixture world: 2 departments, 3 sections, 12 staff, 60 students, mentors, parents, 1 guard (fictional) | Seed script is repeatable |
| C5 | RLS test harness: sign in as each role, assert row counts for the first four tables | CI runs them; one deliberately wrong policy makes CI fail |
| C6 | Custom sign-in by roll number, employee ID and parent code mapped to platform auth | A test student and staff sign in on staging |
| C7 | Append-only guarantee on audit_log (insert-only policy) | Update attempt is refused in a test |
| C8 | Secret store set up; test secret retrievable from a function | Function returns a hash of the secret, never the secret |
| C9 | Backup enabled and restore tried once on staging | Restore log |
| C10 | Environment separation: separate projects (dev, staging); production placeholder not created yet | Config documented |

## 6. Workstream D: Technical spikes

Each spike is time-boxed. If the box ends without a pass, record what was learned and the fallback chosen. Results go in `app-mren/docs/spikes/Sx-name.md` using the template at the end of this section.

### S1. Offline signature verification speed (Days 2–3, 1 person-day)

| | |
|---|---|
| **Question** | Can a phone verify an Ed25519-signed pass in pure JavaScript fast enough on the lowest supported Android device? |
| **Method** | Generate keypair; sign 1,000 sample payloads (about 200 to 300 bytes) in a script; verify on three phones (low-end, mid-range reference, one iPhone) using candidate libraries; measure cold and warm time; measure effect while the camera preview is running |
| **Pass** | p95 under 50 ms warm, under 150 ms cold, no dropped camera frames visible |
| **Fallback** | Native verifier module via config plugin; or move to a platform keystore API |
| **Output** | Table of library × device × time; chosen library |

### S2. QR payload size and scan reliability (Days 3–5, 2 person-days)

| | |
|---|---|
| **Question** | What pass format can a guard's phone scan reliably from a student's phone under gate conditions? |
| **Method** | Define compact payload (version, pass id, person id, valid window, code, nonce, key id) → sign → encode (base64url / base45) → render QR at three error-correction levels; scan with 3 guard-phone models against 3 student-phone screens at 3 brightness levels, in sun, shade and dusk; 20 scans per combination; record success rate and time |
| **Pass** | At least 98% first-try success within 1 s at arm's length in shade, 95% in direct sun with raised brightness |
| **Fallback** | Shorter payload (server lookup by short id when online, signature check when offline), lower error correction, bigger QR, or add the roll-number look-up screen earlier (F-106) |
| **Output** | Payload spec v1 (bytes budget), recommended QR settings, scan success table |

### S3. Row-level security design and performance (Days 3–6, 3 person-days)

| | |
|---|---|
| **Question** | Do the helper-function policies give correct answers for the access matrix and stay fast at realistic size? |
| **Method** | Load the fixture world scaled up to 5,000 students, 300 staff, 2 million attendance rows; implement policies for person, attendance_mark, request, request_step; run the same ten queries as each role; compare to expected counts; run `EXPLAIN` on each; measure p95 under 20 concurrent sessions |
| **Pass** | 100% correct row counts for all role × table pairs tested; p95 under 150 ms for Today queries; no sequential scans on the hot indexes |
| **Fallback** | Materialise relationship sets per session, denormalise scope columns (department_id on rows), or move scoped reads into server functions |
| **Output** | Policy patterns that work, index list, query plans |

### S4. Native capabilities in an Expo development build (Days 4–6, 2 person-days)

| | |
|---|---|
| **Question** | Can one Expo development build give us: camera barcode scan, secure storage, screen brightness control, screenshot blocking, keep-awake, push notifications, and a durable SQLite queue? |
| **Method** | Small prototype screen per capability on Android (low and mid range) and iOS; test app kill, reboot, airplane mode; scan queue survives force-stop and OS memory kill; screenshot attempt on Live Pass; brightness restore on close |
| **Pass** | Every capability works on both platforms; queue loses no items across 50 forced kills |
| **Fallback** | Small custom native module for the failing item; or accept a documented limitation (e.g. screenshot block Android only, iOS shows the dim-on-capture mitigation) |
| **Output** | Capability matrix, module list, any config-plugin needs |

### S5. Push delivery reality check (Days 5–7, 1 person-day)

| | |
|---|---|
| **Question** | Do push notifications arrive promptly on typical student phones with power saving on? |
| **Method** | Register 6 phones across makes; send 20 messages each at normal and high priority over two days, screen off, power-saver on; record delay; test the high-priority channel for the safety alert |
| **Pass** | Median delay under 10 s normal; under 5 s high priority; no more than 5% missed after the app has been opened that day |
| **Fallback** | In-app badge counts and refresh on open; instruct on battery-optimisation exemptions for the safety channel; SMS fallback for anti-ragging (needs MREM decision) |
| **Output** | Delivery table, setup guidance for students |

### S6. Import parsing of real MREM files (Days 6–8, 2 person-days)

| | |
|---|---|
| **Question** | Can we parse the actual Excel files without manual cleaning, and what rules are needed? |
| **Method** | Parse each sample file with the candidate library; list quirks (merged cells, multi-row headers, trailing spaces, date formats, Telugu text, duplicate keys); write draft Zod schemas; run validation; produce an error report |
| **Pass** | Timetable, students and attendance parse with a documented, deterministic mapping; errors are reported with row and column |
| **Fallback** | Provide MREM with a cleaned template to fill; or a pre-processing script |
| **Output** | `data-notes.md`, draft schemas in `packages/core`, error-report mock |

### S7. Sign-in by roll number and parent code (Days 6–7, 1 person-day)

| | |
|---|---|
| **Question** | Can the managed auth be used with roll number and employee ID as the login name, with rate limiting and lockout, and with parent codes? |
| **Method** | Map IDs to internal auth identities; implement login function; test lockout, reset by office, parent code expiry |
| **Pass** | All three login kinds work on staging; 5 failed tries lock for the configured time; reset flow documented |
| **Fallback** | Custom token service issuing signed JWTs the database trusts |
| **Output** | Auth design note, test log |

### Spike template

```
# Sx: Title
Date · Who · Time spent
Question
Method (what was actually done)
Results (numbers, devices, library versions)
Pass criteria met? Yes / No / Partly
Decision and fallback if any
Impact on ARCHITECTURE.md (which ADR changes)
Follow-ups for Sprint 1
```

## 7. Workstream E: Accounts and compliance (Days 1–10)

| # | Task | Owner | Done when |
|---|---|---|---|
| E1 | Apple Developer Program enrolment for MREM (organisation enrolment needs a D-U-N-S number and a legal entity check, which can take days to weeks) | Product owner | Application submitted; D-U-N-S status known |
| E2 | Google Play Console account for MREM (organisation account verification) | Product owner | Submitted |
| E3 | Cloud build and push accounts under a shared team mailbox, not a personal one | Mobile lead | Created; access list recorded |
| E4 | Domain and email for support and store listings | Product owner | Decided |
| E5 | Privacy policy outline and data-protection owner named | Product owner + MREM legal | Outline reviewed |
| E6 | Two signing-key custodians named; key ceremony procedure drafted (do not generate the production key yet) | Product owner + backend | Procedure document |
| E7 | Test devices acquired or borrowed (below) | Mobile lead | Devices on desk |

**Test device list (minimum):** one low-end Android (about 3 GB RAM, older version near the supported floor), one mid-range Android (the reference), one recent Android, one iPhone, one older iPhone if the support floor allows. Plus one device with aggressive battery saving.

## 8. Workstream F: Design groundwork (Days 1–10)

| # | Task | Done when |
|---|---|---|
| F1 | Port the Rays theme tokens and the nine-theme list into a token file (colours, type, spacing) | Tokens committed in `packages/ui` |
| F2 | Contrast test script across theme × mode × accent | Runs in CI; failing combinations listed |
| F3 | Component sheet for the first ten components (StatusChip, RouteLine, Card, ActionBar, ConfirmSheet, EmptyState, OfflineBanner, UnsetValue, PersonRow, BadgeCount) in grayscale with states | Reviewed with the team |
| F4 | Low-fi wireframes for Sprint 1 and 2 screens: sign-in, role shells, student Today, Timetable | Reviewed with 3 students |
| F5 | Run usability test T1 (first-time orientation) on the **pitch build** as a baseline | Times recorded |
| F6 | Asset request to MREM: seal in vector, approved launch film, brand colours, photos | Request sent |

## 9. Workstream G: Baseline measurement (Days 3–9)

To be able to claim improvement later (PRD §11).

| Measure | Method | Sample |
|---|---|---|
| Time from gate pass request to decision (paper/WhatsApp) | Ask mentors and guard for last 10 passes; observe a day at the gate | 10 passes, 1 day observation |
| Gate throughput at peak | Count students passing in the 15 busiest minutes | 2 observation sessions |
| Attendance marking time per period (paper) | Time 5 teachers | 5 periods |
| Circular reach | Ask 20 students how they last learned of a notice and how long it took | 20 students |
| Certificate request turnaround | Administration records for the last month | Last 20 |
| Signal at the gate and in classrooms | Test 4G and Wi-Fi at gate, two classrooms, library, hostel | One walk-through |

Output: `docs/baseline.md` with numbers and how each was taken.

## 10. Day-by-day schedule

| Day | A MREM | B Repo | C Backend | D Spikes | E/F/G |
|---|---|---|---|---|---|
| 1 | Workshop; send data request | B1 workspace | | | E1–E3 start; F1 tokens |
| 2 | Write decision record | B2, B3 | C1 project, C2 start | S1 start | |
| 3 | | B4, B5 | C2 done, C3 | S1 done; S2 start | G start |
| 4 | | B6 CI | C4 fixtures | S2; S3 start; S4 start | F2 |
| 5 | Mid-sprint check-in with MREM | B7, B8 | C5 harness | S2 done; S4; S3; S5 start | F3 |
| 6 | Data files due | B9 | C6 login | S3 done; S4 done; S6 start; S7 start | G |
| 7 | | | C7, C8, C9 | S5 done; S7 done; S6 | F4 |
| 8 | data-notes.md due | | C10 | S6 done | F5; G |
| 9 | | CI polish | RLS tests expanded | Spike write-ups | G done; F6 |
| 10 | Review with MREM | Retro | Hand-off notes | Final decisions on ADRs | Sprint 1 backlog |

Mid-sprint check (Day 5): if S1 or S2 are failing, start the fallback in parallel at once; if the hosting decision is still open, escalate.

## 11. Deliverables

| Deliverable | Location |
|---|---|
| Decision records | `docs/decisions/0001-kickoff.md` and following |
| Spike reports S1 to S7 | `app-mren/docs/spikes/` |
| Updated ARCHITECTURE decisions | `docs/ARCHITECTURE.md` (ADR status and any changes) |
| Data notes | `app-mren/docs/data-notes.md` (no personal data) |
| Baseline | `docs/baseline.md` |
| Workspace, CI, staging backend | `app-mren/`, CI service, staging project |
| Token file and component sheet | `app-mren/packages/ui`, design files |
| Sprint 1 board | Issue tracker |
| Sprint 0 review slide | One page for MREM: what we learned, what changed, what's next |

## 12. Risks specific to Sprint 0

| Risk | Likelihood | Impact | Response |
|---|---|---|---|
| MREM cannot attend the workshop on Day 1 | Medium | Blocks A | Book now; if slip, send decision form by message and hold a 30-minute call |
| Data files arrive late or in awkward formats | High | S6, C4 | Build on fixtures; ask for a smaller sample first |
| Apple organisation enrolment slow | High | Launch | Start on Day 1; ship to test phones through TestFlight under a team account meanwhile (decision with MREM) |
| Managed hosting rejected | Medium | Re-plan C | Switch to self-hosted plan on Day 3; extend sprint |
| S1 or S2 fail | Medium | Gate flow redesign | Fallbacks listed; Sprint 5 risk noted |
| Real personal data leaks into repo or chat | Low | Severe | A3 rule, secret scan, anonymised samples only |
| Single person is key for the backend | Medium | Delay | Pair on C2–C5; document everything |
| Test phones unavailable | Medium | S1, S2, S5 weaker | Borrow from staff and students; note device models |

## 13. Definition of done for Sprint 0

- Every task above is either done or has a written reason and a new owner and date.
- Every spike has its report and its effect on `ARCHITECTURE.md` recorded.
- Decisions made with MREM are written down and dated, not left in chat.
- No secret, key or personal data in the repository.
- The Sprint 1 plan is updated for anything learned.

## 14. Sprint 0 review agenda (Day 10, 45 minutes, with MREM)

1. What we set out to learn and what we found (spike results in one table).
2. Decisions made and decisions still open, with owners.
3. Baseline numbers.
4. Demo: staging sign-in on a real phone; a student and a staff account land on empty role shells.
5. Updated plan: any change to the pilot date.
6. Asks for the next two weeks (files, approvals, people).

## 15. Hand-off to Sprint 1

Sprint 1 starts with these already true: stack confirmed; repo and CI working; staging backend with auth and the first migration; RLS helper pattern proven; first wireframes tested; MREM decisions recorded. The first Sprint 1 task is the full database schema v1 using the S3 policy patterns.
