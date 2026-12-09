/**
 * Step 2a: fetch the rendered HTML of every published page and post (cached in .cache/harvest).
 * The REST "content" field misses theme-builder layouts, menus and some Divi modules,
 * so extraction works from the real rendered page.
 * Run: node scripts/harvest/fetch-html.ts
 */
import { join } from "node:path";
import { log, politeFetch, readJson } from "./lib/polite.ts";

type WpRecord = { link: string };

const main = async () => {
  const dir = join(process.cwd(), "content", "_wp");
  const links = new Set<string>(["https://mrem.ac.in/"]);
  for (const type of ["pages", "posts", "placements", "courses_offered"]) {
    for (const r of readJson<WpRecord[]>(join(dir, `${type}.json`))) links.add(r.link);
  }
  let i = 0;
  let failed = 0;
  for (const link of links) {
    i++;
    try {
      const res = await politeFetch(link);
      if (i % 25 === 0 || res.status !== 200) log(`${i}/${links.size} ${res.status} ${link}`);
    } catch (err) {
      failed++;
      log(`${i}/${links.size} FAILED ${link}: ${String(err)}`);
    }
  }
  log(`done: ${links.size} urls, ${failed} failed`);
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
