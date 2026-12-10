# MREM Campus App: Sprint Plan

Companion to `PRD.md`. Feature IDs (F-xx) match the PRD feature list. Ordered from the simplest foundations to the most complex, risk-heavy work.

## Assumptions (change any of these and the dates move)

- Team of about four: two mobile engineers, one backend engineer, one designer/QA. Part-time MREM product owner.
- Two-week sprints. Sprint 0 starts after the PRD and `ARCHITECTURE.md` are agreed.
- Stack from the audit: React Native + Expo (one codebase), Supabase (PostgreSQL, auth, storage, functions) in Mumbai. `ARCHITECTURE.md` confirms or changes this.
- The pitch build and the audit PDF are the behaviour spec. Screens are rebuilt in `app-mren/`, not copied blind.
- Estimates are story-point guesses, not commitments. Re-estimate at the start of each sprint.

## Overview

| Phase | Sprints | Weeks | Outcome |
|---|---|---|---|
| A. Foundation | 0 to 2 | 1 to 6 | Server, auth, design system, import, first real screens |
| B. Pilot core | 3 to 8 | 7 to 18 | Everything the pilot department needs |
| **Pilot release** | after 8 | ~ week 20 | One department, one term, live |
| C. Academics | 9 to 11 | 19 to 24 | Attendance marking, exams, parents, HOD and Principal views |
| D. Campus and care | 12 to 13 | 25 to 28 | Library, T&P, clubs, grievances, community |
| E. Launch | 14 to 15 | 29 to 32 | Hardening, store release, full switch-over |
| F. Next releases | 16+ | 33+ | The P2 list |

## Level 1: Basic (foundations)

### Sprint 0: Ground work (weeks 1 to 2). Detailed plan: `SPRINT-0.md`
**Goal:** a repo anyone can build, and answers to the questions that block everything.

| Work | Feature / ref |
|---|---|
| Confirm architecture, stack, environments (dev, staging, prod) | ARCHITECTURE.md |
| Monorepo layout in `app-mren/`, TypeScript, lint, CI running type check and tests | F-140 |
| Supabase projects (Mumbai), secrets handling, backups on | F-142 |
| Start MREM-owned Google Play and Apple developer accounts | F-143, Q10 |
| Obtain real sample exports (students, timetable, attendance, fees) | Q5 |
| Workshop with MREM: close Q1 to Q4 | PRD §10 |
| Baseline measurement of paper process (gate-pass and approval times) | PRD §11 |

**Done when:** empty app builds on CI for Android and iOS; sample data in hand; Q1 to Q3 answered.

### Sprint 1: Identity and design system (weeks 3 to 4)
**Goal:** a person can sign in and see the right empty shell.

| Work | Feature |
|---|---|
| Database schema v1: people, roles, sections, subjects, enrolments | F-12 |
| Auth: roll number, employee ID, parent code; session, reset | F-01 |
| Role router and the 11 tab bars (empty screens) | F-02 |
| Design tokens, nine themes, text scaling, contrast tests | F-07, F-140 |
| Shared components: cards, lists, status chips, empty states, route/progress line | F-02 |
| Row-level security baseline, closed by default, with a per-role allow/refuse test harness | F-14 |
| Audit log table and write helper | F-13 |

**Done when:** 11 demo accounts sign in on staging and land on the correct shell; RLS tests run in CI.

### Sprint 2: Data in, first real screens (weeks 5 to 6)
**Goal:** MREM's real data shows up on a student's phone.

| Work | Feature |
|---|---|
| Import centre v1 (students, sections, timetable) with row validation report | F-10, F-11 |
| Admin console (web) for import and settings v1 | F-15 |
| Settings engine with "to be confirmed" states | F-09 |
| Student: Timetable by day, NOW marker, substitutions | F-20 |
| Student: Today v1 (class now/next, timetable strip, pull to refresh) | F-04 |
| Student: Me screen and ID card (static, then server-signed) | F-30 |
| Offline cache for Today and ID | F-06 |

**Done when:** a student from the pilot department signs in and sees their real timetable, offline too.

## Level 2: Core (pilot)

