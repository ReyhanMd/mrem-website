/**
 * Encodes the rendered First Light frames (.cache/film/<variant>/NNN.png, from scripts/film/render.ts)
 * into what the site serves:
 *
 *   public/media/film/hero/<variant>/NNN.webp     the scrubbed sequence
 *   public/media/film/hero/<variant>-poster.*      frame 0 as AVIF and WebP (the first paint)
 *   public/media/film/hero/<variant>-still-*.*     three stills for reduced motion
 *   public/media/film/hero/manifest.json           read by lib/media.ts heroFilm()
 *
 *   node scripts/film/encode.ts [--quality=68] [--only=land|port]
 *
 * --only re-encodes one framing and keeps the other's entry in the manifest as it is.
 */
import sharp from "sharp";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d;
const quality = Number(arg("quality", "68"));
const OUT = join("public", "media", "film", "hero");

const VARIANTS = {
  land: { width: 1600, height: 900 },
  port: { width: 720, height: 1280 },
} as const;

/** The three moments the reduced-motion hero shows: the campus before dawn, sunrise, morning at the entrance. */
const STILLS = [
  { key: "night", t: 0.1, alt: "Before dawn, the model of MREM's campus seen from high above the fields: its windows lit, headlights on the roads around it and the lights of the town beside it." },
  { key: "sunrise", t: 0.42, alt: "Sunrise over the model: low light across the fields and the campus as the camera comes down towards it." },
  { key: "morning", t: 1, alt: "Morning at the entrance, in the model: the main block and its tower in sun, the national flag, the fountain and palms, and the aircraft on the lawn." },
] as const;

type Variant = keyof typeof VARIANTS;
const pad = (i: number) => String(i).padStart(3, "0");
const kb = (n: number) => `${(n / 1024).toFixed(0)} KB`;

const only = arg("only", "") as Variant | "";
const manifestPath = join(OUT, "manifest.json");
const manifest: Record<string, unknown> =
  only && existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : { frames: 0 };
manifest.generatedAt = new Date().toISOString();
// a new version on every encode: frame, poster and still URLs change, so no cache serves an old film
const version = Date.now().toString(36);
manifest.version = version;

for (const variant of (only ? [only] : Object.keys(VARIANTS)) as Variant[]) {
  const { width, height } = VARIANTS[variant];
  const src = join(".cache", "film", variant);
  if (!existsSync(src)) throw new Error(`No frames in ${src}: run scripts/film/render.ts --variant=${variant} first.`);
  const files = readdirSync(src).filter((f) => /^\d{3}\.png$/.test(f)).sort();
  if (!files.length) throw new Error(`No frames in ${src}.`);
  const dir = join(OUT, variant);
  mkdirSync(dir, { recursive: true });

  let total = 0;
  for (const [i, f] of files.entries()) {
    const out = join(dir, `${pad(i)}.webp`);
    await sharp(join(src, f)).resize(width, height, { fit: "cover" }).webp({ quality, effort: 6, smartSubsample: true }).toFile(out);
    total += statSync(out).size;
  }

  const frameAt = (t: number) => join(src, files[Math.round(t * (files.length - 1))]);
  const still = async (input: string, name: string) => {
    await sharp(input).resize(width, height).avif({ quality: 58, effort: 6 }).toFile(join(OUT, `${name}.avif`));
    await sharp(input).resize(width, height).webp({ quality: 78, effort: 6 }).toFile(join(OUT, `${name}.webp`));
    return { avif: `/media/film/hero/${name}.avif?v=${version}`, webp: `/media/film/hero/${name}.webp?v=${version}` };
  };

  manifest.frames = files.length;
  manifest[variant] = {
    width,
    height,
    base: `/media/film/hero/${variant}/`,
    bytes: total,
    poster: await still(frameAt(0), `${variant}-poster`),
    stills: await Promise.all(STILLS.map(async (s) => ({ key: s.key, alt: s.alt, ...(await still(frameAt(s.t), `${variant}-still-${s.key}`)) }))),
  };
  console.log(`${variant}: ${files.length} frames, ${kb(total)} (${kb(total / files.length)} a frame)`);
}

writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
console.log(`wrote ${join(OUT, "manifest.json")}`);
