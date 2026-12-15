# MREM Campus App: Backend Status Report

**Date:** 15 December 2026
**Overall:** The database for the main features is built and tested on a local PostgreSQL. The server has routes for sign-in, timetable, ID card, settings and import only. Nothing is hosted yet.

## 1. Status at a glance

The demo app (APK v0.1.4) makes no server calls; it runs on sample data inside the phone. The tables below were designed from its screens and the product audit.

| Feature | Tables | Database | Server routes |
|---|---|---|---|
| Sign-in, roles, lockout, password reset, parent codes | `person`, `role_grant`, `private.account`, `private.session` | Done | Done |
| Student and staff details | `student_profile`, `student_contact`, `guardian`, `staff_profile` | Done | Not started |
| Timetable | `period`, `period_change` | Done | Reading done; substitutes and cancellations not started |
| Attendance | `attendance_session`, `attendance_mark`, `attendance_edit` | Done | Not started |
| Holds on defaulters | `hold` | Done; exams and labs do not check it yet | Not started |
| Gate pass, leave, on duty, certificates | `request`, `request_step`, `request_note`, `approval_chain` | Done | Not started |
| Pass and gate log | `pass`, `gate_scan`, `signing_key` | Done | Not started |
| Anti-ragging: get help now, written complaints, squad | `duty`, `safety_alert`, `ragging_complaint`, `complaint_writer` and their steps | Done | Not started |
| Grievances to the Principal or the Chairman | `grievance`, `grievance_step` | Done | Not started |
| Notices, calendar, notifications | `circular`, `circular_receipt`, `calendar_event`, `notification` | Done | Not started |
| Admin: import, settings, audit log | `import_batch`, `setting`, `audit_log` | Done | Done; the dashboard figures are not started |
| Fees, exams, library, placements, clubs, appointments | none yet | Not started | Not started |

Rules the database enforces itself, whatever the server or app does:

- Every table has row-level security, tested for all eleven roles in `backend/db/tests/`.
- Nobody writes to requests, passes, attendance or complaints directly. Each change goes through a function that checks who is asking and writes the audit log.
- A student's phone number, address and guardians are visible to the student, their parent, their mentor and the office only.
- An anonymous ragging complaint never shows its writer to the committee, the Principal or the office. Whoever administers the database server could still look it up.
- The office's audit log leaves out anti-ragging and grievance entries.
- Importing a new timetable never changes or removes past attendance.

## 2. System overview

```mermaid
flowchart TB
  APP["Mobile app<br/>React Native + Expo"]
  ADM["Admin console<br/>web"]
  subgraph BE["Backend: Supabase, Mumbai"]
    AUTH["Auth"]
    DB[("PostgreSQL<br/>row-level security")]
    FN["Server functions"]
    RT["Realtime"]
    ST["Private file storage"]
  end
  PUSH["FCM / APNs"]
  PAY["Payment gateway<br/>not yet chosen"]
  ACC["MREM accounts system"]

  APP --> AUTH
  APP <--> DB
  APP --> ST
  RT --> APP
  ADM <--> DB
  ADM --> FN
  FN <--> DB
  FN --> PUSH --> APP
  APP --> PAY --> FN
  FN <--> ACC
```

## 3. Components

| Component | Job | Planned location |
|---|---|---|
| PostgreSQL | System of record, access rules, audit | `app-mren/backend/db` |
| Auth | Sign-in, sessions, password reset | managed |
| Server functions | Signing, import, notifications, payments, jobs | `app-mren/backend/functions` |
| Realtime | Attendance, request status, anti-ragging alerts | managed |
| File storage | Leave photos, attachments, certificates | managed |
| Rules package | Attendance %, holds, eligibility, pass checks | `app-mren/packages/core` |

## 4. Access control

```mermaid
flowchart LR
  JWT["Session token<br/>user + active role"] --> POL["RLS policy"]
  POL --> H["Helpers:<br/>self, mentor of, ward of,<br/>in scope, party to request"]
  H --> REL[("Relationship tables")]
  POL --> ROWS[("Allowed rows only")]
```

## 5. Server functions

| Function | Does | Sprint |
|---|---|---|
| `account_provision` | Creates accounts, issues parent codes | 1 to 2 |
| `import_commit` | Writes approved spreadsheet imports | 2 |
| `issue_pass` | Signs approved gate pass | 5 |
| `issue_id_card` | Signs daily ID | 2 static, signed later |
| `verify_scan_sync` | Merges guard's offline scans | 5 |
| `notify_fanout` | Builds notifications with lock-screen-safe text | 6 |
| `push_dispatch` | Sends push with retry and quiet hours | 6 |
| `payment_webhook` | Confirms payments | 11 |
| `scheduled_jobs` | Expiry, deadlines, daily tasks | as features land |

