import { FileText, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { Block } from "@/lib/content/schema";
import { sentenceCase } from "@/lib/content/titles";
import { contentImage } from "@/lib/media";
import { Picture } from "@/components/ui/Picture";
import { Embed } from "./Embed";

type Img = Extract<Block, { type: "image" }>;
type Doc = Extract<Block, { type: "file" | "link" }>;
type Para = Extract<Block, { type: "paragraph" }>;
type Group = { kind: "block"; block: Block } | { kind: "images"; items: Img[] } | { kind: "docs"; items: Doc[] } | { kind: "steps"; items: Para[] };

/** "1. Report to the college…": a paragraph the old site numbered by hand. */
const STEP = /^\s*(\d{1,2})[.)]\s+/;
const stepNo = (b: Block) => (b.type === "paragraph" ? Number(STEP.exec(b.text)?.[1] ?? 0) : 0);
const stripNo = (html: string) => html.replace(/^(\s*(?:<[^>]+>\s*)*)\d{1,2}[.)]\s+/, "$1");

const STOP = new Set(["AND", "OF", "THE", "FOR", "TO", "BY", "IN", "ON", "AT", "WITH", "FROM", "USE", "BELOW", "VIEW"]);
const hasLower = (s: string) => /[a-z]/.test(s);

/**
 * Old-site labels arrive in capitals. Short labels with no ordinary words are usually names
 * ("SAIKUMAR THATIKONDA"), which take title case; everything else takes sentence case.
 */
const labelCase = (raw: string) => {
  const t = raw.replace(/\s*:\s*$/, "").trim();
  if (hasLower(t)) return t;
  const words = t.split(/\s+/);
  const looksLikeName = words.length >= 2 && words.length <= 3 && words.every((w) => /^[A-Z]{3,}$/.test(w) && !STOP.has(w));
  if (looksLikeName && sentenceCase(t) !== t) {
    const sc = sentenceCase(t).split(" ");
    return words.map((w, i) => (sc[i] === w ? w : w.charAt(0) + w.slice(1).toLowerCase())).join(" ");
  }
  return sentenceCase(t);
};

