# MREM Campus App: Architecture

How the app and its server are built so that the flows in `DATA-FLOW.md` and the panels in `UI-FLOW-AUDIT.md` work within the requirements in `PRD.md`.

**Status.** Draft v0.1, 9 December 2026.
**Stack basis.** The pitch build's audit (PDF §1 and Part 16) names React Native + Expo for the app and Supabase (managed PostgreSQL, Mumbai) for the server. This document adopts both as the starting point and records where it adds to them. Anything marked **[Decision]** is proposed and can be changed; each has an ADR line in section 15.

---

## 1. Drivers

What most shapes the design, in priority order:

| # | Driver | Source | Consequence |
|---|---|---|---|
| 1 | Gate pass must verify offline and forgeries must fail | PRD §7, DATA-FLOW 7.2–7.3 | Asymmetric signatures; public key on guard phone; durable scan queue |
| 2 | Access depends on relationship (mentee, ward, department), not just role | DATA-FLOW §9 | Row-level security in the database, not only in app code |
| 3 | One request engine, many types | UF §6 finding 1 | Generic workflow tables plus typed payloads; one client flow component |
| 4 | Rules (attendance %, holds, eligibility) must give identical answers everywhere | DATA-FLOW §8 | One pure rules package used by server and client |
| 5 | MREM's data arrives as spreadsheets and is never retyped | PRD F-10 | Staged, validated, all-or-nothing import service |
| 6 | Privacy: India-hosted, no trackers, private notes, lock-screen-safe push | PRD §8 | Region pinning, no analytics SDKs, payload rules, private storage |
| 7 | Small institution, small team, long life | PRD §5, SPRINT-PLAN | Few moving parts, managed services, boring technology |
| 8 | Android mid-range phones are the reference | PRD §8 | Lean client, cached reads, no heavy runtime features |

Scale is small: a few thousand users, peaks in the morning (attendance, circulars) and at the gate. Nothing here needs a distributed system. **[Decision A1]** Optimise for correctness, auditability and low operating effort, not for horizontal scale.

## 2. System context

```mermaid
flowchart TB
  subgraph Users
    ST[Students]; PA[Parents]; FA[Faculty / HOD / Principal / Chairman]
    OF[Admin, Exam, Library, T&P]; GU[Guard]
  end
  APP[MREM Campus App\nReact Native / Expo\nAndroid + iOS]
  ADM[Admin Console\nweb, behind sign-in]
  BE[MREM Backend\nPostgres + Auth + Storage + Functions + Realtime\nMumbai region]
  PUSH[FCM / APNs]
  GATE[Payment gateway\nconfirmed by MREM]
  ACC[MREM accounts system\nreceipts]
  FILES[Excel / CSV exports\nMREM staff]
  WEB[Public website\nwebsite/ Next.js]
  STORES[Google Play / App Store\nMREM accounts]

  ST & PA & FA & OF & GU --> APP
  OF --> ADM
  FILES --> ADM
  APP <--> BE
  ADM <--> BE
  BE --> PUSH --> APP
  APP --> GATE
  GATE --> BE
  BE <--> ACC
  WEB -. links, app download CTA .-> STORES --> APP
```

The public website is **not** a client of the backend in v1. It stays a static/Next.js site. Optional later: publish selected public circulars and events to it through a read-only feed.

## 3. Containers (what runs where)

| Container | Technology | Responsibility | Owned by |
|---|---|---|---|
| **Mobile app** | React Native + Expo (TypeScript), one codebase | All 11 role experiences, offline core, guard scanner | `app-mren/apps/mobile` |
| **Admin console** | Small web app (Next.js or Vite + React), separate from `website/`, sign-in required | Import centre, settings, account and parent-code issue, mentor/section maintenance, squad roster, audit viewer | `app-mren/apps/admin` |
| **Core database** | PostgreSQL (managed), Mumbai | System of record for classes A, B, D, F; RLS; audit; derived views | `app-mren/backend/db` |
| **Auth** | Managed auth with custom login by roll number / employee ID / parent code | Identity, sessions, password reset | backend |
| **Server functions** | TypeScript on managed edge/function runtime | Pass and ID signing, import commit, notification fan-out, payment webhooks, scheduled jobs | `app-mren/backend/functions` |
| **Realtime** | Managed change feed over the database | Live screens for the three realtime cases | backend |
| **File storage** | Managed private buckets | Leave photos, attachments, certificate PDFs | backend |
| **Rules package** | Pure TypeScript library | Attendance %, can-miss, holds, eligibility, pass validation, template text | `app-mren/packages/core` |
| **Design system** | React Native component library plus token set | Themes, components, contrast tests | `app-mren/packages/ui` |

