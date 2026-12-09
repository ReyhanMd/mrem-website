import Link from "next/link";
import { RECORD, RECORD_MORE, RECORD_YEARS, type RecordRow } from "@/lib/content/record";
import { RecordDriver } from "./RecordDriver";

const short = (y: string) => `${y.slice(2, 4)}–${y.slice(5)}`;

/** Which of the record's year columns a row covers: separate documents, or one continuous span. */
const cells = (row: RecordRow) =>
  RECORD_YEARS.map((y, i) => {
    if (row.span) {
      const a = RECORD_YEARS.indexOf(row.span[0]);
      const b = RECORD_YEARS.indexOf(row.span[1]);
      return { y, on: i >= a && i <= b, edge: i === a ? "start" : i === b ? "end" : i > a && i < b ? "mid" : undefined };
    }
    return { y, on: row.years.includes(y), edge: undefined };
  });

const describe = (row: RecordRow) =>
  row.span ? `Accredited for ${row.span[0]} to ${row.span[1]}.` : `Documents published for ${row.years.join(", ")}.`;

/**
 * On the record (MOTION.md 6.11, the trust strip). Each approval, accreditation and report is a row
 * with a rail of academic years: a lit cell is a year MREM has published a document for, and the
 * NBA cycle runs as one bar. Nothing is graded or ranked that MREM has not published. The rails
 * fill left to right once, when the list comes into view; without script they are simply lit.
 */
export function Record() {
  return (
    <section className="rc" data-section="trust" data-light="night" aria-labelledby="rc-title">
      <div className="container-site">
        <h2 id="rc-title" className="rc-title">
          On the record
        </h2>
        <p className="rc-intro">Approvals, accreditation and audits, and the years MREM has published each one for. Every row opens the documents.</p>

        <div className="rc-table">
          <div className="rc-axis" aria-hidden="true">
            <span className="rc-axis-years">
              {RECORD_YEARS.map((y) => (
                <span key={y}>{short(y)}</span>
              ))}
            </span>
          </div>
          <ul className="rc-rows">
            {RECORD.map((row, r) => (
              <li key={row.body} className="rc-row" style={{ ["--r" as string]: r }}>
                <Link className="rc-row-link" href={row.href}>
                  <span className="rc-body">{row.body}</span>
                  <span className="rc-says">
                    {row.says}
                    <span className="rc-open">{row.link}</span>
                  </span>
                  <span className="rc-rail" role="img" aria-label={describe(row)}>
                    {cells(row).map((c, i) => (
                      <span key={c.y} className="rc-cell" data-on={c.on ? "" : undefined} data-edge={c.edge} style={{ ["--i" as string]: i }} />
                    ))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <ul className="rc-more">
          {RECORD_MORE.map((m) => (
            <li key={m.href}>
              <Link className="rc-more-link" href={m.href}>
                {m.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <RecordDriver />
    </section>
  );
}
