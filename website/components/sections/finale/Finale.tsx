import Link from "next/link";
import { heroFilm } from "@/lib/media";
import { formatPhone, siteConfig, telHref } from "@/lib/site";
import { ApplyButton } from "@/components/layout/ApplyButton";
import { FinaleDriver } from "./FinaleDriver";

/**
 * The admissions finale (MOTION.md 6.13). The page ends where it began: the drawing of the main
 * block at night, its windows coming on as the section arrives (--on). Then the one thing to do,
 * Apply, with the documents a family checks first and the three admissions numbers to call.
 */
export function Finale() {
  const film = heroFilm();
  const land = film?.land.stills.find((s) => s.key === "night");
  const port = film?.port.stills.find((s) => s.key === "night");
  const { admissions, contact, address } = siteConfig;

  return (
    <section className="fn" data-section="finale" data-light="night" aria-labelledby="fn-title">
      {land ? (
        <div className="fn-art" aria-hidden="true">
          <picture>
            {port ? <source media="(max-aspect-ratio: 3/4)" type="image/avif" srcSet={port.avif} /> : null}
            {port ? <source media="(max-aspect-ratio: 3/4)" type="image/webp" srcSet={port.webp} /> : null}
            <source type="image/avif" srcSet={land.avif} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="fn-img" src={land.webp} alt="" width={film!.land.width} height={film!.land.height} loading="lazy" decoding="async" />
          </picture>
        </div>
      ) : null}

      <div className="fn-in container-site">
        <h2 id="fn-title" className="fn-title">
          Admissions for {admissions.year} are open.
        </h2>
        <p className="fn-lead">Eight B.Tech branches, an MBA and an M.Tech. Apply online, or call the admissions office and ask.</p>

        <div className="fn-act">
          <div className="fn-magnet">
            <ApplyButton size="lg" />
          </div>
          <a className="fn-enquire" href={admissions.enquiryUrl} target="_blank" rel="noopener">
            Send an enquiry<span className="sr-only"> (opens a form in a new tab)</span>
          </a>
        </div>

        <div className="fn-cols">
          <nav className="fn-docs" aria-labelledby="fn-docs">
            <h3 id="fn-docs" className="fn-sub">
              Before you apply
            </h3>
            <ul>
              <li>
                <Link href="/admissions/fee-structure">Fee structure</Link>
              </li>
              <li>
                <Link href={admissions.cutRanksPath}>EAPCET cut ranks, {admissions.cutRanksYear}</Link>
              </li>
              <li>
                <Link href="/programmes">Programmes and intake</Link>
              </li>
              <li>
                <Link href="/admissions">How admission works</Link>
              </li>
            </ul>
          </nav>
          <div className="fn-call">
            <h3 className="fn-sub">Call admissions</h3>
            <ul>
              {contact.admissionsPhones.map((p) => (
                <li key={p}>
                  <a className="fn-phone" href={telHref(p)}>
                    {formatPhone(p)}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <address className="fn-where">
            <h3 className="fn-sub">Find us</h3>
            {address.lines.map((l) => (
              <span key={l}>{l}</span>
            ))}
            <a className="fn-map" href={address.mapsUrl} target="_blank" rel="noopener">
              Open in Maps<span className="sr-only"> (new tab)</span>
            </a>
            <a className="fn-mail" href={`mailto:${contact.email}`}>
              {contact.email}
            </a>
          </address>
        </div>

        {land ? <p className="fn-note">The picture is of the 3D model of MREM&rsquo;s campus before dawn, not a photograph.</p> : null}
      </div>
      <FinaleDriver />
    </section>
  );
}