**[Decision A2]** Managed backend (Supabase) rather than a custom API server. Reason: the audit already specifies it; row-level security matches the access model; the team stays small. Trade-off: some logic (signing, import, fan-out) still needs server functions, and lock-in is moderate (it is plain PostgreSQL underneath, so data and SQL are portable).

**Fallback if the managed backend cannot meet India data-residency or MREM IT policy:** the same schema and functions can run on self-hosted PostgreSQL behind a thin API (NestJS or Fastify). The design below keeps business rules in `packages/core` and SQL migrations, not in vendor-specific features, to keep that door open.

## 4. Repository layout for `app-mren/`

```
app-mren/
├── apps/
│   ├── mobile/                 Expo app (routes, role shells, panels)
│   └── admin/                  admin web console
├── packages/
│   ├── core/                   pure TS: rules, types, validators, pass format, notification templates
│   ├── api/                    typed client for backend (queries, mutations, realtime)
│   ├── ui/                     design system: tokens, themes, components
│   ├── offline/                cache, scan queue, sync engine
│   └── config/                 eslint, tsconfig, test setup
├── backend/
│   ├── db/
│   │   ├── migrations/         SQL, ordered, reviewed
│   │   ├── policies/           RLS policies, one file per table
│   │   ├── seed/               demo and test data (fictional)
│   │   └── tests/              allow and refuse tests per role per table
│   ├── functions/              signer, import, notify, payments, jobs
│   └── scripts/                ops helpers
├── docs/                       app-level notes (links to ../docs)
└── package.json                workspace root
```

**[Decision A3]** Workspaces monorepo. `packages/core` has no React or network dependencies so it runs in tests, on the phone and on the server identically.

## 5. Mobile app architecture

### 5.1 Layering

```mermaid
flowchart TB
  subgraph Mobile
    R[Routing + role shells]
    P[Panels (screens)]
    F[Flow components\nRequestFlow, StepList, Roster, ScanView]
    H[Hooks: data + rules]
    API[packages/api]
    CORE[packages/core]
    OFF[packages/offline]
    UI[packages/ui]
    NAT[Native modules\ncamera, secure store, push, brightness, screenshot block]
  end
  R --> P --> F --> H
  H --> API
  H --> CORE
  H --> OFF
  P --> UI
  F --> UI
  F --> NAT
  API --> OFF
```

- **Routing:** file-based routing (Expo Router). One route group per role: `(student)`, `(parent)`, `(faculty)`, `(hod)`, `(principal)`, `(chairman)`, `(admin)`, `(exam)`, `(library)`, `(tnp)`, `(guard)`. A single root layout reads the session and redirects to the right group. **[Decision A4]** Role groups are lazy-loaded so a student phone does not bundle guard or exam screens.
- **Role switching** (DATA-FLOW D8): a person with multiple role grants gets a switcher in Me. The active role is part of client state and sent with requests; the server re-checks against grants.
- **Panels** map one-to-one to the panels in `UI-FLOW-AUDIT.md` §2. Shared screen families (UF §3) are single components parameterised by scope or role, living in `apps/mobile/src/shared/`.
- **Flow components** capture the reusable interactions: `RequestFlow` (create, route, progress, cancel), `Approvals`, `Roster` (mark attendance), `ScanView`, `LetterThread`, `ReadReceiptList`.
- **Data hooks** wrap queries and subscriptions and always return `{data, state, asOf}` so the UI can show "as of" for offline reads and clear empty, loading and error states.
- **State:** server state in a query cache (TanStack Query or equivalent); small local UI state with React state; session and preferences in secure and plain storage. No global store for server data. **[Decision A5]**

