/**
 * Media pipeline (BRIEF.md §9): turns assets/raw into self-hosted, sized media under public/media
 * and writes public/media/manifest.json, which lib/media.ts reads. Never upscales (IMAGE_AUDIT.md
 * rule 1). Re-running skips outputs that already exist; pass --force to rebuild.
 *
 *   npm run media             brand + curated photos + content images + films
 *   npm run media -- --only=brand,curated
 */
import sharp from "sharp";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type { AssetRecord } from "../../lib/content/schema.ts";
import { getAllPaths, getRoute } from "../../lib/content/loader.ts";
import { CURATED } from "./curated.ts";

const ROOT = process.cwd();
const RAW = join(ROOT, "assets", "raw");
const OUT = join(ROOT, "public", "media");
const FORCE = process.argv.includes("--force");
const ONLY = (process.argv.find((a) => a.startsWith("--only="))?.slice(7) ?? "brand,curated,content,film").split(",");

const log = (...a: unknown[]) => console.log(`[media ${new Date().toISOString().slice(11, 19)}]`, ...a);
const ensureDir = (p: string) => mkdirSync(dirname(p), { recursive: true });
const fresh = (p: string) => !FORCE && existsSync(p) && statSync(p).size > 0;
const rel = (p: string) => "/" + p.slice(join(ROOT, "public").length + 1).replaceAll("\\", "/");

export type Variant = { w: number; src: string };
export type MediaEntry = {
  width: number;
  height: number;
  alt: string;
  avif?: Variant[];
  webp: Variant[];
  /** A 24 px wide blurred preview as a data URL, painted while the real image loads. */
  lqip?: string;
};
export type MediaManifest = {
  generatedAt: string;
  brand: Record<string, string>;
  photos: Record<string, MediaEntry & { caption: string; time: string; focus: [number, number] }>;
  content: Record<string, MediaEntry>;
  films: Record<string, { src: string; mobile?: string; poster: MediaEntry; width: number; height: number; duration: number }>;
};

const manifestPath = join(OUT, "manifest.json");
const manifest: MediaManifest = existsSync(manifestPath)
  ? { brand: {}, photos: {}, content: {}, films: {}, ...JSON.parse(readFileSync(manifestPath, "utf8")) }
  : { generatedAt: "", brand: {}, photos: {}, content: {}, films: {} };

const ladder = (native: number, widths: number[]) => {
  const ws = widths.filter((w) => w < native);
  if (!ws.length || native - ws[ws.length - 1] > 120) ws.push(native);
  return [...new Set(ws)];
};

const lqip = async (input: string | Buffer) => {
  const buf = await sharp(input, { limitInputPixels: false }).rotate().resize(24).blur(1.2).webp({ quality: 40 }).toBuffer();
  return `data:image/webp;base64,${buf.toString("base64")}`;
};

const encodeLadder = async (input: string, outBase: string, widths: number[], formats: ("avif" | "webp")[]) => {
  const meta = await sharp(input, { limitInputPixels: false }).rotate().metadata();
  const rotated = (meta.orientation ?? 1) >= 5;
  const width = (rotated ? meta.height : meta.width) ?? 0;
  const height = (rotated ? meta.width : meta.height) ?? 0;
  const result: { width: number; height: number; avif?: Variant[]; webp: Variant[] } = { width, height, webp: [] };
  for (const fmt of formats) {
    const list: Variant[] = [];
    for (const w of ladder(width, widths)) {
      const file = `${outBase}-${w}.${fmt}`;
      if (!fresh(file)) {
        ensureDir(file);
        const img = sharp(input, { limitInputPixels: false }).rotate().resize({ width: w, withoutEnlargement: true });
        await (fmt === "avif" ? img.avif({ quality: 52, effort: 4 }) : img.webp({ quality: 78, effort: 5 })).toFile(file);
      }
      list.push({ w, src: rel(file) });
    }
    result[fmt] = list;
  }
  return result;
};

// ---------- brand: the seal, cut out of its white background ----------
const brand = async () => {
  const src = join(RAW, "app", "mrem-seal-provided.jpg");
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const at = (x: number, y: number) => (y * W + x) * 4;
  const whiteish = (i: number) => Math.min(data[i], data[i + 1], data[i + 2]) > 226;
  // Flood fill from the border through near-white pixels: that region is the paper, not the seal.
  const bg = new Uint8Array(W * H);
  const stack: number[] = [];
  for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
  while (stack.length) {
    const p = stack.pop()!;
    if (bg[p] || !whiteish(p * 4)) continue;
    bg[p] = 1;
    const x = p % W;
    const y = (p - x) / W;
    if (x > 0) stack.push(p - 1);
    if (x < W - 1) stack.push(p + 1);
    if (y > 0) stack.push(p - W);
    if (y < H - 1) stack.push(p + W);
  }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const p = y * W + x;
      const i = at(x, y);
      if (bg[p]) {
        data[i + 3] = 0;
        continue;
      }
      // Pixels on the edge of the paper: remove the white they were blended with (colour-to-alpha).
      let edge = false;
      for (let dy = -2; dy <= 2 && !edge; dy++)
        for (let dx = -2; dx <= 2 && !edge; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < W && ny < H && bg[ny * W + nx]) edge = true;
        }
      if (!edge) continue;
      const a = Math.max(255 - data[i], 255 - data[i + 1], 255 - data[i + 2]) / 255;
      if (a <= 0.02) {
        data[i + 3] = 0;
        continue;
      }
      for (let c = 0; c < 3; c++) data[i + c] = Math.round(255 - (255 - data[i + c]) / a);
      data[i + 3] = Math.round(a * 255);
    }
  const cut = sharp(data, { raw: { width: W, height: H, channels: 4 } }).trim({ threshold: 1 });
  const master = await cut.png().toBuffer();
  const out: Record<string, string> = {};
  for (const size of [64, 128, 256, 512]) {
    const png = join(OUT, "brand", `seal-${size}.png`);
    const webp = join(OUT, "brand", `seal-${size}.webp`);
    ensureDir(png);
    await sharp(master).resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(png);
    await sharp(master).resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 90, alphaQuality: 100 }).toFile(webp);
    out[`seal${size}`] = rel(webp);
    out[`seal${size}png`] = rel(png);
  }
  // App icons: the seal on black (the site's own surface).
  const icon = await sharp({ create: { width: 512, height: 512, channels: 4, background: "#000000" } })
    .composite([{ input: await sharp(master).resize(440, 440, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer(), gravity: "center" }])
    .png()
    .toBuffer();
  writeFileSync(join(ROOT, "app", "icon.png"), icon);
  writeFileSync(join(ROOT, "app", "apple-icon.png"), await sharp(icon).resize(180, 180).png().toBuffer());
  manifest.brand = out;
  log("brand: seal cut out", W, "x", H);
};

