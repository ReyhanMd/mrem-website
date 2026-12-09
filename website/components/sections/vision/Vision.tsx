import { Fragment } from "react";
import { getVisionMission } from "@/lib/content/loader";
import { film, srcSet } from "@/lib/media";
import { VisionDriver } from "./VisionDriver";

/**
 * Vision and mission (MOTION.md 6.4). The vision fills with light word by word as it passes; MREM's
 * own flag film runs beside it, scrubbed by the same scroll; the three missions then stack, each
 * panel settling over the last. Text is verbatim from the college's page and fully lit without
 * JavaScript or with reduced motion.
 */
export function Vision() {
  const { vision, missions } = getVisionMission();
  const launch = film("launch");
  const words = vision.split(/\s+/);

  return (
    <section className="vm" data-section="vision" data-light="morning" aria-labelledby="vm-vision">
      <div className="vm-grid container-site">
        <div className="vm-text">
          <h2 id="vm-vision" className="vm-label">
            Vision
          </h2>
          <p className="vm-statement" style={{ ["--n" as string]: words.length }}>
            {words.map((w, i) => (
              <Fragment key={i}>
                <span className="vm-w" style={{ ["--i" as string]: i }}>
                  {w}
                </span>{" "}
              </Fragment>
            ))}
          </p>

          <h2 className="vm-label vm-label-mission">Mission</h2>
          <ol className="vm-missions">
            {missions.map((m, i) => (
              <li key={m.label} className="vm-panel" style={{ ["--k" as string]: i }}>
                <div className="vm-panel-in">
                  <h3 className="vm-panel-title">{m.label}</h3>
                  <p className="vm-panel-text">{m.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {launch ? (
          <figure className="vm-film">
            <div className="vm-frame">
              <picture>
                {launch.poster.avif ? <source type="image/avif" srcSet={srcSet(launch.poster.avif)} sizes="(min-width: 768px) 32vw, 100vw" /> : null}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="vm-poster"
                  src={launch.poster.webp.at(-1)!.src}
                  srcSet={srcSet(launch.poster.webp)}
                  sizes="(min-width: 768px) 32vw, 100vw"
                  alt=""
                  width={launch.width}
                  height={launch.height}
                  loading="lazy"
                  decoding="async"
                  style={{ backgroundImage: `url(${launch.poster.lqip})` }}
                />
              </picture>
              {/* a scrub surface only: without script or with reduced motion the poster above stands in */}
              <video className="vm-video" muted playsInline preload="none" width={launch.width} height={launch.height} aria-hidden="true" tabIndex={-1}>
                {launch.mobile ? <source src={launch.mobile} type="video/mp4" media="(max-width: 767px)" /> : null}
                <source src={launch.src} type="video/mp4" />
              </video>
            </div>
            <figcaption className="vm-caption">{launch.poster.alt} From the opening film of MREM&rsquo;s campus app.</figcaption>
          </figure>
        ) : null}
      </div>
      <VisionDriver />
    </section>
  );
}