### 5.2 Offline core vs online remainder

Two tiers, matching DATA-FLOW §10:

| Tier | Contains | Storage | Behaviour |
|---|---|---|---|
| **Offline core** | Today snapshot, timetable, attendance summary, ID card, Live Pass, public key, last 30 days of circulars, guard scan queue | SQLite (structured) + secure store (keys, session) | Read from cache when no signal; show "as of"; guard queue writes locally and syncs |
| **Online remainder** | Everything else | Query cache only (memory + short persistence) | Shows an offline state with retry; no hidden queueing |

The scan queue is the only durable write queue in v1. Faculty attendance drafts (DATA-FLOW D3) use the same queue mechanism with a different job type. **[Decision A6]** One generic outbox with typed jobs, strict idempotency keys, exponential backoff, and a visible "pending" count; never silently dropped.

### 5.3 Native capabilities and where they sit

| Need | Mechanism | Notes |
|---|---|---|
| Camera scan (guard, library) | Expo camera barcode scanning | Camera on only while the Scan screen is focused |
| Signature check | Pure-JS Ed25519 verify in `packages/core` (audited library) | No native dependency; target under 50 ms |
| Secure credentials | Platform keystore via secure-store | Session token, device id |
| Push | FCM (Android), APNs (iOS) through the Expo notification API | Token registered after sign-in; removed on sign-out |
| Screenshot block and brightness (Live Pass, production) | Native module / platform flags | Requires a development build, not Expo Go |
| Biometric lock (optional later) | Local authentication | Not in v1 |

**[Decision A7]** Use Expo development builds with config plugins (not bare React Native, not Expo Go) so native flags are available without ejecting. Over-the-air updates only for JavaScript changes; anything touching native modules goes through the store.

### 5.4 Performance targets and tactics

- Cold start: launch film plays while the session and Today snapshot load in parallel; film is skippable after the first run. **[Decision A8]** Film is a short, compressed video asset; never blocks sign-in on slow devices.
- Today opens from cache then refreshes; no spinner when cached data exists.
- Lists are virtualised. Images and photos use thumbnails plus lazy full-size.
- Realtime subscriptions are scoped per open screen and torn down on blur.
- Bundle: role groups lazy-loaded; no analytics, no ad SDKs.

## 6. Backend architecture

### 6.1 Database design principles

- One schema, `public` for app data, `private` for internal tables (signing keys metadata, import staging, audit internals) not exposed through the data API.
- Naming: snake_case, singular table names, `id` UUID primary keys, `created_at`, `updated_at`, soft-delete avoided for facts (append-only instead).
- Append-only tables (attendance_mark, attendance_correction, request_step decisions, hold_event, letter_version, scan_event, audit_log) have `INSERT` only policies; updates and deletes are denied even to admins except through named maintenance functions that write audit rows.
- Derived values are exposed through **views** or **SQL functions** that call the same formulas as `packages/core` (tested for parity, see section 12).
- Every table has a documented RLS policy file and a test file (allow and refuse per role).

### 6.2 Row-level security approach

```mermaid
flowchart LR
  JWT[Session JWT\nuser id + active role] --> POL[RLS policy]
  POL --> H1[helper: is_self(person)]
  POL --> H2[helper: is_mentor_of(student)]
  POL --> H3[helper: is_ward_of(student)]
  POL --> H4[helper: in_scope(dept|college|section)]
  POL --> H5[helper: is_party(request)]
  H1 & H2 & H3 & H4 & H5 --> T[(relationship tables:\nmentor_link, parent_link, enrolment, role_grant, capability)]
```

