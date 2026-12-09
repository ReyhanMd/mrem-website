import Link from "next/link";
import { CARE, STATIONS, type Station } from "@/lib/content/campus";
import { contentImage, srcSet } from "@/lib/media";
import { CampusDriver } from "./CampusDriver";

/**
 * Campus (MOTION.md 6.6, revised in Phase 3): MREM's own photographs open like windows as they pass,
 * bleeding off alternate edges, with the facts beside them; the library is told in type alone, and
 * the care the college provides closes the section. No pin. The same order on a phone, stacked.
 */
export function Campus() {
  return (
    <section className="cw" data-section="campus" data-light="afternoon" aria-labelledby="cw-title">
      <div className="container-site">
        <h2 id="cw-title" className="cw-title">
          Campus
        </h2>
        <p className="cw-intro">Ten acres at Medchal, off the Hyderabad–Nagpur highway. What the day here runs on.</p>

        <div className="cw-list">
          {STATIONS.map((s) => (s.photo ? <PhotoStation key={s.id} s={s} /> : <TypeStation key={s.id} s={s} />))}
          <div className="cw-care">
            {CARE.map((c) => (
              <div key={c.id} className="cw-care-item">
                <h3 className="cw-h3">{c.title}</h3>
                <p className="cw-text">{c.text}</p>
                <Link className="cw-link link-light" href={c.href}>
                  {c.link}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
      <CampusDriver />
    </section>
  );
}

function PhotoStation({ s }: { s: Station }) {
  const img = contentImage(s.photo!);
  return (
    <article className="cw-station" data-side={s.side}>
      <figure className="cw-photo">
        {img ? (
          <picture>
            {img.avif ? <source type="image/avif" srcSet={srcSet(img.avif)} sizes="(min-width: 900px) 60vw, 100vw" /> : null}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={img.webp.at(-1)!.src}
              srcSet={srcSet(img.webp)}
              sizes="(min-width: 900px) 60vw, 100vw"
              alt={s.alt ?? ""}
              width={img.width}
              height={img.height}
              loading="lazy"
              decoding="async"
              style={img.lqip ? { backgroundImage: `url(${img.lqip})` } : undefined}
            />
          </picture>
        ) : (
          <div className="cw-missing">Photograph to come from MREM</div>
        )}
      </figure>
      <div className="cw-copy">
        <h3 className="cw-h3">{s.title}</h3>
        <p className="cw-text">{s.text}</p>
        <Link className="cw-link link-light" href={s.href}>
          {s.link}
        </Link>
      </div>
    </article>
  );
}

function TypeStation({ s }: { s: Station }) {
  return (
    <article className="cw-type">
      <h3 className="cw-big">{s.title}</h3>
      <div className="cw-type-side">
        <p className="cw-text">{s.text}</p>
        <Link className="cw-link link-light" href={s.href}>
          {s.link}
        </Link>
      </div>
    </article>
  );
}
