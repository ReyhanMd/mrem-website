# MREM repo rules

- `website/` is the public site. `app-mren/` is the campus app. Plans are in `docs/`.
- Two Claude sessions work here at once. Before editing, read `docs/WORK-SPLIT.md` and touch only files your track owns.
- `app-mren/packages/api/src/contract.ts` is shared: change it only in a pull request that changes nothing else, apart from the matching lines in `http.ts` and `demo.ts` that keep the build passing.
- Work on a short branch (`ui/...` or `api/...`), open a pull request into `main`, merge once CI passes.
- Checks, run in `app-mren/`: `npm run typecheck` and `npm test` (needs `npm run db:start` first).
- Fictional data only. Never commit real student data, passwords or keys.
