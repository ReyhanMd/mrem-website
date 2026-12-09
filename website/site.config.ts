/**
 * The one file MREM edits each admissions cycle. Everything time-sensitive lives here so the
 * year, notices and cut-off ranks roll forward in one place. Values were harvested from
 * mrem.ac.in on 6 Dec 2026; each carries its source. Items marked CONFIRM are open in CONTENT_GAPS.md.
 */

export const siteConfig = {
  name: "Malla Reddy Engineering College and Management Sciences",
  shortName: "MREM",
  slogan: "We give wings to your dreams",
  established: "2008-05-27", // Mandatory Disclosure, item 2
  affiliation: "JNTU Hyderabad",
  society: "Vemula Raghava Reddy Lakshmamma Educational Society",

  // Stated only in the header banner served on every page of the old site
  // (uploads/2025/03/mrem-header-main.png); no page text or document backs them yet.
  // CONFIRM (CONTENT_GAPS A5, B19, B20): UGC autonomy order, NAAC certificate, ISO certificates.
  status: {
    ugcAutonomous: true, // "(An UGC Autonomous Institution)"
    naacAccredited: true, // "Accredited by NAAC & NBA (CSE, IT, EEE, ECE)"; grade not published
    naacGrade: null as string | null,
    nbaProgrammes: ["CSE", "IT", "EEE", "ECE"], // also /nba page: Cycle 1, A.Y. 2024-25 to 2026-27
    ugc2f12b: true, // banner logo "UGC recognition under Section 2(f) & 12(B)"; /ugc-2f-12b page exists
    iso: ["ISO 9001:2015", "ISO 45001:2018", "ISO 14001", "ISO 21001", "ISO 50001:2018"], // banner logos
  },

  address: {
    lines: ["Kistapur Village, Mediciti Road", "Medchal, Hyderabad 501401", "Telangana"],
    // Google Maps embed on the old home page
    geo: { lat: 17.632706, lng: 78.503581 },
    mapsUrl: "https://maps.google.com/?q=17.632706,78.503581",
  },

  contact: {
    admissionsPhones: ["+919346009494", "+919346009393", "+919346009696"],
    officePhone: "+918418200577", // Mandatory Disclosure, item 4
    email: "info@mrem.ac.in",
    whatsapp: null as string | null, // CONFIRM: MREM to supply an admissions WhatsApp number, if any
  },

  admissions: {
    year: "2026-27",
    open: true,
    // Google Form linked from the old home page ("Admissions Open for Year 2026 – Enroll Now")
    applyUrl:
      "https://docs.google.com/forms/d/e/1FAIpQLSe6Ya1hZIrkmeiSfbPRVAYetEyWPY-u2rh61Wssywe4GpxIEA/viewform",
    enquiryUrl: "https://forms.gle/Lk8Jf7vb52RTfjWE6", // "ADMISSIONS 2026" button on the old home page
    cutRanksYear: "2025-26", // CONFIRM: roll to 2026-27 when published
    cutRanksPath: "/admissions/eapcet-cut-ranks",
    bCategoryYear: "2026-27",
    brochurePdf: null as string | null, // CONFIRM: current brochure PDF
  },

  /** The notices that sit in the header strip and the palette. Newest first. */
  notices: [
    { label: "Exam results", href: "https://mremerp.in/examcell/examresults", external: true },
    { label: "Admissions open for 2026-27", href: "/admissions", external: false },
    { label: "B.Tech B-category admission notification 2026-27", href: "/admissions", external: false },
  ],

  logins: {
    student: "https://mremerp.in/",
    staff: "https://mremerp.in/",
    staffLegacy: "https://mrem.schoolsera.com/esaap/index.action",
  },

  grievanceUrl: "https://forms.gle/JHGpfRe3dGrWtneT9",

  social: [
    // Tested 6 Dec 2026. The old footer links for LinkedIn (404) and Twitter (moved to x.com) are fixed here.
    { name: "Instagram", href: "https://www.instagram.com/mremofficial08/", verified: false }, // CONFIRM: bot check blocked
    { name: "Facebook", href: "https://www.facebook.com/MREMOFFICIAL08", verified: false }, // CONFIRM: bot check blocked
    { name: "X", href: "https://x.com/MREMOFFICIAL08", verified: true },
    { name: "LinkedIn", href: "https://www.linkedin.com/company/mremofficial08", verified: true },
    { name: "YouTube", href: "https://www.youtube.com/@MREMOFFICIAL08", verified: true },
  ],

  features: {
    /** Section 6.12. On for the pitch build ("Preview"), off for public launch until MREM confirms the rollout. */
    FEATURE_CAMPUS_APP: true,
    /** The interactive 3D campus on /campus. Off until the model is approved. */
    FEATURE_CAMPUS_3D: false,
  },
} as const;

export type SiteConfig = typeof siteConfig;
