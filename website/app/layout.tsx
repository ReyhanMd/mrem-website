import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ActionBar } from "@/components/layout/ActionBar";
import { PaletteHost } from "@/components/palette/PaletteHost";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { applyLabel, examResultsUrl, formatPhone, siteConfig, telHref } from "@/lib/site";
import "./globals.css";

/** Instrument Sans, variable in weight (400 to 700) and width (75 to 100): the only typeface (DESIGN.md §5). */
const instrument = localFont({
  src: "./fonts/InstrumentSans-latin-wdth.woff2",
  variable: "--font-instrument",
  weight: "400 700",
  display: "swap",
  preload: true,
  declarations: [{ prop: "font-stretch", value: "75% 100%" }],
  fallback: ["ui-sans-serif", "sans-serif"],
  adjustFontFallback: "Arial",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://mrem.ac.in";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${siteConfig.name} | MREM, Hyderabad`,
    template: "%s | MREM",
  },
  description: `${siteConfig.name} (MREM), Medchal, Hyderabad. Affiliated to ${siteConfig.affiliation}. B.Tech, MBA and M.Tech programmes; admissions for ${siteConfig.admissions.year} are open.`,
  applicationName: "MREM",
  openGraph: { type: "website", siteName: siteConfig.name, locale: "en_IN" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "CollegeOrUniversity",
  name: siteConfig.name,
  alternateName: siteConfig.shortName,
  url: SITE_URL,
  slogan: siteConfig.slogan,
  foundingDate: siteConfig.established,
  email: siteConfig.contact.email,
  telephone: siteConfig.contact.officePhone,
  address: {
    "@type": "PostalAddress",
    streetAddress: siteConfig.address.lines[0],
    addressLocality: "Medchal, Hyderabad",
    postalCode: "501401",
    addressRegion: "Telangana",
    addressCountry: "IN",
  },
  geo: { "@type": "GeoCoordinates", latitude: siteConfig.address.geo.lat, longitude: siteConfig.address.geo.lng },
  sameAs: siteConfig.social.filter((s) => s.verified).map((s) => s.href),
};

const ACTIONS = [
  { t: "Exam results", h: examResultsUrl, s: "MREM ERP", k: "action" as const },
  { t: applyLabel, h: siteConfig.admissions.applyUrl, s: "Admission form", k: "action" as const },
  { t: `Call admissions, ${formatPhone(siteConfig.contact.admissionsPhones[0])}`, h: telHref(siteConfig.contact.admissionsPhones[0]), s: "Phone", k: "action" as const },
  { t: "Student login", h: siteConfig.logins.student, s: "MREM ERP", k: "action" as const },
  { t: "Fee structure", h: "/admissions/fee-structure", s: "Admissions", k: "action" as const },
  { t: "Directions to the campus", h: siteConfig.address.mapsUrl, s: "Google Maps", k: "action" as const },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={instrument.variable} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only-focusable fixed left-3 top-3 z-[100] rounded-sm bg-sun-gold px-4 py-2 font-semibold text-black">
          Skip to content
        </a>
        <div aria-hidden className="sky" />
        <Header />
        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <Footer />
        <ActionBar apply={{ label: applyLabel, href: siteConfig.admissions.applyUrl }} call={{ label: "Call", href: telHref(siteConfig.contact.admissionsPhones[0]) }} />
        <PaletteHost actions={ACTIONS} />
        <SmoothScroll />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}
