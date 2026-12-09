/**
 * Step 4: draft the 301 redirect map from every old WordPress URL to its new home.
 * Output: content/redirects.json (machine-readable) and docs/REDIRECTS.md (for review).
 * Run: npm run harvest:redirects
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { DROPPED, routeFor } from "../../lib/content/ia.ts";
import { readJson, writeJson } from "./lib/polite.ts";

const ROOT = process.cwd();
type WpRecord = { id: number; link: string; title?: { rendered: string } };

const main = () => {
  const records: { id: number; link: string; type: string }[] = [];
  for (const type of ["pages", "posts", "placements", "courses_offered"]) {
    for (const r of readJson<WpRecord[]>(join(ROOT, "content", "_wp", `${type}.json`))) records.push({ id: r.id, link: r.link, type });
  }
  const redirects: { source: string; destination: string; permanent: true; wpId: number; has?: unknown }[] = [];
  const unmapped: string[] = [];
  const dropped: string[] = [];
  const byDestination = new Map<string, string[]>();

  for (const r of records) {
    const path = new URL(r.link).pathname;
    const key = path.replace(/^\/|\/$/g, "");
    if (DROPPED.some((d) => d.test(key))) {
      dropped.push(path);
      continue;
    }
    const route = routeFor(key);
    if (!route) {
      unmapped.push(path);
      continue;
    }
    const list = byDestination.get(route.path) ?? [];
    list.push(path);
    byDestination.set(route.path, list);
    if (route.path !== path.replace(/\/$/, "") || path === "/") {
      if (path !== "/") redirects.push({ source: path.replace(/\/$/, ""), destination: route.path, permanent: true, wpId: r.id });
    }
    // WordPress shortlinks (?page_id= / ?p=) are in printed notices and old bookmarks
    const param = r.type === "pages" ? "page_id" : "p";
    redirects.push({
      source: "/",
      has: [{ type: "query", key: param, value: String(r.id) }],
      destination: route.path,
      permanent: true,
      wpId: r.id,
    });
  }

  const collisions = [...byDestination].filter(([, srcs]) => srcs.length > 1);
  writeJson(join(ROOT, "content", "redirects.json"), {
    note: "Draft. Paths without trailing slash; Next.js normalises trailing slashes before matching. /wp-content/uploads/* is NOT redirected: documents are re-hosted at the identical path (see docs/REDIRECTS.md).",
    redirects,
    collisions: Object.fromEntries(collisions),
    unmapped,
    dropped,
  });

  const pathRedirects = redirects.filter((r) => !r.has);
  const lines = [
    "# Redirect map (draft)",
    "",
    `Generated from ${records.length} WordPress records by \`npm run harvest:redirects\`. Machine-readable copy: \`content/redirects.json\`.`,
    "",
    "## Policy",
    "",
    "- Every old page URL gets a permanent (301/308) redirect to its new home. Rules live in `lib/content/ia.ts`, which the site also uses to place content, so a page and its redirect cannot disagree.",
    "- WordPress shortlinks (`/?page_id=123`, `/?p=123`) redirect too, using query matching.",
    "- Documents under `/wp-content/uploads/...` are **not** redirected. They are re-hosted at the exact same path (a rewrite to object storage), so every PDF link in old notices, WhatsApp forwards, AICTE/NAAC portals and Google results keeps working with no redirect hop. About 7 GB, 1,799 PDFs.",
    "- Until the documents are migrated, the WordPress install should stay up on a subdomain (for example `old.mrem.ac.in`) and `/wp-content/uploads/*` can rewrite there as a stopgap.",
    "",
    `## Summary`,
    "",
    `- Path redirects: ${pathRedirects.length}`,
    `- Shortlink redirects: ${redirects.length - pathRedirects.length}`,
    `- Unmapped (need a decision): ${unmapped.length}`,
    `- Dropped (not republished): ${dropped.length} (${dropped.join(", ") || "none"})`,
    `- New URLs that several old pages fold into: ${collisions.length}`,
    "",
    ...(unmapped.length ? ["## Unmapped", "", ...unmapped.map((u) => `- \`${u}\``), ""] : []),
    ...(collisions.length
      ? ["## Folded together", "", ...collisions.map(([dest, srcs]) => `- \`${dest}\` ← ${srcs.map((s) => `\`${s}\``).join(", ")}`), ""]
      : []),
    "## Full map",
    "",
    "| Old | New |",
    "| --- | --- |",
    ...pathRedirects.sort((a, b) => a.source.localeCompare(b.source)).map((r) => `| \`${r.source}/\` | \`${r.destination}\` |`),
    "",
  ];
  mkdirSync(join(ROOT, "docs"), { recursive: true });
  writeFileSync(join(ROOT, "docs", "REDIRECTS.md"), lines.join("\n"));
  console.log(`redirects: ${pathRedirects.length} paths, ${unmapped.length} unmapped, ${collisions.length} collisions`);
  if (unmapped.length) console.log("unmapped:", unmapped);
  if (collisions.length) console.log("collisions:", collisions.map(([d, s]) => `${d} <- ${s.join(" ")}`));
};

main();
