/**
 * Step 5: image audit. Measures every downloaded image and builds contact sheets for human review.
 * Output: content/index/image-audit.json, docs/image-audit-full.md, docs/audit/sheet-*.jpg
 * Run: npm run harvest:audit   (after harvest:assets)
 *
 * The final "10 best photographs" pick in IMAGE_AUDIT.md is made by eye from the contact sheets;
 * the scores here only order the candidates.
 */
import sharp from "sharp";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import type { AssetRecord } from "../../lib/content/schema.ts";
import { log, readJson, writeJson } from "./lib/polite.ts";

const ROOT = process.cwd();

export type AuditClass =
  | "panorama-360"
  | "poster-or-creative"
  | "document-scan"
  | "logo-or-icon"
  | "whatsapp-or-inshot"
  | "camera-photo"
  | "photo-other";

const classify = (a: AssetRecord): AuditClass => {
  const name = basename(a.localPath ?? a.sourceUrl).toLowerCase();
  const w = a.width ?? 0;
  const h = a.height ?? 0;
  // 2:1 at 3000 px or more could be a 360° sphere, but MREM's 2:1 files are Canva poster exports
  // (PNG, named after the college). Only a camera JPEG counts as a panorama.
  if (w >= 3000 && Math.abs(w / Math.max(h, 1) - 2) < 0.05 && /\.jpe?g$/.test(name)) return "panorama-360";
  if (/^malla-reddy-engineering-college-and-management-sciences/.test(name)) return "poster-or-creative";
  // Header banners (2000×300) and home-page slider banners (1600×451) are made graphics.
  if (w / Math.max(h, 1) > 2.6) return "poster-or-creative";
  if (/logo|icon|favicon|emblem|seal|badge/.test(name)) return "logo-or-icon";
  if (/page-?\d{3,4}|_page|pages-to-jpg|certificate|scan|screenshot|cir|letter|approval|notification|circular|nirf|naac|nba|aicte|jntu|ugc|iqac|governing/.test(name))
    return "document-scan";
  if (/banner|creative|poster|flyer|brochure|admission|website|template|wad|workshop|webinar|orientation|graduation|independence|republic|wishes|greeting|day-|fest|invite|invitation|schedule|timetable|converted|techsphere|hiking|×|1903/.test(name))
    return "poster-or-creative";
  if (/whatsapp|inshot|wa\d{4}|img-\d{8}-wa/.test(name)) return "whatsapp-or-inshot";
  if (/^(dsc|img_|_mg_|img\d|p\d{7}|dji_|gopr|pxl_|mvimg)/.test(name) || /\bdsc\d|img_\d{4}|_mg_\d/.test(name)) return "camera-photo";
  return "photo-other";
};

const sharpness = async (path: string) => {
  try {
    const { data, info } = await sharp(path, { limitInputPixels: false })
      .rotate()
      .greyscale()
      .resize({ width: 1024, height: 1024, fit: "inside", withoutEnlargement: true })
      .convolve({ width: 3, height: 3, kernel: [0, 1, 0, 1, -4, 1, 0, 1, 0], offset: 128 })
      .raw()
      .toBuffer({ resolveWithObject: true });
    let sum = 0;
    let sq = 0;
    for (const v of data) {
      sum += v;
      sq += v * v;
    }
    const n = info.width * info.height;
    const mean = sum / n;
    return Math.sqrt(Math.max(0, sq / n - mean * mean));
  } catch {
    return 0;
  }
};

type Audited = {
  file: string;
  sourceUrl: string;
  width: number;
  height: number;
  /** The original upload, per WordPress (the local copy may be smaller: the CDN caps at 1,600 px). */
  originalWidth: number | null;
  originalHeight: number | null;
  kb: number;
  cls: AuditClass;
  bpp: number;
  sharpness: number;
  /** Largest CSS width at which it stays crisp on a 2x (phone/retina) screen. */
  crispCss2x: number;
  /** Largest CSS width at which it is acceptable on a 1x desktop screen. */
  okCss1x: number;
  score: number;
  referencedBy: string[];
  uploaded: string | null;
};

const contactSheet = async (items: Audited[], out: string, offset: number) => {
  const cell = 320;
  const cols = 6;
  const rows = Math.ceil(items.length / cols);
  const tiles = await Promise.all(
    items.map(async (it, i) => {
      const img = await sharp(join(ROOT, it.file), { limitInputPixels: false })
        .rotate()
        .resize(cell, cell - 40, { fit: "cover" })
        .toBuffer();
      const label = Buffer.from(
        `<svg width="${cell}" height="40"><rect width="100%" height="100%" fill="#000"/><text x="8" y="17" font-family="sans-serif" font-size="15" fill="#ffd48a">#${offset + i + 1} ${it.width}x${it.height} ${it.kb}KB</text><text x="8" y="34" font-family="sans-serif" font-size="11" fill="#aaa">${basename(it.file).slice(0, 44).replace(/&/g, "&amp;").replace(/</g, "")}</text></svg>`,
      );
      return [
        { input: img, left: (i % cols) * cell, top: Math.floor(i / cols) * cell },
        { input: label, left: (i % cols) * cell, top: Math.floor(i / cols) * cell + cell - 40 },
      ];
    }),
  );
  await sharp({ create: { width: cols * cell, height: rows * cell, channels: 3, background: "#111" } })
    .composite(tiles.flat())
    .jpeg({ quality: 78 })
    .toFile(out);
};

