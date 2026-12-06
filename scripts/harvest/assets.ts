/**
 * Step 3: download images and videos into assets/raw and write assets/manifest.json.
 *
 * - Every image and video in the WordPress media library, plus every image a page references.
 * - For WordPress resized copies (photo-768x867.jpg, photo-scaled.jpg) the original upload is tried
 *   first, and the largest available file is kept.
 * - PDFs and office documents are recorded in the manifest (URL, bytes, pages that link them) but not
 *   downloaded by default: the library is about 7 GB. Pass --documents to download them too.
 *
 * Run: npm run harvest:assets            (images + videos)
 *      npm run harvest:assets -- --documents
 */
import sharp from "sharp";
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { type AssetRecord, AssetRecord as AssetSchema } from "../../lib/content/schema.ts";
import { log, ORIGIN, politeFetch, readJson, writeJson } from "./lib/polite.ts";

const ROOT = process.cwd();
const RAW = join(ROOT, "assets", "raw");
const WITH_DOCUMENTS = process.argv.includes("--documents");

type Media = {
  id: number;
  date: string;
  title: string;
  alt_text: string;
  mime_type: string;
  media_type: string;
  source_url: string;
  width: number | null;
  height: number | null;
  filesize: number | null;
};

const SIZE_SUFFIX = /-(\d{2,5})x(\d{2,5})(?=\.[a-z0-9]+$)/i;
const SCALED_SUFFIX = /-scaled(?=\.[a-z0-9]+$)/i;

const kindOf = (url: string, mime = ""): AssetRecord["kind"] => {
  if (mime.startsWith("image/") || /\.(jpe?g|png|gif|webp|avif|svg)$/i.test(url)) return "image";
  if (mime.startsWith("video/") || /\.(mp4|mov|webm)$/i.test(url)) return "video";
  if (mime === "application/pdf" || /\.pdf$/i.test(url)) return "pdf";
  if (/\.(zip|rar)$/i.test(url)) return "archive";
  if (/\.(docx?|xlsx?|pptx?|csv)$/i.test(url)) return "document";
  return "other";
};

/** The original WordPress upload for a resized or scaled copy, or null if the URL is already original. */
const originalOf = (url: string) => {
  const stripped = url.replace(SIZE_SUFFIX, "").replace(SCALED_SUFFIX, "");
  return stripped === url ? null : stripped;
};

const localPathOf = (url: string) => {
  const u = new URL(url);
  const rel = u.pathname.replace(/^\/wp-content\/uploads\//, "").replace(/^\//, "");
  return join(RAW, u.hostname === new URL(ORIGIN).hostname ? "" : u.hostname, decodeURIComponent(rel));
};

const download = async (url: string): Promise<{ path: string; bytes: number; mime: string } | null> => {
  const path = localPathOf(url);
  if (existsSync(path)) return { path, bytes: statSync(path).size, mime: "" };
  const res = await politeFetch(url, { cache: false, retries: 2 });
  if (res.status !== 200 || res.body.length === 0 || res.contentType.includes("text/html")) return null;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, res.body);
  return { path, bytes: res.body.length, mime: res.contentType.split(";")[0] };
};

const measure = async (path: string) => {
  try {
    const meta = await sharp(path, { limitInputPixels: false }).metadata();
    const rotated = (meta.orientation ?? 1) >= 5;
    return { width: (rotated ? meta.height : meta.width) ?? null, height: (rotated ? meta.width : meta.height) ?? null };
  } catch {
    return { width: null, height: null };
  }
};

