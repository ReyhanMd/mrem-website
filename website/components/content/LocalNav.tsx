import Link from "next/link";

type Item = { title: string; path: string };

/**
 * "In this section": the pages beside this one. A sticky column on desktop; on phones a disclosure
 * placed above the content so it never pushes the page down.
 */
export function LocalNav({ items, current, label }: { items: Item[]; current: string; label: string }) {
  if (items.length < 2) return null;
  const list = (
    <ul className="space-y-0.5">
      {items.map((it) => {
        const here = it.path === current;
        return (
          <li key={it.path}>
            <Link href={it.path} aria-current={here ? "page" : undefined} className="local-link type-small block py-1.5 pl-4 font-normal">
              {it.title}
            </Link>
          </li>
        );
      })}
    </ul>
  );
  return (
    <>
      <details className="local-nav-mobile mb-10 border-y border-line lg:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 text-[0.9375rem] font-medium text-bone">
          In {label}
          <span aria-hidden className="mobile-section-mark" />
        </summary>
        <nav aria-label={`In ${label}`} className="pb-4">
          {list}
        </nav>
      </details>
      <nav aria-label={`In ${label}`} className="local-nav sticky top-[calc(var(--header-h)+32px)] hidden max-h-[calc(100dvh-var(--header-h)-64px)] overflow-y-auto pr-4 lg:block" data-lenis-prevent>
        <p className="type-caption mb-3 pl-4 text-bone-faint">In {label}</p>
        {list}
      </nav>
    </>
  );
}