- **Helpers** are `SECURITY DEFINER` SQL functions that consult relationship tables; policies call helpers, never re-implement joins. This keeps the DATA-FLOW §9 matrix in one place.
- **Active role** travels in the token claims; policies require both a matching grant and the active role, so a faculty-who-is-also-HOD does not see HOD data in faculty mode. **[Decision A9]**
- **Privacy columns** (private request note, reflection text) live in separate tables with narrower policies, rather than relying on column-level filtering.
- **Anonymous feedback:** answers are stored in one table with no person id; a second table holds "has responded" tokens keyed by student and window; the two are never joined in any view. **[Decision A10]**
- **Test harness:** a SQL test suite signs in as each role in a fixture world (2 departments, 3 sections, mentors, wards) and asserts expected counts for every table. CI blocks a migration without tests for any new table.

### 6.3 Server functions

Server functions are used only where the database and RLS cannot do the job alone.

| Function | Trigger | Why not plain SQL |
|---|---|---|
| `issue_pass` | Request final approval (database trigger enqueues) | Holds the private key; signs payload; writes pass atomically |
| `issue_id_card` | Daily schedule and on demand | Signs daily ID payload |
| `verify_scan_sync` | Guard queue upload | Idempotent upsert, ordering, conflict flags |
| `import_commit` | Admin approves staged import | Large transactional write, forbidden-column filter, audit |
| `notify_fanout` | Domain event rows | Expands audiences, builds lock-safe text, queues push |
| `push_dispatch` | Queue worker | FCM and APNs calls with retry; quiet-hours scheduling |
| `payment_webhook` | Gateway callback | Verifies gateway signature; updates payment status; fetches receipt |
| `scheduled_jobs` | Cron | Pass expiry sweep, overdue passes, hold basis check, window deadlines, birthday, thought of the day |
| `account_provision` | Import and admin | Creates accounts from lists; issues parent codes |

Functions never use the service key from the client. Each validates the caller's token, then performs a narrow operation. Secrets (signing key, gateway secret, push credentials) live in the platform secret store and are never in the repository or on devices. **[Decision A11]**

### 6.4 Signing service (pass and ID)

```mermaid
sequenceDiagram
  participant DB as Database
  participant SG as issue_pass
  participant K as Secret store (private key)
  DB->>SG: approved request event
  SG->>K: load private key (memory only)
  SG->>SG: build payload {v, pass_id, person_id, roll, class, kind, valid_from, valid_to, code, nonce}
  SG->>SG: Ed25519 sign(canonical JSON)
  SG->>DB: write pass{payload, signature, key_id}
```

- **Payload carries no reason or note.** Only fields the guard may see.
- **Key id** is in every signature so rotation works: the app holds the current and next public keys; guard phones update keys when online; old passes remain verifiable until their expiry.
- **Format:** compact signed token rendered as a QR code. Size budget kept under what a mid-range camera reads reliably at arm's length (target under about 300 bytes before QR encoding).
- **Replay and sharing:** the Live Pass shows a ticking clock and moving light (PDF §3.7) so a screenshot is spotted visually. The scan checks `valid_from`/`valid_to` and the guard phone's local state "already out". Short validity (DATA-FLOW D4) and revocation list push limit damage from a stolen QR.
- **Key custody:** generated once in an air-gapped or secure step by MREM-approved staff, stored only in the platform secret store, with a documented rotation and compromise procedure.

### 6.5 Import service

Implements DATA-FLOW 7.8.

- **Stages:** upload → parse (Excel, CSV) → forbidden-column drop → validate → stage in a private table → dry-run diff → admin approval → commit in one transaction → audit and cache invalidation.
- **Per-file-type schemas** are Zod (or equivalent) definitions in `packages/core`, shared with the admin console for instant client-side checks and with the server for authoritative checks.
- **Idempotent keys:** roll number, employee ID, section+weekday+start, fee item reference.
- **Conflicts** with app-authored data are listed and held, never auto-resolved.
- **Large files:** parsing happens in a function with a size cap; if it exceeds the cap, the admin console parses in the browser and uploads a normalised JSON, which the server re-validates.

### 6.6 Realtime

Use the managed change feed for three cases only (DATA-FLOW §11): attendance to student/parent/HOD views, request status to the student, anti-ragging alerts to the squad. Subscriptions are filtered by the same RLS policies, so a client only receives rows it could read. Everything else is pull-to-refresh plus push.

### 6.7 Notifications

