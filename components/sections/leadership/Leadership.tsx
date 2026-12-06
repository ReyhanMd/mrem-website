import Link from "next/link";
import { LEADERS } from "@/lib/content/record";
import { contentImage, photo, type MediaEntry } from "@/lib/media";
import { Picture } from "@/components/ui/Picture";
import { LeadershipDriver } from "./LeadershipDriver";

/** The portraits MREM publishes on each leader's page, with where the face sits in the frame. */
const PORTRAIT: Record<string, { media: MediaEntry | undefined; focus: [number, number]; alt: string }> = {
  chairman: { media: contentImage("https://mrem.ac.in/wp-content/uploads/2024/07/chairman.png"), focus: [34, 30], alt: "Sri V. Malla Reddy, Chairman of MREM." },
  principal: { media: photo("principal"), focus: [50, 42], alt: "Dr. M. Sreedhar Reddy, Principal, at his desk." },
  secretary: { media: photo("secretary"), focus: [56, 40], alt: "Sri V. Kista Reddy, Secretary, at his desk." },
};

/**
 * Leadership (MOTION.md 6.10). Three portraits at three sizes, the chairman's the largest; each
 * photograph drifts slowly inside its frame as the page moves (--py), the only motion here.
 * Quotation marks appear only around the principal's own words; the other lines are MREM's
 * description of each leader, condensed.
 */
export function Leadership() {
  return (
    <section className="ld" data-section="leadership" data-light="evening" aria-labelledby="ld-title">
      <div className="container-site">
        <h2 id="ld-title" className="ld-title">
          Leadership
        </h2>
        <div className="ld-grid">
          {LEADERS.map((l) => {
            const p = PORTRAIT[l.id];
            return (
              <article key={l.id} className="ld-person" data-id={l.id} aria-labelledby={`ld-${l.id}`}>
                {p?.media ? (
                  <div className="ld-frame">
                    <Picture media={p.media} alt={p.alt} focus={p.focus} fill sizes={l.id === "chairman" ? "(min-width: 900px) 560px, 100vw" : "(min-width: 900px) 46vw, 100vw"} />
                  </div>
                ) : null}
                <div className="ld-text">
                  <h3 id={`ld-${l.id}`} className="ld-name">
                    {l.name}
                  </h3>
                  <p className="ld-role">{l.role}</p>
                  {l.meta ? <p className="ld-meta">{l.meta}</p> : null}
                  {l.quote ? (
                    <blockquote className="ld-quote">
                      <p>&ldquo;{l.quote}&rdquo;</p>
                    </blockquote>
                  ) : null}
                  <p className="ld-line">{l.line}</p>
                  <Link className="ld-link" href={l.href}>
                    About the {l.role.toLowerCase()}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
      <LeadershipDriver />
    </section>
  );
}
