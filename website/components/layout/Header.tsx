import Link from "next/link";
import { SECTIONS } from "@/lib/content/sections";
import { applyLabel, examResultsUrl, formatPhone, siteConfig, telHref } from "@/lib/site";
import { Seal } from "@/components/ui/Seal";
import { SearchButton } from "@/components/palette/SearchButton";
import { ApplyButton } from "./ApplyButton";
import { LoginMenu } from "./LoginMenu";
import { MainNav } from "./MainNav";
import { MobileMenu } from "./MobileMenu";
import { HeaderState } from "./HeaderState";

const LOGINS = [
  { label: "Student login", href: siteConfig.logins.student, host: "MREM ERP, mremerp.in" },
  { label: "Staff login", href: siteConfig.logins.staff, host: "MREM ERP, mremerp.in" },
  { label: "Staff portal", href: siteConfig.logins.staffLegacy, host: "Schoolsera, mrem.schoolsera.com" },
];

function Brand() {
  return (
    <Link href="/" className="brand -ml-1 flex shrink-0 items-center gap-2.5 rounded-sm py-1 pl-1 pr-2" aria-label="MREM home">
      <Seal size={36} className="size-9" />
      <span className="brand-word text-[1.125rem] font-bold tracking-[-0.02em] text-bone" aria-hidden>
        MREM
      </span>
    </Link>
  );
}

/**
 * The compact header present on every page (BRIEF.md §4): seal, primary navigation, exam results,
 * logins, search and the Apply action. It stays put during route transitions.
 */
export function Header() {
  const external = /^https?:/.test(examResultsUrl);
  return (
    <header id="site-header" className="site-header fixed inset-x-0 top-0 z-50 h-16" style={{ viewTransitionName: "site-header" }}>
      <HeaderState />
      <div aria-hidden className="site-header-surface" />
      <div className="container-site flex h-full items-center gap-2 nav:gap-4">
        <Brand />
        <MainNav sections={SECTIONS} />
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <a
            href={examResultsUrl}
            {...(external ? { target: "_blank", rel: "noopener" } : {})}
            className="results-link hidden h-10 items-center gap-2 whitespace-nowrap rounded-sm px-3 text-[0.9375rem] font-medium text-bone md:inline-flex"
          >
            <span aria-hidden className="results-dot" />
            Exam results
          </a>
          <div className="hidden lg:block">
            <LoginMenu logins={LOGINS} />
          </div>
          <div className="hidden xl:block nav:hidden min-[1600px]:block">
            <SearchButton />
          </div>
          <div className="xl:hidden nav:block min-[1600px]:hidden">
            <SearchButton compact />
          </div>
          <div className="hidden sm:block">
            <ApplyButton />
          </div>
          <MobileMenu
            sections={SECTIONS}
            brand={<Brand />}
            quick={[
              { label: "Exam results", href: examResultsUrl, external },
              { label: "Notifications", href: "/students/exams/notifications" },
              { label: "Student login", href: siteConfig.logins.student, external: true },
              { label: "Staff login", href: siteConfig.logins.staff, external: true },
            ]}
            apply={{ label: applyLabel, href: siteConfig.admissions.applyUrl }}
            call={{ label: "Call", href: telHref(siteConfig.contact.admissionsPhones[0]) }}
          />
        </div>
      </div>
      <span className="sr-only">Admissions: {siteConfig.contact.admissionsPhones.map(formatPhone).join(", ")}</span>
    </header>
  );
}
