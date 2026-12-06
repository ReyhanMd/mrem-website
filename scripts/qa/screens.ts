/**
 * Captures home sections across their scroll range (MOTION.md §7): each section at 0, 10, 25, 50, 75
 * and 100% of its range, at 390x844, 768x1024, 1440x900 and 1920x1080, into docs/screens/, plus one
 * contact sheet per section and viewport for review.
 *
 *   node scripts/qa/screens.ts [--url=http://localhost:3000/] [--only=hero,vision] [--vp=1440x900] [--reduced]
 *
 * A pinned section's range runs from its top reaching the top of the viewport to its bottom reaching
 * the bottom; any other section's from its top at 60% of the viewport to its bottom at 40%.
 */
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const arg = (k: string, d?: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d;
const url = arg("url", "http://localhost:3000/")!;
const reduced = process.argv.includes("--reduced");
const VIEWPORTS = (arg("vp") ?? "390x844,768x1024,1440x900,1920x1080").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const POSITIONS = [0, 0.1, 0.25, 0.5, 0.75, 1];

/** Home sections: a name, a selector, and whether it pins. */
const SECTIONS = [
  { name: "hero", sel: ".hero", pinned: true },
  { name: "breath", sel: "[data-section='breath']", pinned: false },
  { name: "vision", sel: "[data-section='vision']", pinned: true },
  { name: "programmes", sel: "[data-section='programmes']", pinned: true },
  { name: "campus", sel: "[data-section='campus']", pinned: false },
  { name: "life", sel: "[data-section='life']", pinned: true },
  { name: "placements", sel: "[data-section='placements']", pinned: false },
  { name: "research", sel: "[data-section='research']", pinned: false },
  { name: "leadership", sel: "[data-section='leadership']", pinned: false },
  { name: "trust", sel: "[data-section='trust']", pinned: false },
  { name: "finale", sel: "[data-section='finale']", pinned: false },
].filter((s) => !arg("only") || arg("only")!.split(",").includes(s.name));

const out = join("docs", "screens");
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
for (const [w, h] of VIEWPORTS) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, reducedMotion: reduced ? "reduce" : "no-preference", hasTouch: w < 768, isMobile: w < 768 });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  for (const s of SECTIONS) {
    const el = await page.$(s.sel);
    if (!el) {
      console.log(`skip ${s.name}: ${s.sel} not on the page`);
      continue;
    }
    const shots: Buffer[] = [];
    for (const p of POSITIONS) {
      const y = await page.evaluate(
        ([sel, pinned, pos]) => {
          const e = document.querySelector(sel as string)!;
          const top = e.getBoundingClientRect().top + window.scrollY;
          const height = (e as HTMLElement).offsetHeight;
          const vh = window.innerHeight;
          const [a, b] = pinned ? [top, top + height - vh] : [top - vh * 0.6, top + height - vh * 0.4];
          const target = Math.max(0, a + (b - a) * (pos as number));
          const lenis = (window as unknown as { __lenis?: { scrollTo: (y: number, o: object) => void } }).__lenis;
          if (lenis) lenis.scrollTo(target, { immediate: true, force: true });
          else window.scrollTo(0, target);
          return target;
        },
        [s.sel, s.pinned, p] as const,
      );
      await page.waitForTimeout(900);
      const file = join(out, `${s.name}${reduced ? "-reduced" : ""}-${w}x${h}-${String(Math.round(p * 100)).padStart(3, "0")}.jpg`);
      const buf = await page.screenshot({ path: file, type: "jpeg", quality: 72 });
      shots.push(buf);
      void y;
    }
    // contact sheet: the six positions in a row, each scaled to 360 px wide
    const tw = 360, th = Math.round((360 * h) / w);
    const tiles = await Promise.all(shots.map((b) => sharp(b).resize(tw, th).toBuffer()));
    await sharp({ create: { width: tw * tiles.length + 8 * (tiles.length - 1), height: th, channels: 3, background: "#222" } })
      .composite(tiles.map((t, i) => ({ input: t, left: i * (tw + 8), top: 0 })))
      .jpeg({ quality: 80 })
      .toFile(join(out, `sheet-${s.name}${reduced ? "-reduced" : ""}-${w}x${h}.jpg`));
    console.log(`${s.name} ${w}x${h}`);
  }
  await page.close();
}
await browser.close();