```mermaid
flowchart LR
  EVT[domain_event table] --> FAN[notify_fanout]
  FAN --> NTF[(notification rows)]
  FAN --> Q[(push_queue)]
  Q --> DIS[push_dispatch]
  DIS --> FCM & APNS
```

- Domain events are written in the same transaction as the business change, so a notification is never lost or sent for something that rolled back (transactional outbox). **[Decision A12]**
- Templates live in `packages/core` with a test that rejects any template containing a field marked sensitive (reasons, marks, medical text, amounts).
- Urgent class (anti-ragging alert, pass approval) bypasses quiet hours; everything else obeys them.
- Anti-ragging uses a high-priority channel with its own delivery log; failures page the Principal's fallback number via the on-call process (to be set up with MREM).

### 6.8 Payments

Gateway chosen by MREM (PRD Q4). Architecture keeps a **provider interface** (`create_intent`, `verify_webhook`, `fetch_status`) so the choice does not leak into screens. The app never trusts a client "paid" signal; only a verified webhook or accounts-system record flips a fee. Receipts are fetched from MREM's accounts system and stored by reference.

## 7. Admin console

Needed because heavy data entry does not belong on a phone (UF §7). Built as a small authenticated web app, separate from `website/`.

| Area | Screens |
|---|---|
| Data | Import centre, import history, error reports |
| People | Accounts, parent codes, role grants, capabilities (club presidents, squad, handlers), mentor links |
| Structure | Departments, sections, timetable viewer, substitution entry (HOD office) |
| Rules | Settings (threshold, half-day, chains, limits, fees display, windows), templates |
| Safety | Squad roster, duty toggle admin, anti-ragging history |
| Oversight | Audit log viewer, attendance corrections, failed notifications |

Same auth, same RLS. Admin-only operations require the `admin` role grant and write audit rows. **[Decision A13]** The console is a separate deployable behind sign-in and an IP allow-list option; it shares `packages/core` and `packages/api`.

## 8. Security architecture

| Concern | Control |
|---|---|
| Authentication | Roll number / employee ID / parent code mapped to managed auth; password hashing by the platform; rate limiting and lockout; no self sign-up; password reset by the office or an email/phone step MREM approves |
| Authorisation | RLS on every table; active-role claim; helpers tested per role |
| Sessions | Short-lived access token, refresh in secure store; sign-out removes push token; remote revoke by admin |
| Transport | TLS only; certificate pinning considered for the app (decide after pilot; cost is operational risk on rotation) |
| Data at rest | Platform encryption; private buckets; signed short-lived download URLs for attachments |
| Secrets | Platform secret store; none in repo, none in the app |
| Pass integrity | Ed25519, key id, short validity, revocation list |
| Abuse | Per-user and per-IP rate limits on login, request creation, and scan sync |
| Audit | Append-only audit log written in the same transaction as the change |
| Privacy by design | No analytics or ads; data minimisation at import; lock-safe push; anonymous feedback separation; device-only introductions |
| Mobile hardening | Screenshot block on Live Pass; no sensitive data in logs; clipboard not used for secrets; root/jailbreak detection **not** in v1 (low value, high friction) |
| Supply chain | Locked dependencies, CI vulnerability scan, review of any native module |
| Pen test | Third-party test of auth, RLS and pass signing before store launch (Sprint 14) |

## 9. Environments and delivery

| Environment | Purpose | Data |
|---|---|---|
| Local | Developers; local database from migrations and seed | Fictional |
| Dev / Preview | Per-branch previews of backend and admin where practical | Fictional |
| Staging | Mirrors production; MREM demos; test phones | Fictional plus anonymised sample of real format |
| Production | Mumbai region | Real |

**Pipeline** (every pull request): type check → lint (including the internal-link check from the PDF: every route link resolves to a real screen) → unit tests (`core`, `ui`) → database tests (RLS matrix) → build mobile and admin → report bundle size.
**Release:** database migrations are forward-only with a rollback script reviewed per migration; functions deployed with the migration they depend on; mobile builds via cloud build service to MREM's store accounts; staged rollout by percentage; JS-only fixes may go over the air.
**Branching:** trunk-based, short-lived branches, protected `main`, tagged releases per sprint.
**Feature flags:** simple server-side flag table (per role, per department) so the pilot can run one department and features can be switched off without a store release.

