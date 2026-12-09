import Link from "next/link";
import { getProgrammes } from "@/lib/content/loader";
import { FIRST_YEAR, PROGRAMME_NOTES, type ProgrammeNote } from "@/lib/content/programme-notes";
import { Motif } from "./Motif";
import { ProgrammesDriver } from "./ProgrammesDriver";

type Item = { id: string; short: string; name: string; intake?: number; href: string; cta: string; note: ProgrammeNote };

/**
 * Programmes explorer (MOTION.md 6.5, DESIGN.md §4.3 wireframe). On a wide screen the section pins
 * for 280vh: scrolling moves the light down the list, and the detail pane wipes to the programme's own
 * line drawing. Rows are buttons that jump to their beat; arrow keys move between them. On a phone
 * the list is a strip of choices over a swipeable row of panes, with no pin. With reduced motion or
 * without script, every pane is shown in a plain grid. Intakes are MREM's published figures.
 */
export function Programmes() {
  const { programmes } = getProgrammes();
  const items: Item[] = programmes.flatMap((p) => {
    const note = PROGRAMME_NOTES[p.short];
    if (!note) return [];
    const mtech = note.motif === "mtech";
    return [{ id: note.motif, short: p.short, name: p.name, intake: p.intake, href: mtech ? "/admissions" : p.href, cta: mtech ? "Ask admissions" : "See the department", note }];
  });
  items.push({ id: "hs", short: FIRST_YEAR.name, name: FIRST_YEAR.name, href: FIRST_YEAR.href, cta: "See the department", note: FIRST_YEAR.note });

  const groups = [
    { id: "ug", label: "B.Tech, four years", items: items.filter((i) => i.note.level.startsWith("B.Tech")) },
    { id: "pg", label: "Postgraduate", items: items.filter((i) => i.note.motif === "mba" || i.note.motif === "mtech") },
    { id: "fy", label: "First year, every branch", items: items.filter((i) => i.note.motif === "hs") },
  ];
  const order = groups.flatMap((g) => g.items);
  const ug = groups[0].items.length;

  return (
    <section className="px" data-section="programmes" data-light="afternoon" aria-labelledby="px-title">
      <div className="px-head container-site">
        <h2 id="px-title" className="px-title">
          Programmes
        </h2>
        <p className="px-intro">
          {ug === 8 ? "Eight" : ug} B.Tech branches, an MBA and an M.Tech in Structural Engineering. Seat numbers are the yearly intake MREM publishes.
        </p>
      </div>

      <div className="px-track">
        <div className="px-stage container-site">
          <div className="px-index" role="group" aria-label="Choose a programme">
            {groups.map((g) => (
              <div className="px-group" key={g.id}>
                <p className="px-group-label" id={`px-g-${g.id}`}>
                  {g.label}
                </p>
                <ul aria-labelledby={`px-g-${g.id}`}>
                  {g.items.map((it) => {
                    const i = order.indexOf(it);
                    return (
                      <li key={it.id}>
                        <button type="button" className="px-row" data-i={i} aria-controls={`px-${it.id}`} aria-current={i === 0 ? "true" : undefined}>
                          <span className="px-row-name">{it.short}</span>
                          {it.intake ? (
                            <span className="px-row-n">
                              {it.intake}
                              <span className="sr-only"> seats</span>
                            </span>
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          <div className="px-panes" data-dir="down">
            {order.map((it, i) => (
              <article key={it.id} id={`px-${it.id}`} className="px-pane" data-active={i === 0 ? "" : undefined} aria-labelledby={`px-n-${it.id}`}>
                <div className="px-art">
                  <Motif name={it.note.motif} pulse />
                </div>
                <div className="px-body">
                  <h3 id={`px-n-${it.id}`} className="px-name" data-long={it.name.length > 48 ? "" : undefined}>
                    {it.name}
                  </h3>
                  <p className="px-facts">
                    {it.note.level}.{it.intake ? ` ${it.intake} seats a year.` : ""}
                    {it.note.since ? ` Since ${it.note.since}.` : ""}
                  </p>
                  <p className="px-line">{it.note.line}</p>
                  <Link className="px-link link-light" href={it.href}>
                    {it.cta}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
      <ProgrammesDriver />
    </section>
  );
}
