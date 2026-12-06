import { getProgrammes } from "@/lib/content/loader";
import { BreathDriver } from "./BreathDriver";

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

/**
 * The college in one breath (MOTION.md 6.3): the one screen where the light takes the whole frame.
 * Black type on a saffron-gold flood, and a single count-in on the B.Tech intake (the sum of the
 * published branch intakes). No pin. Reduced motion and no script: the flood at full, the number set.
 */
export function Breath() {
  const { programmes } = getProgrammes();
  const ug = programmes.filter((p) => p.level === "ug");
  const seats = ug.reduce((sum, p) => sum + p.intake, 0);
  const mba = programmes.find((p) => p.short === "MBA")?.intake;
  const mtech = programmes.find((p) => p.short === "M.Tech Structural Engineering")?.intake;

  return (
    <section className="br" data-section="breath" data-light="noon" aria-labelledby="br-title">
      <div className="br-flood" aria-hidden="true" />
      <div className="br-in container-site">
        <h2 id="br-title" className="br-big">
          <span className="br-n" aria-hidden="true">
            {/* the final figure holds the width so the line never reflows while it counts */}
            <span className="br-n-hold">{seats}</span>
            <span className="br-count" data-to={seats}>
              {seats}
            </span>
          </span>
          <span className="sr-only">{seats}</span> B.Tech seats a year, across {WORDS[ug.length] ?? ug.length} branches.
        </h2>
        <p className="br-more">
          {mba} in the MBA and {mtech} in the M.Tech. Since 2008, on ten acres at Medchal, 25 km from Secunderabad railway station.
        </p>
      </div>
      <BreathDriver />
    </section>
  );
}
