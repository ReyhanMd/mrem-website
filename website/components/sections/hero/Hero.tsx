import Link from "next/link";
import { heroFilm } from "@/lib/media";
import { siteConfig } from "@/lib/site";
import { ApplyButton } from "@/components/layout/ApplyButton";
import { HeroStage } from "./HeroStage";

/**
 * Hero: First Light (DESIGN.md §4.3, MOTION.md 6.2). A pinned 300vh section (220vh on phones) whose
 * scroll runs the rendered film of MREM's main block from night to morning. All text is server
 * HTML and readable without JavaScript; reduced motion gets three still frames instead of the scrub.
 */
export function Hero() {
  const film = heroFilm();
  // "We give wings" / "to your dreams."
  const words = siteConfig.slogan.split(" ");
  const first = words.slice(0, 3).join(" ");
  const second = `${words.slice(3).join(" ")}.`;
  const stills = film?.land.stills ?? [];

  return (
    <section className="hero" data-light="hero" aria-labelledby="hero-title">
      <div className="hero-stage">
        <div className="hero-film">
          {film ? (
            <picture>
              {/* reduced motion holds the morning frame; everyone else starts on the night frame */}
              <source media="(prefers-reduced-motion: reduce) and (max-aspect-ratio: 3/4)" type="image/avif" srcSet={film.port.stills[2]?.avif} />
              <source media="(prefers-reduced-motion: reduce)" type="image/avif" srcSet={film.land.stills[2]?.avif} />
              <source media="(max-aspect-ratio: 3/4)" type="image/avif" srcSet={film.port.poster.avif} />
              <source media="(max-aspect-ratio: 3/4)" type="image/webp" srcSet={film.port.poster.webp} />
              <source type="image/avif" srcSet={film.land.poster.avif} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="hero-poster" src={film.land.poster.webp} alt="" width={film.land.width} height={film.land.height} fetchPriority="high" decoding="async" />
            </picture>
          ) : null}
          {film ? <HeroStage frames={film.frames} land={pick(film.land, film.version)} port={pick(film.port, film.version)} /> : null}
        </div>
        <div className="hero-shade" aria-hidden="true" />

        <div className="hero-title">
          <h1 id="hero-title">
            <span className="hero-wordmark">MREM</span>{" "}
            <span className="hero-horizon" aria-hidden="true" />
            <span className="hero-name">{siteConfig.name}, Medchal, Hyderabad</span>
          </h1>
          <div className="hero-actions">
            <ApplyButton size="lg" className="max-sm:hidden" />
            <Link href="/programmes" className="link-light text-[1.0625rem] font-medium text-bone">
              See the programmes
            </Link>
          </div>
        </div>

        <p className="hero-slogan container-site">
          <span className="hero-line">
            <span>{first}</span>
          </span>
          <span className="hero-line">
            <span>{second}</span>
          </span>
        </p>

        <p className="hero-note container-site">A 3D model of MREM&rsquo;s campus, built from the college&rsquo;s own photographs and drone film. Not a photograph.</p>
      </div>

      {stills.length === 3 ? (
        <div className="hero-stills container-site">
          <p className="hero-stills-note">A 3D model of MREM&rsquo;s campus, built from the college&rsquo;s own photographs and drone film, from before dawn to morning.</p>
          {stills.slice(0, 2).map((s) => (
            <figure key={s.key}>
              <picture>
                <source type="image/avif" srcSet={s.avif} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.webp} alt="" width={film!.land.width} height={film!.land.height} loading="lazy" decoding="async" />
              </picture>
              <figcaption>{s.alt}</figcaption>
            </figure>
          ))}
        </div>
      ) : null}
    </section>
  );
}

const pick = (v: { base: string; width: number; height: number }, version?: string) => ({ base: v.base, width: v.width, height: v.height, v: version });
