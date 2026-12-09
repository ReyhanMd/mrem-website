import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { getAllPaths, getBreadcrumbs, getChildren, getRoute, getSiblings } from "@/lib/content/loader";
import { sectionById } from "@/lib/content/sections";
import { DEPARTMENT_FIGURES } from "@/lib/content/programme-notes";
import { departmentPages } from "@/lib/content/departments";
import { Blocks, visibleBlocks } from "@/components/content/Blocks";
import { IndexList } from "@/components/content/IndexList";
import { LocalNav } from "@/components/content/LocalNav";
import { PageHeader } from "@/components/content/PageHeader";
import { TimeOfDay } from "@/components/motion/TimeOfDay";

type Params = { slug: string[] };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return getAllPaths()
    .filter((p) => p !== "/")
    .map((p) => ({ slug: p.split("/").filter(Boolean) }));
}

/** BRIEF.md §7: the showcase tier gets richer motion; the utility tier (students, trust, admissions) stays calm. */
const SHOWCASE = new Set(["about", "programmes", "campus", "placements", "research"]);

const pathOf = (slug: string[]) => "/" + slug.map(decodeURIComponent).join("/");

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" });

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const path = pathOf((await params).slug);
  const e = getRoute(path);
  if (!e) return {};
  const meta = sectionById(e.section);
  const firstPara = e.blocks.find((b) => b.type === "paragraph" && b.text.length > 60);
  const text = firstPara && "text" in firstPara ? firstPara.text : (meta?.href === path ? meta.summary : undefined);
  const description = text ? (text.length > 158 ? text.slice(0, 155).replace(/\s+\S*$/, "") + "…" : text) : undefined;
  return { title: e.title, description, alternates: { canonical: path } };
}

export default async function Page({ params }: { params: Promise<Params> }) {
  const path = pathOf((await params).slug);
  const entry = getRoute(path);
  if (!entry) notFound();

  const section = sectionById(entry.section);
  const isRoot = section?.href === path;
  const crumbs = getBreadcrumbs(path).map((c) => ({ title: c.title, path: c.path }));
  const figure = DEPARTMENT_FIGURES[path];
  // a department lists its own pages in the brief's order, with the head of the department named
  const children = figure ? departmentPages(path) : getChildren(path).map((c) => ({ title: c.title, path: c.path }));
  const parent = entry.parent ? getRoute(entry.parent) : undefined;
  // The pages beside this one, led by the page they belong to.
  const siblings = isRoot || !parent ? [] : [{ title: parent.title, path: parent.path }, ...getSiblings(path).map((s) => ({ title: s.title, path: s.path }))];
  const parentTitle = parent?.title ?? section?.label ?? "";
  const navLabel = entry.parent === section?.href ? (section?.label ?? parentTitle) : parentTitle;
  const hasLocal = siblings.length >= 3;
  // a page whose old body was only labels with nothing under them has nothing to show
  const hasBody = visibleBlocks(entry.blocks, entry.title).length > 0;

  // The newest date the old site gives for any record that fed this page.
  const modified = entry.sources
    .map((s) => s.modified)
    .filter((m): m is string => Boolean(m))
    .sort()
    .pop();

  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div className="page" data-tier={SHOWCASE.has(entry.section) ? "showcase" : "utility"}>
        <TimeOfDay time={section?.time ?? "plain"} />
        <PageHeader title={entry.title} crumbs={crumbs} summary={isRoot ? section?.summary : undefined} figure={figure} />
        <div className="container-site">
          <div aria-hidden className="page-rule" />
        </div>

        <div className="container-site grid gap-x-8 pb-24 pt-10 md:pt-14 lg:grid-cols-12">
          {hasLocal ? (
            <aside className="min-w-0 lg:col-span-3">
              <LocalNav items={siblings} current={path} label={navLabel} />
            </aside>
          ) : null}

          <article className={`min-w-0 ${hasLocal ? "lg:col-span-9 xl:col-span-8" : "lg:col-span-10"}`}>
            {hasBody ? <Blocks blocks={entry.blocks} title={entry.title} /> : null}

            {children.length ? (
              <div className={hasBody ? "mt-16" : ""}>
                <IndexList items={children} heading={figure ? "In this department" : hasBody ? `More in ${entry.title}` : undefined} />
              </div>
            ) : null}

            {!hasBody && !children.length ? (
              <p className="type-lead max-w-[52ch] text-bone-dim">
                MREM has not published this page yet. For now, call the office or write to the address in the footer.
              </p>
            ) : null}

            {modified ? (
              <p className="source-line type-caption mt-16 text-bone-faint">Last updated {dateFmt.format(new Date(modified))}.</p>
            ) : null}
          </article>
        </div>
      </div>
    </ViewTransition>
  );
}