// ---------- curated photographs (IMAGE_AUDIT.md §4) ----------
const curated = async () => {
  for (const c of CURATED) {
    const input = join(RAW, c.file);
    if (!existsSync(input)) {
      log("missing", c.file);
      continue;
    }
    const base = join(OUT, "photos", c.id);
    const r = await encodeLadder(input, base, [480, 800, 1200, 1600], ["avif", "webp"]);
    manifest.photos[c.id] = { ...r, alt: c.alt, caption: c.caption, time: c.time, focus: c.focus ?? [50, 50], lqip: await lqip(input) };
    log("photo", c.id, `${r.width}x${r.height}`);
  }
};

// ---------- images used in page content ----------
const SIZE_SUFFIX = /-(\d{2,5})x(\d{2,5})(?=\.[a-z0-9]+$)/i;
const SCALED_SUFFIX = /-scaled(?=\.[a-z0-9]+$)/i;
export const canonicalImage = (url: string) => url.replace(SIZE_SUFFIX, "").replace(SCALED_SUFFIX, "");

const content = async () => {
  const assets = JSON.parse(readFileSync(join(ROOT, "assets", "manifest.json"), "utf8")) as AssetRecord[];
  const bySource = new Map(assets.map((a) => [a.sourceUrl, a]));
  const wanted = new Map<string, string>(); // canonical url -> alt
  for (const path of getAllPaths())
    for (const b of getRoute(path)!.blocks) if (b.type === "image") wanted.set(canonicalImage(b.src), b.alt);
  let done = 0;
  for (const [url, alt] of wanted) {
    const a = bySource.get(url) ?? bySource.get(url.replace(/^http:/, "https:"));
    if (!a?.localPath || a.status !== "downloaded" || a.kind !== "image") continue;
    const input = join(ROOT, a.localPath);
    // File names never reach the page (IMAGE_AUDIT.md rule 6): outputs are named by a hash.
    const id = createHash("sha1").update(url).digest("hex").slice(0, 12);
    try {
      const r = await encodeLadder(input, join(OUT, "c", id), [640, 1280], ["webp"]);
      manifest.content[url] = { ...r, alt: alt || a.alt || "" };
    } catch (err) {
      log("skip", url, (err as Error).message);
    }
    if (++done % 50 === 0) log(`content ${done}/${wanted.size}`);
  }
  log("content images", Object.keys(manifest.content).length);
};

// ---------- films ----------
const ffmpegPath = (): string => (createRequire(import.meta.url)("@ffmpeg-installer/ffmpeg") as { path: string }).path;

const film = async () => {
  const ff = ffmpegPath();
  const src = join(RAW, "app", "launch-film.mp4");
  const outDir = join(OUT, "film");
  mkdirSync(outDir, { recursive: true });
  const mp4 = join(outDir, "launch-720.mp4");
  if (!fresh(mp4))
    execFileSync(ff, ["-y", "-i", src, "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "22", "-pix_fmt", "yuv420p", "-profile:v", "high", "-movflags", "+faststart", "-g", "12", "-bf", "0", mp4], { stdio: "ignore" });
  const mobile = join(outDir, "launch-480.mp4");
  if (!fresh(mobile))
    execFileSync(ff, ["-y", "-i", src, "-an", "-vf", "scale=480:-2", "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-g", "12", "-bf", "0", mobile], { stdio: "ignore" });
  const posterPng = join(ROOT, ".cache", "launch-poster.png");
  if (!fresh(posterPng)) execFileSync(ff, ["-y", "-ss", "6.2", "-i", src, "-frames:v", "1", posterPng], { stdio: "ignore" });
  const poster = await encodeLadder(posterPng, join(outDir, "launch-poster"), [480, 720], ["avif", "webp"]);
  manifest.films.launch = {
    src: rel(mp4),
    mobile: rel(mobile),
    poster: { ...poster, alt: "The national flag unfurls in front of MREM's main block as the sun breaks behind the tower.", lqip: await lqip(posterPng) },
    width: 720,
    height: 1280,
    duration: 8,
  };
  log("film: launch", (statSync(mp4).size / 1024).toFixed(0), "KB");
};

const main = async () => {
  mkdirSync(OUT, { recursive: true });
  if (ONLY.includes("brand")) await brand();
  if (ONLY.includes("curated")) await curated();
  if (ONLY.includes("content")) await content();
  if (ONLY.includes("film")) await film();
  manifest.generatedAt = new Date().toISOString();
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
  log("manifest written");
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
