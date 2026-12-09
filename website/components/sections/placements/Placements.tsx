import Link from "next/link";
import { PLACEMENT_DIRECTOR, PLACEMENT_GAP_YEARS, PLACEMENT_ROUTE } from "@/lib/content/record";
import { PlacementsDriver } from "./PlacementsDriver";

/** U+2011, a hyphen that never breaks a year such as 2023-24 across two lines. */
const NB_HYPHEN = String.fromCharCode(0x2011);

/** "2023-24, 2024-25 and 2025-26". */
const listYears = (input: string[]) => {
  const ys = input.map((y) => y.replace("-", NB_HYPHEN));
  return ys.length > 1 ? `${ys.slice(0, -1).join(", ")} and ${ys.at(-1)}` : ys[0];
};

/**
 * Placements (MOTION.md 6.8). MREM has not published placement results for the last three years,
 * so the section shows what it has published: the training route from the first year to the
 * interview. A line of light runs down the route as it is read, and each stop lights as the line
 * reaches it. The missing results are a marked gap, never a number. No pin.
 */
export function Placements() {
  return (
    <section className="pl" data-section="placements" data-light="evening" aria-labelledby="pl-title">
      <div className="pl-grid container-site">
        <div className="pl-head">
          <h2 id="pl-title" className="pl-title">
            Placements
          </h2>
          <p className="pl-intro">Training for a job starts in the first year, not the last. MREM&rsquo;s Training and Placement cell runs it all the way to the interview.</p>
          <p className="pl-who">
            Led by{" "}
            <Link className="pl-who-link" href={PLACEMENT_DIRECTOR.href}>
              {PLACEMENT_DIRECTOR.name}
            </Link>
            , {PLACEMENT_DIRECTOR.role}.
          </p>
        </div>

        <ol className="pl-route">
          {PLACEMENT_ROUTE.map((s) => (
            <li key={s.title} className="pl-stop">
              <p className="pl-when">{s.when}</p>
              <h3 className="pl-stop-title">{s.title}</h3>
              <p className="pl-stop-text">{s.text}</p>
            </li>
          ))}
        </ol>

        <div className="pl-gap" role="note" aria-labelledby="pl-gap-title">
          <p className="pl-gap-mark">Not yet published</p>
          <h3 id="pl-gap-title" className="pl-gap-title">
            Placement results for {listYears(PLACEMENT_GAP_YEARS)}
          </h3>
          <p className="pl-gap-text">MREM has not put its results for these years online. They will be listed here by year and branch, with the recruiters, once the college does.</p>
          <Link className="pl-gap-link" href="/placements">
            How the placement cell works
          </Link>
        </div>
      </div>
      <PlacementsDriver />
    </section>
  );
}