const main = async () => {
  const media = readJson<Media[]>(join(ROOT, "content", "_wp", "media.json"));
  const imageRefs = readJson<Record<string, string[]>>(join(ROOT, "content", "index", "image-refs.json"));
  const files = readJson<{ href: string; label: string; ext: string; pages: string[] }[]>(
    join(ROOT, "content", "index", "files.json"),
  );
  const byUrl = new Map(media.map((m) => [m.source_url, m]));

  // Canonical asset = the original upload URL; references to resized copies fold into it.
  const assets = new Map<string, { refs: Set<string>; requested: Set<string> }>();
  const add = (url: string, refs: string[] = []) => {
    if (!url.startsWith("http")) return;
    const canonical = originalOf(url) ?? url;
    const entry = assets.get(canonical) ?? { refs: new Set(), requested: new Set() };
    refs.forEach((r) => entry.refs.add(r));
    entry.requested.add(url);
    assets.set(canonical, entry);
  };
  for (const m of media) add(m.source_url);
  for (const [src, refs] of Object.entries(imageRefs)) add(src, refs);
  for (const f of files) if (f.href.startsWith(ORIGIN)) add(f.href, f.pages);

  // Download order: large real photographs first (the audit's candidates), then videos, then the rest.
  // The host throttles hard, so the useful files should arrive before anything else.
  const LOOKS_GRAPHIC = /banner|creative|poster|flyer|brochure|certificate|page-?\d{3}|_page|scan|logo|icon|website|wishes|notification/i;
  // WordPress records a "-scaled" copy as the media item, so look the asset up by any URL that led to it.
  const wpOf = (canonical: string, requested: Set<string>) =>
    byUrl.get(canonical) ?? [...requested].map((u) => byUrl.get(u)).find(Boolean);
  const priority = (url: string, requested: Set<string>) => {
    const wp = wpOf(url, requested);
    const kind = kindOf(url, wp?.mime_type);
    const long = Math.max(wp?.width ?? 0, wp?.height ?? 0);
    if (kind === "image" && long >= 1200 && !LOOKS_GRAPHIC.test(url)) return 0;
    if (kind === "video") return 1;
    if (kind === "image" && long >= 1200) return 2;
    if (kind === "image") return 3;
    return 4;
  };
  const ordered = [...assets].sort(([a, ea], [b, eb]) => priority(a, ea.requested) - priority(b, eb.requested));

  const manifest: AssetRecord[] = [];
  const total = assets.size;
  let i = 0;
  for (const [canonical, { refs, requested }] of ordered) {
    i++;
    const wp = wpOf(canonical, requested);
    const kind = kindOf(canonical, wp?.mime_type);
    const base: AssetRecord = {
      sourceUrl: canonical,
      fetchedUrl: null,
      localPath: null,
      kind,
      mime: wp?.mime_type ?? "",
      width: wp?.width ?? null,
      height: wp?.height ?? null,
      bytes: wp?.filesize ?? null,
      originalWidth: wp?.width ?? null,
      originalHeight: wp?.height ?? null,
      originalBytes: wp?.filesize ?? null,
      alt: wp?.alt_text ?? "",
      title: wp?.title ?? "",
      wpMediaId: wp?.id ?? null,
      uploaded: wp?.date ?? null,
      referencedBy: [...refs].sort(),
      status: "manifest-only",
    };
    const wantDownload = kind === "image" || kind === "video" || WITH_DOCUMENTS;
    if (!wantDownload || !canonical.startsWith(ORIGIN)) {
      manifest.push(AssetSchema.parse(base));
      continue;
    }
    // Try the original, then each requested (resized) copy, largest first.
    const candidates = [canonical, ...[...requested].filter((u) => u !== canonical)];
    let got: Awaited<ReturnType<typeof download>> = null;
    let fetchedUrl: string | null = null;
    for (const url of candidates) {
      try {
        got = await download(url);
      } catch (err) {
        log(`error ${url}: ${String(err)}`);
      }
      if (got) {
        fetchedUrl = url;
        break;
      }
    }
    if (!got) {
      manifest.push(AssetSchema.parse({ ...base, status: candidates.length ? "missing" : "failed" }));
      continue;
    }
    const dims = kind === "image" ? await measure(got.path) : { width: base.width, height: base.height };
    manifest.push(
      AssetSchema.parse({
        ...base,
        fetchedUrl,
        localPath: got.path.slice(ROOT.length + 1).replaceAll("\\", "/"),
        mime: base.mime || got.mime,
        width: dims.width,
        height: dims.height,
        bytes: got.bytes,
        status: "downloaded",
      }),
    );
    if (i % 25 === 0) {
      log(`${i}/${total}`);
      writeJson(join(ROOT, "assets", "manifest.json"), manifest);
    }
  }
  writeJson(join(ROOT, "assets", "manifest.json"), manifest);
  const counts = manifest.reduce<Record<string, number>>((acc, a) => {
    acc[`${a.kind}:${a.status}`] = (acc[`${a.kind}:${a.status}`] ?? 0) + 1;
    return acc;
  }, {});
  log("done", counts);
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
