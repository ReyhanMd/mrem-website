/**
 * Content schema: the single shape every harvested (and later CMS-sourced) record takes.
 * Shared by the harvester (scripts/harvest) and the site's content loader (lib/content).
 * Erasable TypeScript only, so Node can run it directly with type stripping.
 */
import { z } from "zod";

/** Inline rich text: a sanitised HTML subset (a, strong, em, b, i, br, sup, sub) plus its plain text. */
export const Inline = z.object({
  html: z.string(),
  text: z.string(),
});
export type Inline = z.infer<typeof Inline>;

export const Block = z.discriminatedUnion("type", [
  z.object({ type: z.literal("heading"), level: z.number().int().min(1).max(6), text: z.string() }),
  z.object({ type: z.literal("paragraph"), ...Inline.shape }),
  z.object({ type: z.literal("list"), ordered: z.boolean(), items: z.array(Inline) }),
  z.object({
    type: z.literal("table"),
    caption: z.string().optional(),
    head: z.array(z.array(Inline)),
    rows: z.array(z.array(Inline)),
  }),
  z.object({
    type: z.literal("image"),
    src: z.string().url(),
    alt: z.string(),
    caption: z.string().optional(),
    href: z.string().optional(),
  }),
  z.object({ type: z.literal("file"), href: z.string(), label: z.string(), ext: z.string() }),
  z.object({ type: z.literal("link"), href: z.string(), label: z.string() }),
  z.object({
    type: z.literal("embed"),
    provider: z.enum(["youtube", "google-maps", "google-streetview", "google-drive", "iframe"]),
    src: z.string(),
    id: z.string().optional(),
    title: z.string().optional(),
  }),
  z.object({ type: z.literal("quote"), ...Inline.shape }),
]);
export type Block = z.infer<typeof Block>;

export const PageRecord = z.object({
  /** Stable key, the old site's path without slashes at the ends ("" is the home page). */
  key: z.string(),
  wpId: z.number().int().nullable(),
  kind: z.enum(["page", "post", "placement", "course"]),
  title: z.string(),
  /** Path on the old site, e.g. /about-college/about/ */
  oldPath: z.string(),
  sourceUrl: z.string().url(),
  parentKey: z.string().nullable(),
  breadcrumbs: z.array(z.object({ key: z.string(), title: z.string() })),
  modified: z.string().nullable(),
  harvestedAt: z.string(),
  blocks: z.array(Block),
  /** Every file (PDF, DOCX, XLSX, ZIP) linked anywhere in the page body. */
  files: z.array(z.object({ href: z.string(), label: z.string(), ext: z.string() })),
  images: z.array(z.string()),
  externalLinks: z.array(z.object({ href: z.string(), label: z.string() })),
  contacts: z.object({ phones: z.array(z.string()), emails: z.array(z.string()) }),
  /** Notes the harvester raises for humans: empty page, raw shortcodes, broken markup. */
  flags: z.array(z.string()),
});
export type PageRecord = z.infer<typeof PageRecord>;

export const NavItem: z.ZodType<NavItem> = z.lazy(() =>
  z.object({ label: z.string(), href: z.string().nullable(), children: z.array(NavItem) }),
);
export type NavItem = { label: string; href: string | null; children: NavItem[] };

export const AssetRecord = z.object({
  sourceUrl: z.string().url(),
  /** The URL actually downloaded (the WordPress original when a resized copy was referenced). */
  fetchedUrl: z.string().url().nullable(),
  localPath: z.string().nullable(),
  kind: z.enum(["image", "video", "pdf", "document", "archive", "other"]),
  mime: z.string(),
  /** Size of the local copy (measured). The host's CDN caps images at 1,600 px wide. */
  width: z.number().int().nullable(),
  height: z.number().int().nullable(),
  bytes: z.number().int().nullable(),
  /** Size of the original upload according to WordPress; larger than the local copy when the CDN shrank it. */
  originalWidth: z.number().int().nullable(),
  originalHeight: z.number().int().nullable(),
  originalBytes: z.number().int().nullable(),
  alt: z.string(),
  title: z.string(),
  wpMediaId: z.number().int().nullable(),
  uploaded: z.string().nullable(),
  referencedBy: z.array(z.string()),
  status: z.enum(["downloaded", "manifest-only", "missing", "failed"]),
});
export type AssetRecord = z.infer<typeof AssetRecord>;
