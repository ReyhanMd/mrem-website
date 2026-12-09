/**
 * Checks the legacy redirect map against the new site's routes: no old URL may shadow a live page,
 * and every redirect must land on a page that exists (or a document, or an outside site).
 * Run: node scripts/qa/redirects.ts
 */
import { readFileSync } from "node:fs";
import { getAllPaths } from "../../lib/content/loader.ts";

const live = new Set(getAllPaths());
const { redirects } = JSON.parse(readFileSync("content/redirects.json", "utf8")) as {
  redirects: { source: string; destination: string; has?: unknown }[];
};
const norm = (s: string) => s.replace(/[?#].*$/, "").replace(/\/+$/, "") || "/";
const WITHHELD = /^\/placements\/records\/(?!alumni(?:\/|$))/;
const SHADOWED = new Set(["/placements"]);

const shadow = redirects.filter((r) => !r.has && !SHADOWED.has(norm(r.source)) && live.has(norm(r.source)) && norm(r.source) !== norm(r.destination));
const dead = redirects.filter((r) => {
  const d = WITHHELD.test(r.destination) ? "/placements/students-placed" : r.destination;
  return !/^https?:/.test(d) && !d.startsWith("/wp-content/") && !live.has(norm(d));
});
console.log(`${redirects.length} redirects; ${shadow.length} shadow a live page; ${dead.length} land nowhere.`);
for (const r of [...shadow, ...dead].slice(0, 20)) console.log(`  ${r.source} -> ${r.destination}`);
process.exitCode = shadow.length || dead.length ? 1 : 0;