## 6. Key flow: gate pass

```mermaid
sequenceDiagram
  participant S as Student
  participant DB as Database
  participant M as Approver
  participant F as issue_pass
  participant G as Guard phone
  S->>DB: Request gate pass
  DB->>M: Awaiting approval
  M->>DB: Approve (final step)
  DB->>F: Approved event
  F->>DB: Signed pass
  DB->>S: QR code
  S->>G: Show QR
  G->>G: Verify signature offline
  G-->>DB: Sync scan when online
```

## 7. Build timeline

```mermaid
flowchart LR
  S0["S0<br/>Spikes + decisions"] --> S1["S1<br/>Auth + schema + RLS"]
  S1 --> S2["S2<br/>Import"]
  S2 --> S3["S3<br/>Attendance"]
  S3 --> S4["S4<br/>Requests"]
  S4 --> S5["S5<br/>Signed passes"]
  S5 --> S6["S6<br/>Notifications"]
  S6 --> S8["S7 to S8<br/>Certificates, safety"]
  S8 --> P(["Pilot, about week 20"])
```

## 8. Blockers and open questions

| Item | Blocks | Needed by |
|---|---|---|
| Does MREM IT accept managed Supabase in Mumbai, or need self-hosting? | Whole backend | Sprint 0 |
| Who holds signing key and store accounts (two people)? | Pass signing, release | Sprint 0 |
| Real sample exports from MREM | Import service | Sprint 0 |
| SMS or email for password reset and parent codes? | Auth | Sprint 1 |
| Payment gateway and accounts system | Payments | Sprint 4 design, Sprint 11 build |

## 9. Top risks

| Risk | Mitigation |
|---|---|
| Hosting rejected by MREM IT | Self-hosted PostgreSQL fallback; confirm early |
| Access rules slow or wrong | Test every role against every table; spike S3 |
| Signature check slow on cheap phones | Spike S1; native fallback |
| Push missed on battery-saver phones | Show counts in app; spike S5 |

## 10. Comparisons

### 10.1 Pitch build vs real backend

| Topic | Pitch build (today) | Real backend (planned) |
|---|---|---|
| Data | Fake, stored on the phone | PostgreSQL in Mumbai |
| Server | None | Supabase |
| Where MREM's data comes from | Made-up samples | Excel / CSV import |
| Access control | Not enforced by a server | Row-level security per role |
| Build status | Exists as a demo | Database built for the main features; see section 1 |

### 10.2 Hosting: managed vs self-hosted

| Point | Managed Supabase (proposed) | Self-hosted PostgreSQL + API (fallback) |
|---|---|---|
| Setup effort | Low | High: API server (NestJS or Fastify) to build |
| Day-to-day operations | Mostly handled by vendor | Team or MREM IT runs servers, backups, patches |
| Control over hosting | Limited to vendor regions, Mumbai chosen | Full |
| Lock-in | Moderate; data and SQL stay portable | Low |
| When to pick | Small team, MREM IT accepts it | MREM IT policy or data residency rules it out |

### 10.3 Design choices vs alternatives

| Decision | Chosen | Alternative | Why chosen |
|---|---|---|---|
| Server style | Managed backend + few functions | Custom API server | Less to build and run |
| Scale | Simple, auditable | Microservices, event streaming | Only a few thousand users |
| Access control | Database row-level security | Checks only in app code | Holds even if the app has a bug |
| Pass signing | Ed25519 | HMAC | No shared secret on guard phones |
| Notifications | Transactional outbox | Send right after saving | No lost or false notifications |
| Offline writes | One outbox queue | Separate queue per feature | One retry and sync logic |
| Payments | Provider interface | Hard-wired gateway | Gateway not chosen yet |
| Admin console | Separate web app | Inside public website | Public site stays public |

## 11. Next steps

1. Serve the routes in `packages/api/src/contract.ts` for the features marked "Not started" in section 1.
2. Extend the import to the student detail columns (it reads roll number, name, department, section and mentor today).
3. Import MREM's data, then set up hosting once MREM IT agrees to it.

Detail: `ARCHITECTURE.md`, `DATA-FLOW.md`, `SPRINT-0.md`, `SPRINT-PLAN.md`.
