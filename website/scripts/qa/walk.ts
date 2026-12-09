/**
 * Walks a page from top to bottom and lays every frame out on one contact sheet, so the page can be
 * judged as a whole: rhythm, colour across the day, where it goes flat. Frames are taken every
 * `--step` viewports (default 0.85) with the scroll settled, then tiled four across.
 *
 *   node scripts/qa/walk.ts [--url=http://localhost:3000/] [--vp=1440x900] [--step=0.85] [--name=home]
 *
 * Output: docs/screens/walk-<name>-<w>x<h>.jpg; the full-size frames go to .cache/walk/.
 */
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const arg = (k: string, d?: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d;
const url = arg("url", "http://localhost:3000/")!;
const [w, h] = arg("vp", "1440x900")!.split("x").map(Number);
const step = Number(arg("step", "0.85"));
const name = arg("name", "home")!;
const cols = Number(arg("cols", "4"));

const frameDir = join(".cache", "walk", `${name}-${w}x${h}`);
mkdirSync(frameDir, { recursive: true });
mkdirSync(join("docs", "screens"), { recursive: true });

const browser = await chromium.launch({ args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: w < 768, isMobile: w < 768 });
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);

const total = await page.evaluate(() => document.documentElement.scrollHeight);
const shots: Buffer[] = [];
for (let y = 0, i = 0; y < total - h * 0.3; y += h * step, i++) {
  await page.evaluate((top) => {
    const lenis = (window as unknown as { __lenis?: { scrollTo: (y: number, o: object) => void } }).__lenis;
    if (lenis) lenis.scrollTo(top, { immediate: true, force: true });
    else window.scrollTo(0, top);
  }, y);
  await page.waitForTimeout(700);
  const buf = await page.screenshot({ type: "jpeg", quality: 70 });
  await sharp(buf).toFile(join(frameDir, `${String(i).padStart(3, "0")}.jpg`));
  shots.push(buf);
}
await browser.close();

const tw = 480;
const th = Math.round((tw * h) / w);
const gap = 6;
const rows = Math.ceil(shots.length / cols);
const tiles = await Promise.all(shots.map((b) => sharp(b).resize(tw, th).toBuffer()));
await sharp({ create: { width: cols * tw + (cols - 1) * gap, height: rows * th + (rows - 1) * gap, channels: 3, background: "#333" } })
  .composite(tiles.map((t, i) => ({ input: t, left: (i % cols) * (tw + gap), top: Math.floor(i / cols) * (th + gap) })))
  .jpeg({ quality: 78 })
  .toFile(join("docs", "screens", `walk-${name}-${w}x${h}.jpg`));
console.log(`walk ${name} ${w}x${h}: ${shots.length} frames, page ${total}px`);
