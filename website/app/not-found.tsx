import Link from "next/link";
import { SECTIONS } from "@/lib/content/sections";
import { SearchButton } from "@/components/palette/SearchButton";
import { TimeOfDay } from "@/components/motion/TimeOfDay";

/** A wrong address: say so plainly, then offer search and the sections. */
export default function NotFound() {
  return (
    <div className="container-site pb-28 pt-[calc(var(--header-h)+88px)]">
      <TimeOfDay time="night" />
      <p className="type-caption text-bone-faint">Error 404</p>
      <h1 className="type-display mt-4 max-w-[16ch] text-bone">This page is not on the MREM site.</h1>
      <p className="type-lead mt-6 max-w-[48ch] text-bone-dim">
        The address may be from the old website, or mistyped. Search for what you need, or start from a section.
      </p>
      <div className="mt-8 inline-flex border border-line-strong">
        <SearchButton />
      </div>
      <ul className="mt-14 grid max-w-3xl grid-cols-2 border-t border-line sm:grid-cols-4">
        {SECTIONS.map((s) => (
          <li key={s.id} className="border-b border-line">
            <Link href={s.href} className="index-row block py-4 text-[1.0625rem] font-medium text-bone">
              <span>{s.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