const main = async () => {
  const manifest = readJson<AssetRecord[]>(join(ROOT, "assets", "manifest.json"));
  const images = manifest.filter((a) => a.kind === "image" && a.status === "downloaded" && a.localPath && a.width && a.height);
  const audited: Audited[] = [];
  let i = 0;
  for (const a of images) {
    const w = a.width!;
    const h = a.height!;
    const bytes = a.bytes ?? 0;
    const cls = classify(a);
    const sharp_ = cls === "camera-photo" || cls === "photo-other" || cls === "whatsapp-or-inshot" || cls === "panorama-360" ? await sharpness(join(ROOT, a.localPath!)) : 0;
    const bpp = (bytes * 8) / (w * h);
    const long = Math.max(w, h);
    const score =
      (cls === "camera-photo" ? 1 : cls === "photo-other" ? 0.8 : cls === "whatsapp-or-inshot" ? 0.55 : 0) *
      (0.5 * Math.min(long, 3000) / 3000 + 0.3 * Math.min(sharp_, 40) / 40 + 0.2 * Math.min(bpp, 3) / 3);
    audited.push({
      file: a.localPath!,
      sourceUrl: a.sourceUrl,
      width: w,
      height: h,
      originalWidth: a.originalWidth ?? null,
      originalHeight: a.originalHeight ?? null,
      kb: Math.round(bytes / 1024),
      cls,
      bpp: Math.round(bpp * 100) / 100,
      sharpness: Math.round(sharp_ * 10) / 10,
      crispCss2x: Math.floor(w / 2),
      okCss1x: Math.floor(w / 1.15),
      score: Math.round(score * 1000) / 1000,
      referencedBy: a.referencedBy,
      uploaded: a.uploaded,
    });
    if (++i % 100 === 0) log(`audited ${i}/${images.length}`);
  }
  audited.sort((a, b) => b.score - a.score);
  writeJson(join(ROOT, "content", "index", "image-audit.json"), audited);

  const sheets = join(ROOT, "docs", "audit");
  rmSync(sheets, { recursive: true, force: true });
  mkdirSync(sheets, { recursive: true });
  const candidates = audited.filter((a) => a.score > 0 && Math.max(a.width, a.height) >= 900);
  for (let s = 0; s * 36 < Math.min(candidates.length, 180); s++) {
    await contactSheet(candidates.slice(s * 36, s * 36 + 36), join(sheets, `photos-${s + 1}.jpg`), s * 36);
  }
  const panos = audited.filter((a) => a.cls === "panorama-360");
  if (panos.length) await contactSheet(panos, join(sheets, "panoramas.jpg"), 0);

  const counts = audited.reduce<Record<string, number>>((acc, a) => ((acc[a.cls] = (acc[a.cls] ?? 0) + 1), acc), {});
  const rows = audited
    .slice()
    .sort((a, b) => a.file.localeCompare(b.file))
    .map(
      (a) =>
        `| ${a.file.replace("assets/raw/", "")} | ${a.originalWidth ? `${a.originalWidth}×${a.originalHeight}` : ""} | ${a.width}×${a.height} | ${a.kb} | ${a.cls} | ${a.crispCss2x} | ${a.okCss1x} | ${a.sharpness || ""} | ${a.referencedBy.length ? a.referencedBy.slice(0, 2).map((r) => `/${r}`).join(" ") + (a.referencedBy.length > 2 ? ` +${a.referencedBy.length - 2}` : "") : "unreferenced"} |`,
    );
  writeFileSync(
    join(ROOT, "docs", "image-audit-full.md"),
    [
      "# Image audit: every image",
      "",
      "Generated by `npm run harvest:audit`. Summary, best picks and rules are in `/IMAGE_AUDIT.md`.",
      "",
      "- **Original**: the upload as WordPress records it. **Local**: the copy the public site serves, which the host's CDN caps at 1,600 px wide; sizes below are for the local copy and grow when MREM supplies the originals (CONTENT_GAPS A7).",
      "- **Crisp @2x**: the widest CSS size (px) at which the image stays sharp on a phone or retina screen.",
      "- **OK @1x**: the widest CSS size on an ordinary desktop screen before softness shows.",
      "- **Sharpness**: Laplacian deviation at 1024 px (higher is crisper; below about 8 reads soft).",
      "",
      `Counts: ${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(", ")}.`,
      "",
      "| File | Original | Local | KB | Class | Crisp @2x | OK @1x | Sharpness | Used on |",
      "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
      ...rows,
      "",
    ].join("\n"),
  );
  log("done", counts, `${candidates.length} photo candidates, ${panos.length} panoramas`);
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
