import { photo, srcSet } from "@/lib/media";
import { LifeDriver } from "./LifeDriver";

/** The strip runs from noon to night, so it passes through the same day as the page. */
const STRIP = ["ncc-march-past", "main-block-flag", "yoga-day-courts", "arena-kabaddi", "techsphere-main-block", "ignite-stage-dusk", "symphonia-stage", "symphonia-crowd"];

/**
 * Life at MREM (MOTION.md 6.7): a film strip of the college's own photographs that moves sideways
 * as the page scrolls, inside one sticky frame (300vh). Each frame opens large in a lightbox. On a
 * phone the strip is a native swipe row; with reduced motion or without script it is a grid, and
 * each frame is a plain link to the full photograph.
 */
export function Life() {
  const frames = STRIP.flatMap((id) => {
    const p = photo(id);
    return p ? [{ id, p }] : [];
  });
  return (
    <section className="lf" data-section="life" data-light="evening" aria-labelledby="lf-title">
      <div className="lf-stage">
        <div className="lf-head container-site">
          <h2 id="lf-title" className="lf-title">
            Life at MREM
          </h2>
          <p className="lf-intro">Republic Day on parade, yoga on the courts, kabaddi at Arena and Symphonia after dark.</p>
        </div>
        <ul className="lf-strip" aria-label="Photographs from college events">
          {frames.map(({ id, p }) => {
            const full = p.webp.at(-1)!;
            return (
              <li key={id} className="lf-frame" style={{ ["--ar" as string]: `${p.width} / ${p.height}` }}>
                <a className="lf-open" href={full.src} data-full={full.src} data-alt={p.alt} data-caption={p.caption}>
                  <picture>
                    {p.avif ? <source type="image/avif" srcSet={srcSet(p.avif)} sizes="(min-width: 768px) 46vw, 82vw" /> : null}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.webp[0].src}
                      srcSet={srcSet(p.webp)}
                      sizes="(min-width: 768px) 46vw, 82vw"
                      alt={p.alt}
                      width={p.width}
                      height={p.height}
                      loading="lazy"
                      decoding="async"
                      style={{ objectPosition: `${p.focus[0]}% ${p.focus[1]}%`, ...(p.lqip ? { backgroundImage: `url(${p.lqip})` } : {}) }}
                    />
                  </picture>
                </a>
                <p className="lf-caption">{p.caption}</p>
              </li>
            );
          })}
        </ul>
        <div className="lf-rule" aria-hidden="true" />
      </div>
      <dialog className="lf-box" aria-label="Photograph">
        <form method="dialog" className="lf-box-bar">
          <p className="lf-box-caption" />
          <button className="lf-box-close link-light" type="submit">
            Close
          </button>
        </form>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="lf-box-img" alt="" />
      </dialog>
      <LifeDriver />
    </section>
  );
}
