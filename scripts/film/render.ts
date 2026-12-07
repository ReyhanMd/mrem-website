/**
 * Renders the First Light film frames in headless Chromium on the discrete GPU.
 *
 *   node scripts/film/render.ts --variant=land --frames=144 --samples=256           (path traced, scripts/film/pt.mjs)
 *   node scripts/film/render.ts --engine=raster --variant=land --samples=48         (the old raster film, scene.mjs)
 *   node scripts/film/render.ts --variant=port --only=0,40,95 --samples=32          (quick look)
 *   node scripts/film/render.ts --cam=120,90,300,0,0,60,40 --only=0 --tag=probe-    (a fixed camera)
 *
 * Frames go to .cache/film/<variant>/NNN.png (git-ignored); the path tracer also keeps each frame's
 * linear radiance in .cache/film/<variant>-hdr/NNN.f32 so the grade can change without a re-render.
 * scripts/film/encode.ts makes the WebP sequence the site serves. Done frames are skipped unless --force.
 */
import { chromium } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";

const arg = (k: string, d?: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d;
const engine = arg("engine", "pt") as "pt" | "raster";
const variant = (arg("variant", "land") as "land" | "port");
const frames = Number(arg("frames", "144"));
const samples = Number(arg("samples", engine === "pt" ? "256" : "48"));
const only = arg("only")?.split(",").map(Number);
const force = process.argv.includes("--force");
const keepHdr = !process.argv.includes("--no-hdr");
const end = arg("end")?.split(",").map(Number); // a trial final camera: x,y,z,lookX,lookY,lookZ
const cam = arg("cam")?.split(",").map(Number); // a fixed camera for every frame: x,y,z,lookX,lookY,lookZ[,fov]
const time = arg("t") ? Number(arg("t")) : null; // film time for every frame (with --cam)
const exposure = arg("exposure") ? Number(arg("exposure")) : null; // fixed exposure; otherwise metered from the sun's height
const ev = Number(arg("ev", "0")); // stops over or under the metered exposure
const mie = Number(arg("mie", "6e-5"));
const haze = Number(arg("haze", "1.0e-4"));
const clouds = !process.argv.includes("--no-clouds");
const tag = arg("tag", "");
const [W, H] = variant === "port" ? [900, 1600] : [1600, 900];
const out = join(".cache", "film", variant);
const hdrOut = join(".cache", "film", `${variant}-hdr`);
mkdirSync(out, { recursive: true });
if (engine === "pt" && keepHdr) mkdirSync(hdrOut, { recursive: true });

const ROOT = process.cwd();
const ORIGIN = "https://film.local"; // WebGPU needs a secure context
const TYPES: Record<string, string> = { ".js": "text/javascript", ".mjs": "text/javascript", ".html": "text/html", ".woff2": "font/woff2", ".wasm": "application/wasm" };
const IMPORTS = {
  three: "/three/build/three.module.js",
  "three/webgpu": "/three/build/three.webgpu.js",
  "three/tsl": "/three/build/three.tsl.js",
  "three/addons/": "/three/examples/jsm/",
  "three/examples/jsm/": "/three/examples/jsm/",
  "three-mesh-bvh": "/three-mesh-bvh/src/index.js",
  "three-mesh-bvh/webgpu": "/three-mesh-bvh/src/webgpu/index.js",
  "three-gpu-pathtracer/webgpu": "/three-gpu-pathtracer/src/webgpu/index.js",
};
const opts = `{ width: ${W}, height: ${H}, variant: "${variant}", end: ${JSON.stringify(end ?? null)}, cam: ${JSON.stringify(cam ?? null)} }`;
const BOOT =
  engine === "pt"
    ? `const { createPTFilm, gradeRGB } = await import("/pt.mjs");
const film = await createPTFilm(document.getElementById("c"), ${opts});
const out = document.getElementById("o"), g = out.getContext("2d");
window.renderFrame = async (t, n, i) => {
  const { img, exposure, wb, stats } = await film.render(t, n, { mie: ${mie}, haze: ${haze}, clouds: ${clouds} });
  const x = ${exposure ?? "exposure"} * Math.pow(2, ${ev});
  const rgba = gradeRGB(img, ${W}, ${H}, { exposure: x, wb, seed: i + 1 });
  stats.wbR = wb[0]; stats.wbB = wb[2];
  stats.exposure = x;
  g.putImageData(new ImageData(rgba, ${W}, ${H}), 0, 0);
  const bytes = new Uint8Array(img.buffer, img.byteOffset, img.byteLength);
  let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return { png: out.toDataURL("image/png"), hdr: ${keepHdr} ? btoa(bin) : null, stats };
};`
    : `const { createFilm } = await import("/scene.mjs");
const canvas = document.getElementById("c");
const film = createFilm(canvas, ${opts});
window.renderFrame = async (t, n) => { await film.render(t, n); return { png: canvas.toDataURL("image/png"), hdr: null, stats: {} }; };`;
const HTML = `<!doctype html><html><head><meta charset="utf-8">
<style>html,body{margin:0;background:#000}canvas{display:block}</style>
<script type="importmap">${JSON.stringify({ imports: IMPORTS })}</script>
</head><body><canvas id="c" width="${W}" height="${H}"></canvas><canvas id="o" width="${W}" height="${H}"></canvas>
<script type="module">
await document.fonts.load("700 100px Georgia");
try {
${BOOT}
window.ready = true;
} catch (e) { console.error("[boot] " + (e && e.stack || e)); document.title = "failed"; }
</script></body></html>`;

const browser = await chromium.launch({
  channel: "chromium", // the full build: the headless shell lacks the DirectX shader compiler WebGPU needs
  headless: true,
  args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-unsafe-webgpu", "--force_high_performance_gpu"],
});
const page = await browser.newPage({ viewport: { width: Math.min(W, 1600), height: Math.min(H, 1600) } });
// a WebGPU validation error repeats every dispatch and never recovers: report the first and stop
page.on("console", (m) => {
  const text = m.text();
  if (text.includes("GPUValidationError")) {
    console.log("[page]", text.split(String.fromCharCode(10))[0]);
    process.exit(2);
  }
  if (m.type() === "error" || m.type() === "warning" || text.startsWith("[film]")) console.log("[page]", text);
});
page.on("pageerror", (e) => console.log("[page error]", e.message));
await page.route(`${ORIGIN}/**`, async (route) => {
  const url = new URL(route.request().url());
  if (url.pathname === "/" || url.pathname === "/index.html") return route.fulfill({ body: HTML, contentType: "text/html" });
  const pkg = join(ROOT, "node_modules", decodeURIComponent(url.pathname));
  const file = existsSync(pkg) ? pkg : join(ROOT, "scripts", "film", url.pathname);
  if (!existsSync(file)) return route.fulfill({ status: 404, body: "not found" });
  return route.fulfill({ body: readFileSync(file), contentType: TYPES[extname(file)] ?? "application/octet-stream" });
});
await page.goto(`${ORIGIN}/`);
await page.waitForFunction(() => (window as unknown as { ready?: boolean }).ready === true || document.title === "failed", null, { timeout: 300000 });

type Frame = { png: string; hdr: string | null; stats: Record<string, number> };
const list = only ?? Array.from({ length: frames }, (_, i) => i);
const t0 = Date.now();
for (const i of list) {
  const name = `${tag}${String(i).padStart(3, "0")}`;
  const file = join(out, `${name}.png`);
  if (existsSync(file) && !force) continue;
  const t = time ?? (frames > 1 ? i / (frames - 1) : 0);
  const s = Date.now();
  const f = (await page.evaluate(([tt, n, ii]) => (window as unknown as { renderFrame: (t: number, n: number, i: number) => Promise<Frame> }).renderFrame(tt, n, ii), [t, samples, i] as const)) as Frame;
  writeFileSync(file, Buffer.from(f.png.split(",")[1], "base64"));
  if (f.hdr) writeFileSync(join(hdrOut, `${name}.f32`), Buffer.from(f.hdr, "base64"));
  const st = Object.entries(f.stats ?? {}).map(([k, v]) => `${k}=${typeof v === "number" ? (Math.abs(v) < 10 ? v.toFixed(2) : v.toFixed(0)) : v}`).join(" ");
  console.log(`${variant} ${i}/${frames - 1} t=${t.toFixed(3)} ${((Date.now() - s) / 1000).toFixed(1)}s ${st}`);
}
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
await browser.close();
