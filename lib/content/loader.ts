/**
 * The single content interface (BRIEF.md §9). Components never read /content directly; they call
 * these functions. Today the source is the harvested JSON snapshot; in Phase 2 of MREM's roadmap the
 * same functions read MREM's WordPress as a headless CMS, with no component changes.
 *
 * Server-only: uses node:fs. Results are cached for the life of the build process.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DROPPED, routeFor, type Section } from "./ia.ts";
import { PageRecord, type Block } from "./schema.ts";
import { displayTitle, labelFromSlug } from "./titles.ts";
import { rewriteHref, rewriteHtml } from "./links.ts";
import { SECTIONS, sectionById } from "./sections.ts";

const ROOT = process.cwd();
const PAGES = join(ROOT, "content", "pages");

export type RouteEntry = {
  path: string;
  section: Section;
  title: string;
  /** Harvested records that land on this route, the fullest first. Empty for generated index pages. */
  records: PageRecord[];
  /** Blocks of every record, links re-pointed, ready to render. */
  blocks: Block[];
  sources: { url: string; modified: string | null }[];
  parent: string | null;
  children: string[];
  /** True for section and group index pages the new IA needs but the old site never had. */
  generated: boolean;
};

const textLength = (r: PageRecord) => r.blocks.reduce((n, b) => n + JSON.stringify(b).length, 0);

/**
 * Old placement "records" (a 2022 custom post type) carry roll numbers in their titles and fall
 * outside the three-year window (BRIEF.md §3, Student data). They are never published.
 */
const WITHHELD = (r: PageRecord, path: string) => r.kind === "placement" || (path.startsWith("/placements/records/") && path !== "/placements/records/alumni");

const rewriteBlock = (b: Block): Block => {
  switch (b.type) {
    case "paragraph":
    case "quote":
      return { ...b, html: rewriteHtml(b.html) };
    case "list":
      return { ...b, items: b.items.map((i) => ({ ...i, html: rewriteHtml(i.html) })) };
    case "table":
      return {
        ...b,
        head: b.head.map((row) => row.map((c) => ({ ...c, html: rewriteHtml(c.html) }))),
        rows: b.rows.map((row) => row.map((c) => ({ ...c, html: rewriteHtml(c.html) }))),
      };
    case "file":
    case "link":
      // the old site put an emoji before some document names; the site's own file mark replaces it
      return { ...b, href: rewriteHref(b.href), label: b.label.replace(/^[\p{Extended_Pictographic}️\s]+/u, "") };
    case "image":
      return b.href ? { ...b, href: rewriteHref(b.href) } : b;
    default:
      return b;
  }
};

let cache: Map<string, RouteEntry> | null = null;

const build = (): Map<string, RouteEntry> => {
  const grouped = new Map<string, { section: Section; records: PageRecord[] }>();
  for (const file of readdirSync(PAGES, { recursive: true, encoding: "utf8" })) {
    if (!file.endsWith(".json")) continue;
    const record = PageRecord.parse(JSON.parse(readFileSync(join(PAGES, file), "utf8")));
    if (DROPPED.some((d) => d.test(record.key))) continue;
    const route = routeFor(record.key);
    if (!route || WITHHELD(record, route.path)) continue;
    const g = grouped.get(route.path) ?? { section: route.section, records: [] };
    g.records.push(record);
    grouped.set(route.path, g);
  }

  const table = new Map<string, RouteEntry>();
  for (const [path, { section, records }] of grouped) {
    records.sort((a, b) => textLength(b) - textLength(a));
    // A record that is only its own title set as a heading (the old page had no body) adds nothing.
    const withContent = records.filter((r) => r.blocks.some((b) => b.type !== "heading"));
    const primary = withContent[0] ?? records[0];
    // When two old pages fold into one route, keep both bodies (the second under its own heading).
    const blocks: Block[] = [];
    withContent.forEach((r, i) => {
      if (i > 0 && r.blocks.length) blocks.push({ type: "heading", level: 2, text: displayTitle("", r.title) });
      blocks.push(...r.blocks.map(rewriteBlock));
    });
    table.set(path, {
      path,
      section,
      title: displayTitle(path, primary.title),
      records: withContent,
      blocks,
      sources: records.map((r) => ({ url: r.sourceUrl, modified: r.modified })),
      parent: null,
      children: [],
      generated: false,
    });
  }

  // Section roots and intermediate folders the new IA needs (e.g. /research, /about/leadership).
  const ensure = (path: string, section: Section) => {
    if (table.has(path)) return;
    const meta = sectionById(section);
    table.set(path, {
      path,
      section,
      title: meta && meta.href === path ? displayTitle(path, meta.label) : displayTitle(path, labelFromSlug(path.split("/").pop() ?? "")),
      records: [],
      blocks: [],
      sources: [],
      parent: null,
      children: [],
      generated: true,
    });
  };
  for (const s of SECTIONS) ensure(s.href, s.id);
  for (const entry of [...table.values()]) {
    const parts = entry.path.split("/").filter(Boolean);
    for (let i = 1; i < parts.length; i++) ensure("/" + parts.slice(0, i).join("/"), entry.section);
  }

  // Parent and child links.
  for (const entry of table.values()) {
    if (entry.path === "/") continue;
    const parts = entry.path.split("/").filter(Boolean);
    const parent = parts.length > 1 ? "/" + parts.slice(0, -1).join("/") : null;
    entry.parent = parent;
    if (parent) table.get(parent)?.children.push(entry.path);
  }
  for (const entry of table.values()) entry.children.sort();

  // An index page whose own record is empty becomes a generated index of its children.
  for (const entry of table.values()) if (!entry.generated && entry.blocks.length === 0 && entry.children.length) entry.generated = true;
  return table;
};

