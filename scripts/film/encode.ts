/**
 * Encodes the rendered First Light frames (.cache/film/<variant>/NNN.png, from scripts/film/render.ts)
 * into what the site serves:
 *
 *   public/media/film/hero/<variant>/NNN.webp     the scrubbed sequence
 *   public/media/film/hero/<variant>-poster.*      frame 0 as AVIF and WebP (the first paint)
 *   public/media/film/hero/<variant>-still-*.*     three stills for reduced motion
 *   public/media/film/hero/manifest.json           read by lib/media.ts heroFilm()
 *
 *   node scripts/film/encode.ts [--quality=68]
 */
import sharp from "sharp";
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d;
const quality = Number(arg("quality", "68"));
const OUT = join("public", "media", "film", "hero");

const VARIANTS = {
  land: { width: 1600, height: 900 },
  port: { width: 720, height: 1280 },
} as const;

/** The three moments the reduced-motion hero shows: the line drawing at the horizon, sunrise, morning. */
const STILLS = [
  { key: "drawing", t: 0.1, alt: "Night: MREM's main block as a line drawing of light, a thin blue horizon glowing behind it." },
  { key: "sunrise", t: 0.42, alt: "Sunrise: saffron light rakes across the main block, its windows still lit." },
  { key: "morning", t: 1, alt: "Morning: the main block in full sun, the national flag in front of the tower and the aircraft on the lawn." },
] as const;

type Variant = keyof typeof VARIANTS;
const pad = (i: number) => String(i).padStart(3, "0");
const kb = (n: number) => `${(n / 1024).toFixed(0)} KB`;

const manifest: Record<string, unknown> = { frames: 0, generatedAt: new Date().toISOString() };

for (const variant of Object.keys(VARIANTS) as Variant[]) {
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
    return { avif: `/media/film/hero/${name}.avif`, webp: `/media/film/hero/${name}.webp` };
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

writeFileSync(join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`wrote ${join(OUT, "manifest.json")}`);