## 10. Observability and operations

| Area | Approach |
|---|---|
| Crash and errors | A crash reporter configured to strip personal data; no session replay; no advertising identifiers |
| Server logs | Structured; no personal content; correlation id per request |
| Metrics | Request latency, function errors, queue depth (push, outbox), import failures, auth failures |
| Alerts | Push delivery failure, signing function failure, database CPU/connection, backup failure |
| Audit | Business audit log is separate from operational logs |
| Backups | Daily full plus point-in-time recovery where the platform supports it; quarterly restore drill |
| Runbooks | Lost signing key, mass password reset, bad import rollback, push outage, anti-ragging delivery failure |
| Support | In-app "Trouble signing in? Visit the admin office" plus a staff-facing support checklist |

## 11. Capacity and cost sketch

Rough, to be replaced by load tests in Sprint 14.

| Quantity | Estimate |
|---|---|
| Users | About 420 students per department group in the pilot, a few thousand at full college plus staff and parents |
| Peak write burst | Attendance: tens of rosters in the first minutes of a period; gate: bursts at lunch and close of day |
| Data growth | Attendance marks: students × periods per day × working days, in the low millions of rows per year at full scale; trivial for PostgreSQL with proper indexes |
| Hot indexes | attendance_mark(student_id, date), request(requester_id, status), notification(person_id, created_at), scan_event(pass_id) |
| Cost | Managed database and functions at small-tier pricing plus push (free tiers), store developer fees, a payment gateway fee per transaction; actual figures to be requested from vendors in Sprint 0 |

## 12. Testing strategy

| Layer | What | Tool class |
|---|---|---|
| Unit | Rules in `core`: attendance, can-miss, holds, eligibility, pass validation, templates | Jest/Vitest; table-driven cases from PDF definitions |
| Parity | Same inputs run through TypeScript rules and SQL functions; outputs must match | Generated cases, run in CI |
| Database | RLS allow and refuse per role per table; transactions; append-only guarantees | SQL test framework |
| Contract | Function inputs and outputs, signed token format | Schema tests |
| Component | Panels and flow components with fake data, every state (empty, loading, error, offline, no permission) | React Native testing library |
| End to end | Critical flows on devices or emulators: sign-in, gate pass end to end including offline scan, attendance mark, circular read | Maestro or Detox |
| Security | Forged and edited QR refused; token replay; privilege escalation attempts | Scripted tests plus third-party pen test |
| Accessibility | Screen reader labels, 130% text, contrast of every theme | Automated checks plus manual pass |
| Performance | Cold start, Today open time, scan-to-verdict | Device lab / profiling |
| Import | Fixture files including bad rows, forbidden columns, duplicates | File-based tests |

**Quality gate** for every merge: all of the above that apply must pass. This mirrors the audit's "1,336 tests passing" standard.

## 13. Mapping requirements to architecture

| PRD requirement | Where it lives |
|---|---|
| Offline passes, ID, Today | §5.2 offline core; §6.4 signing |
| Offline guard scan | §5.2 outbox; DATA-FLOW 7.3; `verify_scan_sync` |
| Role-scoped access | §6.2 RLS helpers and tests |
| Settings, "to be confirmed" | `setting` table read through `packages/api`; UI shows UNSET state |
| Import, never retyped | §6.5 import service; §7 console |
| No ads or trackers | §8 and §10 |
| Lock-screen-safe push | §6.7 template tests |
| India hosting | Region pin in §3 and §9 |
| Pilot by department | §9 feature flags |
| Stores under MREM name | §9 release; Sprint 0 and 15 |
| Quality gate | §9 pipeline; §12 |