### Sprint 3: Attendance, read side (weeks 7 to 8)
| Work | Feature |
|---|---|
| Attendance import (history) and storage with correction trail | F-10, F-61 (data model) |
| Student attendance: overall, by subject weakest first, "can miss N more", per-class strip | F-21 |
| Rules unit-tested against the audit's definitions (on-duty present, cancelled excluded) | F-140 |
| Today attendance card | F-04 |
| Faculty: Today and a basic mark-attendance screen behind a flag (data entry, not yet pilot-critical) | F-61 |

**Done when:** numbers on screen match a hand-checked sample of ten students.

### Sprint 4: The request engine (weeks 9 to 10)
**Goal:** one reusable workflow for every request type.

| Work | Feature |
|---|---|
| Generic request model: type, route steps, status, decisions, notes, history | F-23 |
| Configurable approval chains from settings | F-09, F-60 |
| Student Requests hub: tiles, filters, progress line, cancel | F-23 |
| Gate pass request form (duration, reason, private note, pass code) | F-24 |
| Leave and on-duty with photo attachment (private storage) | F-26 |
| Faculty Approvals inbox: approve, decline, note; HOD second step | F-60 |

**Done when:** a student asks, the mentor decides, the student sees each step; chain changes without a code release.

### Sprint 5: Signed passes and the gate (weeks 11 to 12) **[highest-risk sprint]**
| Work | Feature |
|---|---|
| Server signing service (Ed25519), key custody, rotation plan | F-25 |
| Live Pass screen: signed QR, clock, moving light, brightness, screenshot block | F-25 |
| Guard app: Scan, Log, Me; on-device verification with public key; forged and edited codes refused | F-103, F-104 |
| Offline scan queue with idempotent IDs and sync | F-105 |
| Out-now list and reconciliation | F-104 |
| Security review of the pass flow; replay and expiry tests | F-140 |

**Done when:** a pass scans in under a second with airplane mode on; a tampered code is refused; two phones scanning the same pass reconcile to one entry.

### Sprint 6: Notices and notifications (weeks 13 to 14)
| Work | Feature |
|---|---|
| Circulars: compose (faculty/HOD/Principal/Admin), full view, attachments | F-29 |
| Live read receipts and "remind only those who have not read" | F-122 |
| Events calendar | F-29 |
| Push pipeline (FCM, APNs), per-event templates | F-120 |
| Lock-screen-safe wording rules with tests for every template | F-121 |
| Notification centre (bell) and quiet hours | F-05 |

**Done when:** an approval or circular reaches a locked phone in seconds with no private detail on the lock screen.

### Sprint 7: Certificates, no-dues and appointments (weeks 15 to 16)
| Work | Feature |
|---|---|
| Certificate request and Administration queue | F-27, F-80 |
| Certificate template and QR; public verify page (basic) | F-27 |
| No-dues clearance across Accounts, Hostel and Transport (clear or block with remark) | F-81 |
| Appointment booking and meetings basics | F-28, F-62 |
| Today: requests in motion, week's events | F-04 |

**Done when:** a certificate is requested, issued and verified by scanning its QR.

### Sprint 8: Safety, polish and pilot readiness (weeks 17 to 18)
| Work | Feature |
|---|---|
| Get help now and anti-ragging squad: instant alert, on duty, on the way, resolved, history | F-111 |
| Fees view (read-only, import) as pilot stopgap | F-31 (part) |
| Accessibility pass on all pilot screens (screen reader, 130% text) | F-07 |
| Performance pass on a mid-range Android | PRD §8 |
| Pilot training material, in-app help, support process | none |
| Pilot go/no-go review against PRD §11 and the open-question list | PRD §10 |

**Pilot release (about week 20):** one department, one term. Staged: faculty and guard first, then students.

## Level 3: Academics

### Sprint 9: Attendance marking and department views (weeks 19 to 20, overlaps pilot)
| Work | Feature |
|---|---|
| Faculty mark attendance (default present; A / L / OD; save; correction with reason) | F-61 |
| HOD department attendance by section, before and after lunch | F-70 |
| Absent today and follow-ups | F-70 |
| Defaulters and holds; banners on student and parent Today | F-71, F-54 |

