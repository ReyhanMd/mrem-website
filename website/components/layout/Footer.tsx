import Link from "next/link";
import { QUICK_LINKS, SECTIONS } from "@/lib/content/sections";
import { formatPhone, siteConfig, telHref } from "@/lib/site";
import { Seal } from "@/components/ui/Seal";
import { ApplyButton } from "./ApplyButton";

const isFile = (href: string) => href.startsWith("/wp-content/");
const year = new Date().getFullYear();

/** Each section's links for the sitemap: its own page first, then the curated links, without repeats. */
const sitemap = SECTIONS.map((s) => {
  const seen = new Set<string>([s.href]);
  const links = s.groups.flatMap((g) => g.links).filter((l) => (seen.has(l.href) ? false : (seen.add(l.href), true)));
  return { ...s, links: s.id === "trust" ? links : links.slice(0, 7) };
});

/**
 * The footer (BRIEF.md §6.14): night falls. It holds the way to apply and call, the whole sitemap,
 * and every compliance document one link away. No animation.
 */
export function Footer() {
  const { address, contact } = siteConfig;
  return (
    <footer className="site-footer mt-auto" aria-labelledby="footer-title">
      <h2 id="footer-title" className="sr-only">
        About this site
      </h2>

      {/* ---- apply and contact (on the home page the admissions finale says this, so it is hidden there) ---- */}
      <div className="footer-admit container-site grid gap-10 border-t border-line pb-14 pt-16 md:grid-cols-12 md:gap-8 md:pt-24">
        <div className="md:col-span-7">
          <p className="type-h2 max-w-[14ch] text-bone">Admissions for {siteConfig.admissions.year} are open.</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <ApplyButton size="lg" />
            <Link href="/admissions" className="link-light text-[1.0625rem] font-medium text-bone">
              How admission works
            </Link>
          </div>
        </div>
        <div className="md:col-span-5 md:pt-3">
          <p className="footer-heading">Call admissions</p>
          <ul className="mt-3 space-y-1">
            {contact.admissionsPhones.map((p) => (
              <li key={p}>
                <a href={telHref(p)} className="tabular footer-link text-[1.3125rem] font-medium tracking-[0.01em] text-bone">
                  {formatPhone(p)}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-6 footer-heading">Write to us</p>
          <a href={`mailto:${contact.email}`} className="footer-link mt-2 inline-block text-[1.0625rem]">
            {contact.email}
          </a>
        </div>
      </div>

      {/* ---- sitemap ---- */}
      <nav aria-label="Sitemap" className="container-site border-t border-line py-14">
        <ul className="grid grid-cols-2 gap-x-6 gap-y-12 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8">
          {sitemap.map((s) => (
            <li key={s.id}>
              <Link href={s.href} className="footer-heading link-light">
                {s.label}
              </Link>
              <ul className="mt-4 space-y-2.5">
                {s.links.map((l) => (
                  <li key={l.href + l.label}>
                    <Link href={l.href} className="footer-link type-small block font-normal">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </nav>

      {/* ---- documents, place, logins ---- */}
      <div className="container-site grid gap-12 border-t border-line py-14 md:grid-cols-12 md:gap-8">
        <div className="md:col-span-6">
          <p className="footer-heading">Disclosures and documents</p>
          <ul className="mt-4 grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
            {QUICK_LINKS.map((l) => (
              <li key={l.href}>
                {isFile(l.href) ? (
                  <a href={l.href} target="_blank" rel="noopener" className="footer-link type-small font-normal">
                    {l.label}
                    <span className="type-caption ml-1.5 text-bone-faint">PDF</span>
                  </a>
                ) : (
                  <Link href={l.href} className="footer-link type-small font-normal">
                    {l.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
        <div className="md:col-span-3">
          <p className="footer-heading">Find us</p>
          <address className="type-small mt-4 font-normal not-italic text-bone-dim">
            {address.lines.map((l) => (
              <span key={l} className="block">
                {l}
              </span>
            ))}
          </address>
          <a href={address.mapsUrl} target="_blank" rel="noopener" className="link-light type-small mt-3 inline-block font-medium text-pale-gold">
            Open in Google Maps
          </a>
          <p className="type-small mt-4 font-normal text-bone-dim">
            Office{" "}
            <a href={telHref(contact.officePhone)} className="footer-link tabular">
              {contact.officePhone.replace(/^\+91(\d{3,4})(\d+)$/, "0$1 $2")}
            </a>
          </p>
        </div>
        <div className="md:col-span-3">
          <p className="footer-heading">Log in</p>
          <ul className="mt-4 space-y-2.5">
            <li>
              <a href={siteConfig.logins.student} target="_blank" rel="noopener" className="footer-link type-small font-normal">
                Students and staff (ERP)
              </a>
            </li>
            <li>
              <a href={siteConfig.logins.staffLegacy} target="_blank" rel="noopener" className="footer-link type-small font-normal">
                Staff portal (Schoolsera)
              </a>
            </li>
            <li>
              <a href={siteConfig.grievanceUrl} target="_blank" rel="noopener" className="footer-link type-small font-normal">
                Raise a grievance
              </a>
            </li>
          </ul>
          <p className="footer-heading mt-8">Follow MREM</p>
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
            {siteConfig.social.map((s) => (
              <li key={s.name}>
                <a href={s.href} target="_blank" rel="noopener me" className="footer-link type-small font-normal">
                  {s.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ---- the closing line and the wordmark on the horizon ---- */}
      <div className="container-site flex flex-col gap-3 border-t border-line py-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Seal size={28} className="size-7" />
          <p className="type-caption text-bone-faint">
            © {year} {siteConfig.name}. Affiliated to {siteConfig.affiliation}.
          </p>
        </div>
        <p className="type-caption text-bone-faint">
          <Link href="/trust/privacy" className="footer-link">
            Privacy
          </Link>
          <span aria-hidden className="mx-3 text-line-strong">
            /
          </span>
          <Link href="/trust/mandatory-disclosure" className="footer-link">
            Mandatory disclosure
          </Link>
        </p>
      </div>
      <div aria-hidden className="pointer-events-none relative select-none overflow-hidden">
        <div className="footer-horizon" />
        <p className="footer-wordmark -mb-[0.06em] text-center">MREM</p>
      </div>
    </footer>
  );
}
