/**
 * Renders the First Light film frames in headless Chromium on the GPU (scripts/film/scene.mjs).
 *
 *   node scripts/film/render.ts --variant=land --frames=96 --samples=48
 *   node scripts/film/render.ts --variant=port --only=0,40,95 --samples=8      (quick look)
 *
 * Frames go to .cache/film/<variant>/NNN.png (git-ignored); scripts/film/encode.ts makes the WebP
 * sequence the site serves. Already rendered frames are skipped unless --force.
 */
import { chromium } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";

const arg = (k: string, d?: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d;
const variant = (arg("variant", "land") as "land" | "port");
const frames = Number(arg("frames", "96"));
const samples = Number(arg("samples", "48"));
const only = arg("only")?.split(",").map(Number);
const force = process.argv.includes("--force");
const end = arg("end")?.split(",").map(Number); // a trial final camera: x,y,z,lookX,lookY,lookZ
const tag = arg("tag", "");
const [W, H] = variant === "port" ? [900, 1600] : [1600, 900];
const out = join(".cache", "film", variant);
mkdirSync(out, { recursive: true });

const ROOT = process.cwd();
const TYPES: Record<string, string> = { ".js": "text/javascript", ".mjs": "text/javascript", ".html": "text/html", ".woff2": "font/woff2" };
const HTML = `<!doctype html><html><head><meta charset="utf-8">
<style>html,body{margin:0;background:#000}canvas{display:block}</style>
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
</head><body><canvas id="c" width="${W}" height="${H}"></canvas>
<script type="module">
import { createFilm } from "/scene.mjs";
const canvas = document.getElementById("c");
await document.fonts.load("700 100px Georgia");
const film = createFilm(canvas, { width: ${W}, height: ${H}, variant: "${variant}", end: ${JSON.stringify(end ?? null)} });
window.renderFrame = async (t, n) => { await film.render(t, n); return canvas.toDataURL("image/png"); };
window.ready = true;
</script></body></html>`;

const browser = await chromium.launch({ headless: true, args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: Math.min(W, 1600), height: Math.min(H, 1600) } });
page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && console.log("[page]", m.text()));
page.on("pageerror", (e) => console.log("[page error]", e.message));
await page.route("http://film.local/**", async (route) => {
  const url = new URL(route.request().url());
  if (url.pathname === "/" || url.pathname === "/index.html") return route.fulfill({ body: HTML, contentType: "text/html" });
  const file = url.pathname.startsWith("/three/") ? join(ROOT, "node_modules", url.pathname) : join(ROOT, "scripts", "film", url.pathname);
  if (!existsSync(file)) return route.fulfill({ status: 404, body: "not found" });
  return route.fulfill({ body: readFileSync(file), contentType: TYPES[extname(file)] ?? "application/octet-stream" });
});
await page.goto("http://film.local/");
await page.waitForFunction(() => (window as unknown as { ready?: boolean }).ready === true, null, { timeout: 120000 });

const list = only ?? Array.from({ length: frames }, (_, i) => i);
const t0 = Date.now();
for (const i of list) {
  const file = join(out, `${tag}${String(i).padStart(3, "0")}.png`);
  if (existsSync(file) && !force) continue;
  const t = frames > 1 ? i / (frames - 1) : 0;
  const s = Date.now();
  const data = (await page.evaluate(([tt, n]) => (window as unknown as { renderFrame: (t: number, n: number) => Promise<string> }).renderFrame(tt, n), [t, samples] as const)) as string;
  writeFileSync(file, Buffer.from(data.split(",")[1], "base64"));
  console.log(`${variant} ${i}/${frames - 1} t=${t.toFixed(3)} ${((Date.now() - s) / 1000).toFixed(1)}s`);
}
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
await browser.close();