## 14. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Managed backend does not meet MREM IT or residency policy | Re-platform | Keep rules in `core` and SQL; document the self-hosted fallback; confirm in Sprint 0 |
| RLS complexity grows into slow or wrong queries | Wrong access or slow screens | Helpers with indexes; query plans reviewed; test matrix; performance tests |
| Pure-JS signature verification is slow on low-end phones | Gate delay | Benchmark in Sprint 0 on target devices; fall back to a native verifier module if above budget |
| QR density too high to scan reliably | Guard friction | Payload size budget, error correction level test on real phones and screens in Sprint 5 |
| Clock errors on guard phones | False expiry | Server time hint on each sync; clock-skew warning; grace margin |
| Push delivery on Android power-saver devices | Missed approvals | In-app counts on open; push is a nudge, not the source of truth |
| Native module (screenshot block) breaks across OS updates | Store rejection or bug | Isolate behind one wrapper; test on each OS beta |
| Team lock-in to one person for signing and keys | Single point of failure | Documented procedures; two key custodians |
| Scope creep from 94 screens | Delay | Panel inventory from UF; P0/P1/P2; feature flags |

## 15. Architecture decision records (summary)

| ID | Decision | Status | Alternative considered |
|---|---|---|---|
| A1 | Optimise for correctness and low operating effort over scale | Proposed | Microservices, event streaming |
| A2 | Managed PostgreSQL backend (Supabase) with RLS and functions | Proposed (from audit) | Custom API (NestJS/Fastify) on self-hosted Postgres |
| A3 | Workspace monorepo with a pure `core` package | Proposed | Separate repos |
| A4 | Role-based route groups, lazy-loaded | Proposed | Single bundle |
| A5 | Query-cache for server state, no global store | Proposed | Redux-style store |
| A6 | One generic outbox with typed jobs | Proposed | Ad hoc queues per feature |
| A7 | Expo development builds, not Expo Go or bare RN | Proposed | Bare React Native |
| A8 | Launch film compressed and skippable after first run | Proposed | Always blocking |
| A9 | Active role in token claims; policies require both grant and active role | Proposed | Role union |
| A10 | Anonymous feedback split into answers and respondent tokens | Proposed | Store student id with answers |
| A11 | Secrets only in platform store; narrow server functions | Proposed | Service key in app (rejected) |
| A12 | Transactional outbox for notifications | Proposed | Fire-and-forget after commit |
| A13 | Admin console as separate authenticated web app | Proposed | Inside `website/` (rejected: public site must stay public) |
| A14 | Ed25519 with key ids, short validity, revocation list | Proposed (from audit) | HMAC (rejected: shared secret on guard phones) |
| A15 | Provider interface for payments | Proposed | Hard-wire a gateway |
| A16 | Trunk-based development with feature flags per department | Proposed | Long-lived release branches |

## 16. Open architecture questions

| # | Question | Needed by |
|---|---|---|
| AQ1 | Does MREM IT accept a managed Supabase project in Mumbai, or require self-hosting? | Sprint 0 |
| AQ2 | Which payment gateway and accounts system? Do they offer webhooks and receipt APIs? | Sprint 4 design, Sprint 11 build |
| AQ3 | SMS or email for password reset and parent code delivery? | Sprint 1 |
| AQ4 | Who holds the signing key and the store accounts? Two named custodians. | Sprint 0 |
| AQ5 | Is the admin console reachable from the internet or only on campus network / VPN? | Sprint 2 |
| AQ6 | On-call and incident ownership for anti-ragging delivery failures | Sprint 8 |
| AQ7 | Device policy: minimum Android version and iOS version supported | Sprint 0 |
| AQ8 | Use of Telugu or Hindi text affects fonts, string tables and QR content? | Before Sprint 1 UI work |
| AQ9 | Retention enforcement jobs (DATA-FLOW §12) and legal review | Sprint 14 |

## 17. What happens next

1. Confirm A1, A2 and AQ1 with MREM IT in Sprint 0; they gate everything else.
2. Spike in Sprint 0: signature verify speed and QR size on a target low-end phone; RLS helper performance on a 400-student fixture.
3. `UI-UX.md`: wireframes for the panel inventory in `UI-FLOW-AUDIT.md`, using the shared components in section 5.1.
4. Update `SPRINT-PLAN.md` Sprint 0 with the spikes and the confirmations above.
