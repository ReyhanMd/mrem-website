/**
 * Step 2b: turn every cached page into a Zod-validated content record.
 * Input:  content/_wp/*.json (REST records) + cached rendered HTML (.cache/harvest, from fetch-html.ts)
 * Output: content/pages/<old-path>.json, content/nav.json, content/index/*.json
 * Run: npm run harvest:pages   (fetches any page HTML not yet cached, politely)
 */
import * as cheerio from "cheerio";
import type { AnyNode, Element } from "domhandler";
import { existsSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { type Block, type NavItem, PageRecord } from "../../lib/content/schema.ts";
import { log, ORIGIN, politeFetch, readJson, writeJson } from "./lib/polite.ts";

const ROOT = process.cwd();
const WP = join(ROOT, "content", "_wp");
const OUT_PAGES = join(ROOT, "content", "pages");
const OUT_INDEX = join(ROOT, "content", "index");
const HARVESTED_AT = new Date().toISOString();

type WpRecord = {
  id: number;
  link: string;
  slug: string;
  parent?: number;
  modified?: string;
  title?: { rendered: string };
  content?: { rendered: string };
};

/** The REST body is the page content without theme header, footer or sidebar; use it unless it is unusable. */
const restBody = (rec: WpRecord | null): string | null => {
  const body = rec?.content?.rendered ?? "";
  if (/\[et_pb_[a-z_]+/.test(body)) return null;
  const text = clean(cheerio.load(body).text());
  const hasMedia = /<(img|iframe|table|a\s)/i.test(body);
  if (text.length < 40 && !hasMedia) return null;
  return `<html><body><div id="main-content">${body}</div></body></html>`;
};

const FILE_EXT = /\.(pdf|docx?|xlsx?|pptx?|zip|rar|csv)(?:$|[?#])/i;
const ALLOWED_INLINE = new Set(["a", "strong", "b", "em", "i", "br", "sup", "sub", "u"]);
const BLOCKISH = new Set(["div", "p", "li", "ul", "ol", "h1", "h2", "h3", "h4", "h5", "h6", "td", "th", "tr", "section", "article", "figure", "figcaption", "header", "footer", "blockquote"]);
const BLOCK_SKIP =
  "script,style,noscript,#sidebar,.et_pb_widget_area,.widget_nav_menu,.et-l--header,.et-l--footer,#main-header,#main-footer,#top-header,.et_pb_menu,.et_mobile_nav_menu,nav,form,.monarch,.et_social_inline,.et_pb_social_media_follow,.screen-reader-text,.sbi,.chaty-widget";

const decode = (html: string) => cheerio.load(`<p>${html}</p>`)("p").text();
const clean = (s: string) => s.replace(/ /g, " ").replace(/[ \t\r\n]+/g, " ").trim();

const absolute = (href: string | undefined): string | null => {
  if (!href) return null;
  const h = href.trim();
  if (!h || h.startsWith("#") || h.startsWith("javascript:")) return null;
  if (/^(mailto|tel):/i.test(h)) return h;
  try {
    return new URL(h, ORIGIN).href;
  } catch {
    return null;
  }
};

const pathOf = (link: string) => {
  const u = new URL(link);
  return u.pathname.endsWith("/") ? u.pathname : `${u.pathname}/`;
};
const keyOf = (link: string) => pathOf(link).replace(/^\/|\/$/g, "");

/** Pick the largest real image URL from an <img>, preferring lazy-load attributes. */
const imageSrc = ($img: cheerio.Cheerio<Element>): string | null => {
  const srcset = $img.attr("srcset") || $img.attr("data-srcset");
  if (srcset) {
    const best = srcset
      .split(",")
      .map((part) => part.trim().split(/\s+/))
      .map(([url, w]) => ({ url, w: Number.parseInt(w ?? "0", 10) || 0 }))
      .sort((a, b) => b.w - a.w)[0];
    if (best?.url) return absolute(best.url);
  }
  return absolute($img.attr("data-src") || $img.attr("data-lazy-src") || $img.attr("src"));
};

const toInline = ($: cheerio.CheerioAPI, node: AnyNode | AnyNode[]) => {
  const wrapper = $("<div></div>");
  wrapper.append($(node).clone());
  wrapper.find("*").each((_, el) => {
    const tag = (el as Element).tagName?.toLowerCase();
    const $el = $(el);
    if (!ALLOWED_INLINE.has(tag)) {
      // block-level wrappers separate their text; without this, Divi modules run words together
      if (BLOCKISH.has(tag)) {
        $el.before(" ");
        $el.after(" ");
      }
      $el.replaceWith($el.contents());
      return;
    }
    const href = tag === "a" ? absolute($el.attr("href")) : null;
    for (const attr of Object.keys((el as Element).attribs ?? {})) $el.removeAttr(attr);
    if (href) $el.attr("href", href);
  });
  // replaceWith inside .each can leave nested disallowed tags; repeat until stable
  let html = wrapper.html() ?? "";
  for (let i = 0; i < 4 && /<(?!\/?(a|strong|b|em|i|br|sup|sub|u)\b)[a-z]/i.test(html); i++) {
    const again = cheerio.load(`<div>${html}</div>`)("div");
    again.find("*").each((_, el) => {
      const tag = (el as Element).tagName?.toLowerCase();
      if (!ALLOWED_INLINE.has(tag)) again.find(el).replaceWith(again.find(el).contents());
    });
    html = again.html() ?? "";
  }
  html = html.replace(/ /g, " ").replace(/\s+/g, " ").trim();
  return { html, text: clean(cheerio.load(`<div>${html}</div>`)("div").text()) };
};

type Extracted = {
  blocks: Block[];
  files: { href: string; label: string; ext: string }[];
  images: string[];
  externalLinks: { href: string; label: string }[];
  phones: string[];
  emails: string[];
};

const embedOf = (src: string, title?: string): Extract<Block, { type: "embed" }> => {
  const yt = src.match(/(?:youtube(?:-nocookie)?\.com\/embed\/|youtu\.be\/)([\w-]{11})/);
  if (yt) return { type: "embed", provider: "youtube", src, id: yt[1], title };
  if (/google\.com\/maps\/embed/.test(src) && /!6m8|!1s[A-Za-z0-9_-]{20,}\.?!2m2/.test(src))
    return { type: "embed", provider: "google-streetview", src, title };
  if (/google\.com\/maps/.test(src)) return { type: "embed", provider: "google-maps", src, title };
  if (/drive\.google\.com|docs\.google\.com/.test(src)) return { type: "embed", provider: "google-drive", src, title };
  return { type: "embed", provider: "iframe", src, title };
};

const extract = (html: string): Extracted => {
  const $ = cheerio.load(html);
  const root = $("#main-content").first().length ? $("#main-content").first() : $("body");
  root.find(BLOCK_SKIP).remove();

  const out: Extracted = { blocks: [], files: [], images: [], externalLinks: [], phones: [], emails: [] };
  const seenFiles = new Set<string>();

  // Collect links anywhere in the body first, so nothing is lost even if a block shape is odd.
  root.find("a[href]").each((_, a) => {
    const href = absolute($(a).attr("href"));
    if (!href) return;
    const label = clean($(a).text()) || clean($(a).attr("title") ?? "") || href.split("/").pop() || href;
    if (href.startsWith("tel:")) out.phones.push(href.slice(4).replace(/[^\d+]/g, ""));
    else if (href.startsWith("mailto:")) out.emails.push(href.slice(7).toLowerCase());
    else if (FILE_EXT.test(href)) {
      if (!seenFiles.has(href)) {
        seenFiles.add(href);
        out.files.push({ href, label, ext: (href.match(FILE_EXT)?.[1] ?? "").toLowerCase() });
      }
    } else if (!href.startsWith(ORIGIN)) out.externalLinks.push({ href, label });
  });

  const push = (block: Block) => {
    const last = out.blocks.at(-1);
    if (last && JSON.stringify(last) === JSON.stringify(block)) return;
    out.blocks.push(block);
  };

  const walk = (nodes: AnyNode[]) => {
    for (const node of nodes) {
      if (node.type === "text") {
        const text = clean((node as unknown as { data: string }).data);
        if (text.length > 1) push({ type: "paragraph", html: cheerio.load("")("<div>").text(text).html() ?? text, text });
        continue;
      }
      if (node.type !== "tag") continue;
      const el = node as Element;
      const tag = el.tagName.toLowerCase();
      const $el = $(el);
      if (/^h[1-6]$/.test(tag)) {
        const text = clean($el.text());
        if (text) push({ type: "heading", level: Number(tag[1]), text });
        // headings can wrap a link to a file or page; keep the link as its own block
        const a = $el.find("a[href]").first();
        const href = absolute(a.attr("href"));
        if (href && FILE_EXT.test(href)) push({ type: "file", href, label: text, ext: (href.match(FILE_EXT)?.[1] ?? "").toLowerCase() });
        continue;
      }
      if (tag === "p") {
        // paragraphs that only wrap images: emit images
        const imgs = $el.find("img");
        if (imgs.length && !clean($el.text())) {
          walk($el.contents().toArray());
          continue;
        }
        const inline = toInline($, $el.contents().toArray());
        if (inline.text) push({ type: "paragraph", ...inline });
        $el.find("img").each((_, img) => walk([img]));
        $el.find("iframe").each((_, f) => walk([f]));
        continue;
      }
      if (tag === "ul" || tag === "ol") {
        const items = $el
          .children("li")
          .toArray()
          .map((li) => toInline($, $(li).contents().toArray()))
          .filter((i) => i.text);
        if (items.length) push({ type: "list", ordered: tag === "ol", items });
        $el.find("img").each((_, img) => walk([img]));
        continue;
      }
      const imageOnlyRow = (tr: AnyNode) => {
        const cells = $(tr).children("th,td").toArray();
        return cells.length > 0 && cells.every((c) => $(c).find("img").length > 0 && !clean($(c).text()));
      };
      if (tag === "table" && $el.find("tr").toArray().some(imageOnlyRow)) {
        // A layout table of pictures (the transport page's route cards: a row of titles, then a row
        // of images). Keep each cell's text as a paragraph followed by its images, in reading order.
        for (const cell of $el.find("th,td").toArray()) {
          const $cell = $(cell);
          const label = toInline($, $cell.clone().find("img").remove().end().contents().toArray());
          if (label.text) push({ type: "paragraph", ...label });
          $cell.find("img").each((_, img) => walk([img]));
        }
        continue;
      }
      if (tag === "table") {
        const rowsOf = (sel: string) =>
          $el
            .find(sel)
            .toArray()
            .map((tr) =>
              $(tr)
                .children("th,td")
                .toArray()
                .map((cell) => toInline($, $(cell).contents().toArray())),
            )
            .filter((r) => r.some((c) => c.text));
        let head = rowsOf("thead > tr");
        let rows = rowsOf("tbody > tr");
        if (!head.length && !rows.length) rows = rowsOf("tr");
        if (!head.length && rows.length && $el.find("tr").first().children("th").length) head = [rows.shift()!];
        // Many old tables mark the header row with bold cells instead of <th>
        const allBold = (row: { html: string; text: string }[]) =>
          row.length > 1 && row.every((c) => !c.text || /^<(b|strong)>[\s\S]*<\/(b|strong)>$/.test(c.html));
        if (!head.length && rows.length > 1 && allBold(rows[0])) head = [rows.shift()!];
        const caption = clean($el.find("caption").text()) || undefined;
        if (head.length || rows.length) push({ type: "table", caption, head, rows });
        // A data table with a photo column (department lab lists): the table keeps its text and the
        // photos follow it, so they are not lost from the record or the image index.
        $el.find("img").each((_, img) => walk([img]));
        continue;
      }
      if (tag === "img") {
        const src = imageSrc($el as cheerio.Cheerio<Element>);
        if (src && !/data:image|\/plugins\/|gravatar|spacer|blank\.gif/.test(src)) {
          out.images.push(src);
          const parentLink = absolute($el.closest("a").attr("href"));
          push({
            type: "image",
            src,
            alt: clean($el.attr("alt") ?? ""),
            caption: clean($el.closest("figure").find("figcaption").text()) || undefined,
            href: parentLink ?? undefined,
          });
        }
        continue;
      }
      if (tag === "iframe") {
        const src = absolute($el.attr("src") || $el.attr("data-src"));
        if (src) push(embedOf(src, $el.attr("title")));
        continue;
      }
      if (tag === "video") {
        const src = absolute($el.attr("src") || $el.find("source").attr("src"));
        if (src) {
          out.images.push(src);
          push({ type: "file", href: src, label: src.split("/").pop() ?? "video", ext: "mp4" });
        }
        continue;
      }
      if (tag === "blockquote") {
        const inline = toInline($, $el.contents().toArray());
        if (inline.text) push({ type: "quote", ...inline });
        continue;
      }
      if (tag === "a") {
        const href = absolute($el.attr("href"));
        const label = clean($el.text());
        if ($el.find("img").length) {
          walk($el.contents().toArray());
          continue;
        }
        if (href && label) {
          if (FILE_EXT.test(href)) push({ type: "file", href, label, ext: (href.match(FILE_EXT)?.[1] ?? "").toLowerCase() });
          else push({ type: "link", href, label });
        }
        continue;
      }
      // Divi background images on sections, rows and modules
      const bg = ($el.attr("style") ?? "").match(/background-image:\s*url\(['"]?([^'")]+)['"]?\)/);
      if (bg) {
        const src = absolute(bg[1]);
        if (src) out.images.push(src);
      }
      if (["br", "hr", "svg", "button", "input", "select", "textarea", "label"].includes(tag)) continue;
      walk($el.contents().toArray());
    }
  };
  walk(root.contents().toArray());

  // Divi background images in inline <style> blocks were removed with <style>; scan raw html for uploads too
  for (const m of html.matchAll(/url\((?:&quot;|['"])?(https?:\/\/mrem\.ac\.in\/wp-content\/uploads\/[^'")&]+)/g)) out.images.push(m[1]);

  out.images = [...new Set(out.images)];
  out.phones = [...new Set(out.phones)];
  out.emails = [...new Set(out.emails)];
  const seenExt = new Set<string>();
  out.externalLinks = out.externalLinks.filter((l) => (seenExt.has(l.href) ? false : (seenExt.add(l.href), true)));
  return out;
};

const parseNav = (html: string) => {
  const $ = cheerio.load(html);
  const walkMenu = (ul: cheerio.Cheerio<Element>): NavItem[] =>
    ul
      .children("li")
      .toArray()
      .flatMap((li) => {
        const a = $(li).children("a").first();
        const label = clean(a.text());
        const href = absolute(a.attr("href"));
        const children = walkMenu($(li).children("ul") as cheerio.Cheerio<Element>);
        // Divi mega-menu column wrappers ("Col1", "col2") carry no meaning: lift their children
        if (/^col\d$/i.test(label)) return children;
        return [{ label, href, children }];
      });
  const menus: Record<string, NavItem[]> = {};
  for (const id of ["menu-main-menu", "menu-mobile-menu", "menu-academics-footer", "menu-quick-links-footer-menu"]) {
    menus[id.replace(/^menu-/, "")] = walkMenu($(`#${id}`) as cheerio.Cheerio<Element>);
  }
  const external = new Map<string, string>();
  $("#top-header a[href], .et-l--header a[href], .et-l--footer a[href], #main-footer a[href]").each((_, a) => {
    const href = absolute($(a).attr("href"));
    if (href && !href.startsWith(ORIGIN)) external.set(href, clean($(a).text()) || $(a).attr("title") || "");
  });
  return { menus, headerFooterLinks: [...external].map(([href, label]) => ({ href, label })) };
};

const main = async () => {
  const pages = readJson<WpRecord[]>(join(WP, "pages.json"));
  const posts = readJson<WpRecord[]>(join(WP, "posts.json"));
  const placements = readJson<WpRecord[]>(join(WP, "placements.json"));
  const courses = readJson<WpRecord[]>(join(WP, "courses_offered.json"));
  const byId = new Map(pages.map((p) => [p.id, p]));

  const sources: { rec: WpRecord | null; kind: PageRecord["kind"]; link: string }[] = [
    { rec: pages.find((p) => p.slug === "home") ?? null, kind: "page", link: `${ORIGIN}/` },
    ...pages.filter((p) => p.slug !== "home").map((rec) => ({ rec, kind: "page" as const, link: rec.link })),
    ...posts.map((rec) => ({ rec, kind: "post" as const, link: rec.link })),
    ...placements.map((rec) => ({ rec, kind: "placement" as const, link: rec.link })),
    ...courses.map((rec) => ({ rec, kind: "course" as const, link: rec.link })),
  ];

  // Remember the previous run's records (to keep unchanged pages' harvest time), then start clean
  // so pages removed from the old site disappear here too.
  const previous = new Map<string, PageRecord>();
  if (existsSync(OUT_PAGES))
    for (const f of readdirSync(OUT_PAGES, { recursive: true, encoding: "utf8" }))
      if (f.endsWith(".json")) previous.set(f.replaceAll("\\", "/"), readJson<PageRecord>(join(OUT_PAGES, f)));
  rmSync(OUT_PAGES, { recursive: true, force: true });
  const fileIndex = new Map<string, { href: string; label: string; ext: string; pages: string[] }>();
  const imageRefs = new Map<string, Set<string>>();
  const externalIndex = new Map<string, { href: string; labels: Set<string>; pages: Set<string> }>();
  const search: { key: string; title: string; path: string; kind: string }[] = [];
  let ok = 0;
  let failed = 0;

  for (const { rec, kind, link } of sources) {
    const key = keyOf(link);
    let html: string;
    let status = 200;
    const fromRest = key === "" ? null : restBody(rec);
    if (fromRest) html = fromRest;
    else {
      try {
        const res = await politeFetch(link);
        html = res.body.toString("utf8");
        status = res.status;
      } catch (err) {
        log(`skip ${link}: ${String(err)}`);
        failed++;
        continue;
      }
    }
    const flags: string[] = fromRest ? [] : ["source-rendered-html"];
    if (status !== 200) flags.push(`http-${status}`);
    const ex = extract(html);
    if (/\[et_pb_[a-z_]+/.test(html.replace(/<script[\s\S]*?<\/script>/g, ""))) flags.push("raw-divi-shortcodes");
    if (!ex.blocks.some((b) => b.type !== "heading")) flags.push("no-body-content");

    const crumbs: { key: string; title: string }[] = [];
    let parent = rec?.parent ? byId.get(rec.parent) : undefined;
    while (parent) {
      crumbs.unshift({ key: keyOf(parent.link), title: decode(parent.title?.rendered ?? "") });
      parent = parent.parent ? byId.get(parent.parent) : undefined;
    }

    const title = rec ? decode(rec.title?.rendered ?? "") : "Home";
    const record = PageRecord.parse({
      key,
      wpId: rec?.id ?? null,
      kind,
      title: title || key.split("/").pop() || "Home",
      oldPath: pathOf(link),
      sourceUrl: link,
      parentKey: crumbs.at(-1)?.key ?? null,
      breadcrumbs: crumbs,
      modified: rec?.modified ?? null,
      harvestedAt: HARVESTED_AT,
      blocks: ex.blocks,
      files: ex.files,
      images: ex.images,
      externalLinks: ex.externalLinks,
      contacts: { phones: ex.phones, emails: ex.emails },
      flags,
    });
    // Keep the earlier harvest time when nothing else changed, so re-runs only touch changed pages.
    const rel = `${key || "index"}.json`;
    const prev = previous.get(rel);
    if (prev && JSON.stringify({ ...prev, harvestedAt: "" }) === JSON.stringify({ ...record, harvestedAt: "" }))
      record.harvestedAt = prev.harvestedAt;
    writeJson(join(OUT_PAGES, rel), record);
    search.push({ key, title: record.title, path: record.oldPath, kind });

    for (const f of ex.files) {
      const entry = fileIndex.get(f.href) ?? { ...f, pages: [] };
      if (!entry.pages.includes(key)) entry.pages.push(key);
      if (entry.label.length < 3 && f.label.length >= 3) entry.label = f.label;
      fileIndex.set(f.href, entry);
    }
    for (const src of ex.images) {
      const set = imageRefs.get(src) ?? new Set();
      set.add(key);
      imageRefs.set(src, set);
    }
    for (const l of ex.externalLinks) {
      const entry = externalIndex.get(l.href) ?? { href: l.href, labels: new Set(), pages: new Set() };
      entry.labels.add(l.label);
      entry.pages.add(key);
      externalIndex.set(l.href, entry);
    }
    if (key === "") writeJson(join(ROOT, "content", "nav.json"), parseNav(html));
    ok++;
    if (ok % 50 === 0) log(`extracted ${ok}/${sources.length}`);
  }

  writeJson(join(OUT_INDEX, "files.json"), [...fileIndex.values()].sort((a, b) => a.href.localeCompare(b.href)));
  writeJson(
    join(OUT_INDEX, "image-refs.json"),
    Object.fromEntries([...imageRefs].map(([src, set]) => [src, [...set]])),
  );
  writeJson(
    join(OUT_INDEX, "external-links.json"),
    [...externalIndex.values()]
      .map((e) => ({ href: e.href, labels: [...e.labels], pages: [...e.pages] }))
      .sort((a, b) => a.href.localeCompare(b.href)),
  );
  writeJson(join(OUT_INDEX, "pages.json"), search.sort((a, b) => a.key.localeCompare(b.key)));
  log(`done: ${ok} records, ${failed} failed, ${fileIndex.size} files, ${imageRefs.size} images`);
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
