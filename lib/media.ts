/**
 * Read side of the media pipeline (scripts/media/build.ts). Server-only: reads the manifest once.
 * Nothing here hot-links mrem.ac.in; an image that has not been through the pipeline is reported
 * as missing and the page shows a marked placeholder instead.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { MediaEntry, MediaManifest } from "../scripts/media/build.ts";

export type { MediaEntry } from "../scripts/media/build.ts";
export type Photo = MediaManifest["photos"][string];

const EMPTY: MediaManifest = { generatedAt: "", brand: {}, photos: {}, content: {}, films: {} };
let cache: MediaManifest | null = null;

const manifest = (): MediaManifest => {
  if (cache) return cache;
  const file = join(process.cwd(), "public", "media", "manifest.json");
  cache = existsSync(file) ? { ...EMPTY, ...(JSON.parse(readFileSync(file, "utf8")) as MediaManifest) } : EMPTY;
  return cache;
};

const SIZE_SUFFIX = /-(\d{2,5})x(\d{2,5})(?=\.[a-z0-9]+$)/i;
const SCALED_SUFFIX = /-scaled(?=\.[a-z0-9]+$)/i;

export const photo = (id: string): Photo | undefined => manifest().photos[id];
export const contentImage = (src: string): MediaEntry | undefined =>
  manifest().content[src.replace(SIZE_SUFFIX, "").replace(SCALED_SUFFIX, "")];
export const film = (id: string) => manifest().films[id];
export const brand = (key: string): string | undefined => manifest().brand[key];

export const srcSet = (variants: { w: number; src: string }[] | undefined) =>
  variants?.map((v) => `${v.src} ${v.w}w`).join(", ");

/** The First Light film (scripts/film/encode.ts): a WebP sequence per framing, a poster and three stills. */
export type HeroStill = { key: string; alt: string; avif: string; webp: string };
export type HeroVariant = { width: number; height: number; base: string; bytes: number; poster: { avif: string; webp: string }; stills: HeroStill[] };
export type HeroFilm = { frames: number; version?: string; land: HeroVariant; port: HeroVariant };

let heroCache: HeroFilm | null | undefined;
export const heroFilm = (): HeroFilm | null => {
  // read once in production; in development a re-encoded film shows on the next request
  if (heroCache !== undefined && process.env.NODE_ENV === "production") return heroCache;
  const file = join(process.cwd(), "public", "media", "film", "hero", "manifest.json");
  heroCache = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as HeroFilm) : null;
  return heroCache;
};