### Sprint 10: Exams and marks (weeks 21 to 22)
| Work | Feature |
|---|---|
| Exam planning: draft, publish, revise, cancel with reason | F-90 |
| Seating with capacity and overlap checks, invigilators and squads | F-91 |
| Exam attendance, conducted, result entry, moderation, declare | F-92 |
| Student hall ticket and "my exams", result view exactly as published | F-22, F-35 |
| Class tests (faculty build, student take) | F-63, F-35 |

### Sprint 11: Parents and leadership (weeks 23 to 24)
| Work | Feature |
|---|---|
| Parent role: code sign-in, multi-ward Today, meetings, notices, consent for visits | F-50, F-51, F-53 |
| Fees with payment gateway and receipts | F-31, F-52, F-130 |
| Principal: institute attendance, letters for decision, Best Student publishing | F-73, F-74, F-76 |
| Letters to the Principal with versions and decisions | F-73 |
| Chairman insights (read-only) | F-77 |

## Level 4: Campus and community

### Sprint 12: Library, placement, final clearance (weeks 25 to 26)
| Work | Feature |
|---|---|
| Library desk: entry/exit by ID QR, issue/return, catalogue, shelf lookup | F-100 |
| Visit requirements, library no-dues, new arrivals, outdated stock | F-101 |
| Training and Placement: opportunities, eligibility engine with reasons, registrations, no-dues | F-102, F-38 |
| Final no-dues by Examination Branch; certificate fees and timing | F-93 |

### Sprint 13: Clubs, grievances, community (weeks 27 to 28)
| Work | Feature |
|---|---|
| Clubs browse and apply; President tools; Administration appoints | F-36, F-37, F-84 |
| Grievances: write, thread, escalation | F-110 |
| Campus news write and review | F-39, F-82 |
| Hall of Fame, teaching feedback, campus life, reflections (private by default) | F-32, F-33, F-34, F-64 |
| Thought of the day, notices by Administration | F-83 |

## Level 5: Launch

### Sprint 14: Hardening (weeks 29 to 30)
| Work | Feature |
|---|---|
| Full RLS test matrix review: every table, every role, allow and refuse | F-14 |
| Load test for peak (morning attendance, gate rush) | PRD §8 |
| Backup and restore drill; retention policy applied | F-142 |
| Crash and performance monitoring without tracking SDKs | F-141 |
| Third-party security review (penetration test of auth and pass signing) | F-103 |
| Launch film and seal scene with MREM-approved assets | F-03 |

### Sprint 15: Store release and switch-over (weeks 31 to 32)
| Work | Feature |
|---|---|
| Store listings, privacy policy, data-safety forms under MREM's accounts | F-143 |
| Staged rollout by department; full import for the new academic year | F-10 |
| Remove View-as from store builds | F-08 |
| Website: add "Get the app" CTA; decide ERP link changes | PRD §9, Q8 |
| Hypercare: daily triage for two weeks | none |

## Level 6: Next releases (Sprint 16 onward, one theme each)

1. Event passes and certificate preview/verify (F-123; completes the set started in Sprint 7)
2. Guard look-up by roll number (F-106)
3. Daily 5 quiz and leaderboards
4. Bus pass with route strip
5. Backlog notice (counts only)
6. Paper-presentation teams, publication rewards
7. Inter-department games and points table
8. Magazine, birthday wishes, feedback on the Principal's subjects (F-112 to F-114)
9. Telugu and Hindi (Q7)

## Dependencies and critical path

```
Sprint 0 decisions ──► Sprint 1 identity ──► Sprint 2 import ──► Sprint 3 attendance
                                              │                        │
                                              └──► Sprint 4 requests ──┴──► Sprint 5 signed passes ──► Sprint 6 notifications ──► Sprint 8 ──► PILOT
```

The pilot is blocked by, in order: MREM data exports (Q5), the approval chains (Q3), the signing service, and push notifications. Anything after Sprint 8 can slip without delaying the pilot.

## Sprint ritual

- Planning: pick whole features, not screens. Each feature's acceptance criteria point at its Audit § in the PDF.
- Definition of done: type check, lint, automated tests, RLS allow/refuse tests for any new table, accessibility check, a real-data check where an import exists, audit log written.
- Demo: on a real Android phone, on staging, with MREM present from Sprint 2 on.
- Retro, plus an updated risk and open-question list in `PRD.md` §10.
