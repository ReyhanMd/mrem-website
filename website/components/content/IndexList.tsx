import Link from "next/link";

type Item = { title: string; path: string; hint?: string };

/**
 * A section's index: its pages as a list of large lines, not cards. Hover passes the light along
 * the row's rule. Two columns on wide screens when the list is long.
 */
export function IndexList({ items, heading }: { items: Item[]; heading?: string }) {
  if (!items.length) return null;
  const long = items.length > 8;
  return (
    <section aria-label={heading ?? "Pages in this section"} className="mt-4">
      {heading ? <h2 className="type-h3 mb-6 text-bone">{heading}</h2> : null}
      <ul className={`index-list border-t border-line ${long ? "lg:columns-2 lg:gap-x-12" : ""}`}>
        {items.map((it) => (
          <li key={it.path} className="break-inside-avoid border-b border-line">
            <Link href={it.path} className="index-row group flex flex-col gap-1 py-4 md:flex-row md:items-baseline md:justify-between md:gap-6 md:py-5">
              <span className="text-[1.1875rem] font-medium leading-snug text-bone md:text-[1.3125rem]">{it.title}</span>
              {it.hint ? <span className="type-caption text-bone-faint md:max-w-[44ch] md:shrink-0">{it.hint}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
