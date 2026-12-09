import Link from "next/link";
import type { CSSProperties } from "react";
import type { MotifKey } from "@/lib/content/programme-notes";
import { Motif, motifSpan } from "@/components/sections/programmes/Motif";
import { FigureDriver } from "./FigureDriver";

type Crumb = { title: string; path: string };
type Figure = { motif: MotifKey; caption: string };

/**
 * The top of every inner page: where you are, the page's name, and one line on what it holds.
 * The rule beneath it is lit where the sun stands for this section. A department page adds its
 * discipline's line figure beside the title, drawn in rim light as the page opens and scrolls.
 */
export function PageHeader({ title, crumbs, summary, figure }: { title: string; crumbs: Crumb[]; summary?: string; figure?: Figure }) {
  const long = title.length > 38;
  const text = (
    <>
      {crumbs.length ? (
        <nav aria-label="Breadcrumb" className="mb-6 md:mb-8">
          <ol className="type-small flex flex-wrap items-center gap-x-2 gap-y-1 font-normal text-bone-faint">
            {crumbs.map((c, i) => (
              <li key={c.path} className="flex items-center gap-2">
                {i > 0 ? (
                  <span aria-hidden className="text-line-strong">
                    /
                  </span>
                ) : null}
                <Link href={c.path} className="link-light transition-colors hover:text-bone">
                  {c.title}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      ) : null}
      <h1 className={`page-title max-w-[22ch] text-bone ${long || figure ? "type-h2" : "type-display"}`}>{title}</h1>
      {summary ? <p className="type-lead mt-6 max-w-[52ch] text-bone-dim md:mt-8">{summary}</p> : null}
    </>
  );

  if (!figure) {
    return <header className="container-site pb-10 pt-[calc(var(--header-h)+56px)] md:pb-14 md:pt-[calc(var(--header-h)+88px)]">{text}</header>;
  }
  return (
    <header className="dp-head container-site pb-10 pt-[calc(var(--header-h)+40px)] md:pb-14 md:pt-[calc(var(--header-h)+72px)]">
      <div className="dp-text">{text}</div>
      <figure className="dp-fig">
        <div className="dp-plate" style={{ "--span": motifSpan(figure.motif) } as CSSProperties}>
          <Motif name={figure.motif} className="dp-motif" pulse />
        </div>
        <figcaption className="dp-cap type-caption">{figure.caption}</figcaption>
        <FigureDriver />
      </figure>
    </header>
  );
}