const isLabel = (b: Block) =>
  b.type === "paragraph" && !b.html.includes("<a") && b.text.trim().length <= 72 && /^[A-Z0-9][A-Z0-9 &()\/.,'-]{1,70}:?$/.test(b.text.trim());

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");

const headingLevel = (b: Block | undefined) => (!b ? 0 : b.type === "heading" ? Math.max(2, b.level) : isLabel(b) ? 2 : null);

/** A heading with nothing under it (the next block is a heading at the same level or above, or nothing) is dropped. */
const dropEmptyHeadings = (blocks: Block[]) =>
  blocks.filter((b, i) => {
    const own = headingLevel(b);
    if (own === null || own === 0) return true;
    const next = headingLevel(blocks[i + 1]);
    return next === null || next > own;
  });

function group(blocks: Block[]): Group[] {
  const out: Group[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const last = out[out.length - 1];
    // three or more paragraphs numbered 1, 2, 3… in order are a sequence, set as one
    if (stepNo(b) === 1) {
      let n = 1;
      while (stepNo(blocks[i + n]) === n + 1) n++;
      if (n >= 3) {
        out.push({ kind: "steps", items: blocks.slice(i, i + n) as Para[] });
        i += n - 1;
        continue;
      }
    }
    if (b.type === "image") {
      if (last?.kind === "images") last.items.push(b);
      else out.push({ kind: "images", items: [b] });
    } else if (b.type === "file" || b.type === "link") {
      if (last?.kind === "docs") last.items.push(b);
      else out.push({ kind: "docs", items: [b] });
    } else out.push({ kind: "block", block: b });
  }
  return out;
}

/** Renders harvested content blocks as plain, accessible HTML in the site's type and light. */
/** What a page will actually show: without the repeated title and without headings that head nothing. */
export const visibleBlocks = (blocks: Block[], title: string) => {
  // The old pages usually repeat their own title as the first heading.
  const first = blocks[0];
  const body = first && ((first.type === "heading" && norm(first.text) === norm(title)) || (isLabel(first) && norm((first as { text: string }).text) === norm(title))) ? blocks.slice(1) : blocks;
  return dropEmptyHeadings(body);
};

export function Blocks({ blocks, title }: { blocks: Block[]; title: string }) {
  const groups = group(visibleBlocks(blocks, title));

  return (
    <div className="prose">
      {groups.map((g, i) => {
        if (g.kind === "images") return <Images key={i} items={g.items} />;
        if (g.kind === "docs") return <Docs key={i} items={g.items} />;
        if (g.kind === "steps") return <Steps key={i} items={g.items} />;
        return <One key={i} b={g.block} />;
      })}
    </div>
  );
}

function One({ b }: { b: Block }) {
  switch (b.type) {
    case "heading": {
      const text = labelCase(b.text);
      if (b.level <= 2) return <h2>{text}</h2>;
      if (b.level === 3) return <h3>{text}</h3>;
      return <h4>{text}</h4>;
    }
    case "paragraph":
      if (isLabel(b)) return <h2>{labelCase(b.text)}</h2>;
      return <p dangerouslySetInnerHTML={{ __html: b.html }} />;
    case "quote":
      return <blockquote dangerouslySetInnerHTML={{ __html: b.html }} />;
    case "list": {
      const items = b.items.map((it, k) => <li key={k} dangerouslySetInnerHTML={{ __html: it.html }} />);
      return b.ordered ? <ol>{items}</ol> : <ul>{items}</ul>;
    }
    case "table":
      return (
        <div className="table-wrap" tabIndex={0} role="region" aria-label={b.caption ?? "Table"} data-lenis-prevent>
          <table>
            {b.caption ? <caption className="type-caption pb-3 text-left text-bone-faint">{b.caption}</caption> : null}
            {b.head.length ? (
              <thead>
                {b.head.map((row, r) => (
                  <tr key={r}>
                    {row.map((c, k) => (
                      <th key={k} scope="col" dangerouslySetInnerHTML={{ __html: c.html }} />
                    ))}
                  </tr>
                ))}
              </thead>
            ) : null}
            <tbody>
              {b.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((c, k) => (
                    <td key={k} dangerouslySetInnerHTML={{ __html: c.html }} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "embed":
      return <Embed provider={b.provider} src={b.src} id={b.id} title={b.title} />;
    default:
      return null;
  }
}

function Images({ items }: { items: Img[] }) {
  if (items.length === 1) {
    const it = items[0];
    return (
      <figure className="not-prose my-10">
        <Photo img={it} sizes="(min-width: 1024px) 760px, 100vw" />
        {it.caption ? <figcaption className="type-caption mt-3 text-bone-faint">{it.caption}</figcaption> : null}
      </figure>
    );
  }
  return (
    <div className={`gallery not-prose my-10 gap-3 ${items.length === 2 ? "columns-2" : "columns-2 md:columns-3"}`}>
      {items.map((it, k) => (
        <figure key={k} className="mb-3 break-inside-avoid">
          <Photo img={it} sizes="(min-width: 1024px) 380px, 50vw" />
          {it.caption ? <figcaption className="type-caption mt-2 text-bone-faint">{it.caption}</figcaption> : null}
        </figure>
      ))}
    </div>
  );
}

/**
 * A numbered sequence (BRIEF.md §7: "the admissions steps as a true numbered sequence"): an ordered
 * list on a rail, each number lit as its step reaches the middle of the screen (CSS scroll-driven,
 * so no script; all lit where that is not supported or motion is reduced).
 */
function Steps({ items }: { items: Para[] }) {
  return (
    <ol className="steps not-prose">
      {items.map((p, k) => (
        <li key={k} className="step">
          <span aria-hidden className="step-n tabular">
            {k + 1}
          </span>
          <p dangerouslySetInnerHTML={{ __html: stripNo(p.html) }} />
        </li>
      ))}
    </ol>
  );
}

function Photo({ img, sizes }: { img: Img; sizes: string }) {
  const media = contentImage(img.src);
  if (!media) {
    return (
      <div className="placeholder-photo flex aspect-[4/3] items-end border border-dashed border-line-strong p-4">
        <p className="type-caption text-bone-faint">Photo to come from MREM{img.alt ? `: ${img.alt}` : ""}</p>
      </div>
    );
  }
  const pic = <Picture media={media} alt={img.alt || media.alt} sizes={sizes} className="bg-[#070707]" />;
  return img.href ? (
    <a href={img.href} target={/^https?:|^\/wp-content\//.test(img.href) ? "_blank" : undefined} rel="noopener" className="block">
      {pic}
    </a>
  ) : (
    pic
  );
}

function Docs({ items }: { items: Doc[] }) {
  return (
    <ul className="docs not-prose my-8 border-t border-line">
      {items.map((d, k) => {
        const file = d.type === "file";
        const ext = file ? d.ext.toUpperCase() : null;
        const external = /^https?:|^\/wp-content\//.test(d.href);
        const inner = (
          <>
            {file ? <FileText aria-hidden size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-bone-faint" /> : null}
            <span className="min-w-0 flex-1 text-bone">{d.label || decodeURIComponent(d.href.split("/").pop() ?? "Document")}</span>
            {ext ? <span className="type-caption shrink-0 text-bone-faint">{ext}</span> : null}
            {external ? <ArrowUpRight aria-hidden size={16} strokeWidth={1.5} className="shrink-0 text-bone-faint" /> : null}
            {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
          </>
        );
        return (
          <li key={k} className="border-b border-line">
            {external ? (
              <a href={d.href} target="_blank" rel="noopener" className="doc-row flex items-start gap-3 py-3.5">
                {inner}
              </a>
            ) : (
              <Link href={d.href} className="doc-row flex items-start gap-3 py-3.5">
                {inner}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