const table = () => (cache ??= build());

export const getRoute = (path: string): RouteEntry | undefined => table().get(path === "" ? "/" : path);

export const getAllPaths = (): string[] => [...table().keys()];

export const getBreadcrumbs = (path: string): { title: string; path: string }[] => {
  const crumbs: { title: string; path: string }[] = [];
  let cur = getRoute(path)?.parent ?? null;
  while (cur) {
    const e = getRoute(cur);
    if (!e) break;
    crumbs.unshift({ title: e.title, path: e.path });
    cur = e.parent;
  }
  return crumbs;
};

export const getChildren = (path: string): RouteEntry[] =>
  (getRoute(path)?.children ?? []).map((p) => getRoute(p)!).filter(Boolean);

export const getSiblings = (path: string): RouteEntry[] => {
  const parent = getRoute(path)?.parent;
  return parent ? getChildren(parent) : [];
};

/** The vision and mission, verbatim (BRIEF.md §5 Voice). */
export const getVisionMission = () => {
  const r = getRoute("/about/vision-and-mission")!.records[0];
  const paras = r.blocks.filter((b): b is Extract<Block, { type: "paragraph" }> => b.type === "paragraph");
  const vision = paras.find((p) => !/^(vision|mission):?$/i.test(p.text.trim()))?.text ?? "";
  const list = r.blocks.find((b): b is Extract<Block, { type: "list" }> => b.type === "list");
  const missions = (list?.items ?? []).map((i) => {
    const m = i.text.match(/^(.*?):\s*(.*)$/);
    return { title: (m?.[1] ?? "").replace(/^By\s+/i, "").trim(), text: (m?.[2] ?? i.text).trim(), label: m?.[1] ?? "" };
  });
  return { vision, missions, source: r.sourceUrl };
};

export type Programme = { name: string; short: string; level: "ug" | "pg"; intake: number; href: string };

/** Intake per programme, from the Courses Offered table (the only published intake figures). */
export const getProgrammes = (): { programmes: Programme[]; source: string } => {
  const r = getRoute("/programmes")!.records.find((x) => x.key === "admissions/courses-offered")!;
  const tables = r.blocks.filter((b): b is Extract<Block, { type: "table" }> => b.type === "table");
  const HREF: [RegExp, string, string][] = [
    [/Artificial Intelligence/i, "/programmes/cse-aiml", "CSE (AI and Machine Learning)"],
    [/Data Science/i, "/programmes/cse-data-science", "CSE (Data Science)"],
    [/^Computer Science and Engineering$/i, "/programmes/cse", "Computer Science and Engineering"],
    [/Information Technology/i, "/programmes/it", "Information Technology"],
    [/Electronics and Communication/i, "/programmes/ece", "Electronics and Communication"],
    [/Electrical and Electronics/i, "/programmes/eee", "Electrical and Electronics"],
    [/Mechanical/i, "/programmes/mechanical", "Mechanical Engineering"],
    [/Civil/i, "/programmes/civil", "Civil Engineering"],
    [/Business Administration/i, "/programmes/mba", "MBA"],
    [/Structural/i, "/programmes/civil", "M.Tech Structural Engineering"],
  ];
  const programmes: Programme[] = [];
  tables.forEach((t, ti) =>
    t.rows.forEach((row) => {
      const name = row[1]?.text.trim() ?? "";
      const intake = Number.parseInt(row[2]?.text ?? "", 10);
      const hit = HREF.find(([re]) => re.test(name));
      if (!name || !hit || Number.isNaN(intake)) return;
      programmes.push({ name: name.replace(/^CIVIL/, "Civil").replace(/\(MBA\)/, " (MBA)").replace(/\s+/g, " "), short: hit[2], level: ti === 0 ? "ug" : "pg", intake, href: hit[1] });
    }),
  );
  return { programmes, source: r.sourceUrl };
};

export type SearchItem = { t: string; h: string; s: string; k: "page" | "file" | "notice" | "action" };

export const getSearchIndex = (): SearchItem[] => {
  const label = (s: Section) => (s === "home" ? "Home" : (sectionById(s)?.label ?? s));
  const pages: SearchItem[] = [...table().values()].map((e) => ({ t: e.title, h: e.path, s: label(e.section), k: "page" }));
  const files = JSON.parse(readFileSync(join(ROOT, "content", "index", "files.json"), "utf8")) as {
    href: string;
    label: string;
    ext: string;
    pages: string[];
  }[];
  const docs: SearchItem[] = files.map((f) => ({
    t: f.label.replace(/\s+/g, " ").trim() || decodeURIComponent(f.href.split("/").pop() ?? ""),
    h: rewriteHref(f.href),
    s: f.ext.toUpperCase(),
    k: "file",
  }));
  return [...pages, ...docs];
};
