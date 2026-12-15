# Work split: two Claude accounts

Two Claude Code sessions, on two subscriptions, build the app at the same time without touching the same files.

| | Track A: UI | Track B: Backend |
|---|---|---|
| Who | Subscription 1 (the session that wrote this) | Subscription 1 too, since 15 December 2026. Nobody else edits the backend |
| Builds | Every screen of the original app, running on demo data | The real server, database and access rules behind those screens |
| Branch names | `ui/...` | `api/...` |
| Done when | The screen works in demo mode | The screen works in live mode, with tests |

## How the two meet

`app-mren/packages/api/src/contract.ts` lists every call the app makes, with its web address and data shape.

```
Screen ──► CampusApi ──► demo client (fake data)        ← Track A
                    └──► HTTP client ──► server routes   ← Track B
```

- Track A builds a screen against the demo client, so it works without the server.
- Track B builds the route the contract names. Live mode then works for that screen with no UI change.
- Run the app in demo mode with `npm run demo`, live mode with `npm run mobile`.

## Who owns which files

| Path | Owner |
|---|---|
| `app-mren/apps/mobile/**`, `app-mren/packages/ui/**` | A |
| `app-mren/packages/api/src/demo.ts`, `http.ts` | A |
| `app-mren/apps/admin/**` | A |
| `app-mren/packages/core/src/theme.ts`, `roles.ts` | A |
| `app-mren/backend/**` | B |
| `app-mren/packages/core/src/` everything else, and new rule files (attendance, passes, requests) | B |
| `.github/workflows/**` | B |
| `docs/BACKEND-STATUS.md` | B |
| `app-mren/packages/api/src/contract.ts` | Both: change it only in a pull request that changes nothing else, apart from the matching lines in `http.ts` and `demo.ts` that keep the build passing |
| `package.json`, `package-lock.json` | Both: add packages only; never regenerate the whole lockfile |
| Other `docs/` | Ask before changing |

Need a file you don't own? Write the request in your pull request description instead.

## Rhythm

1. Pull `main` before starting each piece.
2. One short branch per piece. Push. Open a pull request into `main`.
3. Merge it yourself once CI passes (squash). Don't leave branches open for days.
4. Contract change: its own pull request first, merged before the work that needs it.

## Track B queue (in order)

Each step: migration, row-level security policies, allow and refuse tests per role, the contract routes, API tests, and a line in `docs/BACKEND-STATUS.md`.

| # | Sprint | Routes in the contract |
|---|---|---|
| B1 | 3 | `GET /attendance`, attendance tables with correction trail, rules in `packages/core` (on duty counts as present; cancelled is not held) |
| B2 | 4 | `/requests/*`, `/approvals/*`: one request engine with configurable approval steps |
| B3 | 5 | `/passes/:id`, `/gate/keys`, `/gate/scans`, `/gate/log`; Ed25519 pass signing with key ids; a pure verify function in `packages/core` the guard phone can run offline |
| B4 | 9 | `/roster`, `POST /attendance/marks`, `/attendance/department` |
| B5 | 6 | `/notices/*`, `/calendar`, `/notifications/*`, read receipts |
| B6 | 7 to 11 | `/exams/mine`, `/fees`, `/thought`, `/holds/mine`, `/wards` |
| B6b | 9 to 12 | Staff Today: `/dashboard/pulse`, `/exams/ahead`, `/certificates/queue`, `/library/desk` |
| B7 | 0 | Staging: Supabase project in Mumbai (needs MREM's approval, ARCHITECTURE AQ1) |

## Track A queue (in order)

| # | Screens | State |
|---|---|---|
| A1 | Demo mode, View as, design system closer to the original (serif headings, section labels, sunburst ring, icons) | Done |
| A2 | Student: Today, Classes (timetable, attendance, exams), Requests, gate pass, leave, certificate, Live Pass, Notices, calendar, notifications, Me | Done |
| A3 | Faculty: Today, Approvals, mark attendance. Guard: Scan (demo samples), verdict, Log | Done; the camera waits for Sprint 5 |
| A4 | HOD, Principal, Chairman dashboards | Today done as in the audit: pulse figures, by section or department, exams ahead, workspaces. Detail screens (attendance today, absent, letters, insights) to build |
| A5 | Parent; Administration, Examination Branch, Library, Training and Placement | Today done for all five: certificate queue, exams ahead, library desk, notices, workspaces. Workspace screens open "planned for Sprint N" pages |
| A6 | Care and community: grievances, get help now, clubs, news, hall of fame | Doors in place (Campus life); screens to build |
| A7 | Launch film, seal scene, Customise screen with previews | Customise done; film and seal to build |

Every workspace from the original app is listed in `app-mren/apps/mobile/src/workspaces.ts` with its audit section and sprint. When a screen is built, set its `href` there.

Try it: `npm run demo` in `app-mren`, then open http://localhost:8082 and pick a role. The DEMO badge on Today opens View as.

## Running both on one Mac

Use separate folders and ports, so the two databases and servers don't collide.

| | Track A | Track B |
|---|---|---|
| Folder | `~/mrem-website` | `~/mrem-backend` (its own clone) |
| Database port | 54329 | `MREM_PG_PORT=54330` |
| API port | 4000 | `PORT=4001` |

On Linux or Claude Code on the web, set `PG_BIN` to the PostgreSQL binaries (for example `/usr/lib/postgresql/16/bin`).

## Brief for subscription 2

Paste this as the first message in the second account's Claude Code, opened on a clone of `ReyhanMd/mrem-website`:

> You are Track B (backend) for the MREM Campus app. Read `CLAUDE.md`, `docs/WORK-SPLIT.md`, `docs/ARCHITECTURE.md`, `docs/DATA-FLOW.md` and `app-mren/packages/api/src/contract.ts`. Another Claude session (Track A) is building the screens at the same time; only touch files Track B owns. Work through the Track B queue in order, starting with B1. For each step: branch `api/<step>`, add migrations, row-level security and allow/refuse tests for every role, serve the exact routes and shapes in the contract, run `npm run typecheck` and `npm test` in `app-mren`, open a pull request into `main`, and merge it once CI passes. If the contract needs to change, open a pull request that changes only `contract.ts` (plus the matching lines in `http.ts` and `demo.ts` so the build passes) and explain why. Use fictional data only.
