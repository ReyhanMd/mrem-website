# MREM Campus app

Sprint 1 and 2 of `../docs/SPRINT-PLAN.md`, running locally with fictional data.

## Run it

Needs Node 23.6 or newer and PostgreSQL 14+ (`PG_BIN` if it is not the Homebrew path).

```bash
npm install
npm run db:start
npm run db:reset    # drops and rebuilds the LOCAL demo database
npm run api         # http://127.0.0.1:4000
npm run mobile      # Expo web on http://localhost:8081
npm run admin       # admin console on http://localhost:5173
```

Demo logins and password: `backend/db/seed/seed.ts`.

```bash
npm test
npm run typecheck
```

## Layout

| Path | What |
|---|---|
| `packages/core` | Roles and tabs, themes and contrast, CSV and import rules, timetable logic |
| `packages/ui` | Shared components |
| `packages/api` | Typed client |
| `apps/mobile` | Expo app |
| `apps/admin` | Admin web console: import, settings, accounts, audit |
| `backend/db` | Migrations, row-level security, seed, access tests |
| `backend/server` | API standing in for Supabase auth and functions |

## Not done

- No Supabase project or staging server; local PostgreSQL only.
- Not run on a phone or simulator; checked as Expo web.
- CI file exists (`../.github/workflows/app-mren.yml`) but has never run.
- No attendance, requests, notices or gate pass (Sprints 3 to 6).
- One tab navigator serves all roles, instead of lazy route groups (ARCHITECTURE A4).
- Theme colours are placeholders for a designer.
- Sprint 0 spikes and MREM decisions are still open.
