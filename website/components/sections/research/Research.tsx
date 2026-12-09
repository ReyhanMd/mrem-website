import Link from "next/link";
import { CHAPTERS, INCUBATION, MOU_HREF, MOU_PARTNERS, RESEARCH_UNITS } from "@/lib/content/record";
import { ResearchDriver } from "./ResearchDriver";

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen"];
const say = (n: number) => WORDS[n] ?? String(n);

/**
 * Research and partners (MOTION.md 6.9). The incubation centre's aim, quoted as MREM wrote it;
 * the research units as a ruled list; the professional bodies as a wall of their own initials,
 * each opening to its full name; the industry MoUs as plain names. No logos: MREM has not supplied
 * them, and an acronym set in type cannot be mistaken for an endorsement.
 */
export function Research() {
  return (
    <section className="rs" data-section="research" data-light="evening" aria-labelledby="rs-title">
      <div className="container-site">
        <h2 id="rs-title" className="rs-title">
          Research and partners
        </h2>
        <p className="rs-intro">
          An incubation centre, a centre of excellence, {say(CHAPTERS.length)} professional bodies and {say(MOU_PARTNERS.length)} industry agreements.
        </p>

        <figure className="rs-aim">
          <blockquote className="rs-aim-quote">
            <p>&ldquo;{INCUBATION.aim}&rdquo;</p>
          </blockquote>
          <figcaption className="rs-aim-by">
            The aim of MREM&rsquo;s Innovation and Incubation Centre. {INCUBATION.after}{" "}
            <Link className="rs-link" href={INCUBATION.href}>
              The incubation centre
            </Link>
          </figcaption>
        </figure>

        <ul className="rs-units">
          {RESEARCH_UNITS.map((u) => (
            <li key={u.name} className="rs-unit">
              <Link className="rs-unit-link" href={u.href}>
                <span className="rs-unit-name">{u.name}</span>
                <span className="rs-unit-where">{u.where}</span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="rs-split">
          <div className="rs-bodies">
            <h3 className="rs-sub" id="rs-bodies">
              Professional bodies
            </h3>
            <ul className="rs-wall" aria-labelledby="rs-bodies">
              {CHAPTERS.map((c) => (
                <li key={c.short}>
                  <Link className="rs-body" href={c.href}>
                    <abbr className="rs-short" title={c.name}>
                      {c.short}
                    </abbr>
                    <span className="rs-full">
                      {c.name}
                      {c.note ? <span className="rs-note">{c.note}</span> : null}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="rs-mous">
            <h3 className="rs-sub" id="rs-mous">
              Industry MoUs
            </h3>
            <ul className="rs-mou-list" aria-labelledby="rs-mous">
              {MOU_PARTNERS.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
            <Link className="rs-link" href={MOU_HREF}>
              Collaborations and MoUs
            </Link>
          </div>
        </div>
      </div>
      <ResearchDriver />
    </section>
  );
}
