/**
 * Information architecture: where every page of the old WordPress site lives on the new site.
 * One ordered rule list, used by both the redirect map (scripts/harvest/redirects.ts) and the
 * content loader, so a page and its redirect can never disagree. First matching rule wins.
 * See DESIGN.md, "Information architecture", for why the sections are shaped this way.
 */

export const DEPARTMENTS = {
  "computer-science-and-engineering": "cse",
  "cse-aiml": "cse-aiml",
  "cse-data-science": "cse-data-science",
  "cse-cyber-security": "cse-cyber-security",
  "cse-iot": "cse-iot",
  "information-technology": "it",
  "electronics-communications-engineering": "ece",
  "electrical-and-electronics-engineering": "eee",
  "civil-engineering": "civil",
  "mechanical-engineering": "mechanical",
  "humanities-sciences": "humanities-and-sciences",
  "master-of-business-administration-mba": "mba",
} as const;

export type Section =
  | "home"
  | "about"
  | "programmes"
  | "admissions"
  | "campus"
  | "placements"
  | "research"
  | "students"
  | "trust";

type Rule = { match: RegExp; to: (m: RegExpMatchArray) => string; section: Section };

const LEADERS: Record<string, string> = {
  "about-chairman": "chairman",
  "about-secretary": "secretary",
  "about-principal": "principal",
  "director-finance-accounts": "director-finance-and-accounts",
  "director-training-and-placements": "director-training-and-placements",
};

const FACILITY: Record<string, string> = {
  "admin-office": "hostels", // the old menu labels this page "Hostels"; its content is the hostel MoU
  "seminar-halls": "seminar-halls",
  library: "library",
  transport: "transport",
  "wifi-enabled-campus": "wifi",
  "medical-centre": "medical-centre",
};

const tail = (s: string | undefined) => (s ? `/${s}` : "");

export const RULES: Rule[] = [
  { match: /^$/, to: () => "/", section: "home" },

  // About
  { match: /^about-college\/about$/, to: () => "/about", section: "about" },
  { match: /^about-college\/vision-mission$/, to: () => "/about/vision-and-mission", section: "about" },
  { match: /^about-college\/about-governing-body$/, to: () => "/about/governing-body", section: "about" },
  {
    match: /^about-college\/(about-chairman|about-secretary|about-principal|director-finance-accounts|director-training-and-placements)$/,
    to: (m) => `/about/leadership/${LEADERS[m[1]]}`,
    section: "about",
  },
  { match: /^about-college(?:\/(.+))?$/, to: (m) => `/about${tail(m[1])}`, section: "about" },
  { match: /^academics\/affiliations$/, to: () => "/about/approvals", section: "about" },
  {
    match: /^institutional-bodies-committees\/institutional-committees(?:\/(.+))?$/,
    to: (m) => `/about/committees${m[1] && m[1] !== "all-committees" ? `/${m[1]}` : ""}`,
    section: "about",
  },
  { match: /^contact$/, to: () => "/about/contact", section: "about" },
  { match: /^careers-mrem$/, to: () => "/about/careers", section: "about" },

  // Programmes
  { match: /^admissions\/courses-offered$/, to: () => "/programmes", section: "programmes" },
  { match: /^departments$/, to: () => "/programmes", section: "programmes" },
  {
    match: /^departments\/([a-z-]+)(?:\/(.+))?$/,
    to: (m) => `/programmes/${DEPARTMENTS[m[1] as keyof typeof DEPARTMENTS] ?? m[1]}${tail(m[2])}`,
    section: "programmes",
  },

  // Old "courses offered" slider entries (a custom post type) fold into their programme pages
  { match: /^courses_offered\/computer-science-and-engineeringiot$/, to: () => "/programmes/cse-iot", section: "programmes" },
  { match: /^courses_offered\/computer-science-engineeringdata-science$/, to: () => "/programmes/cse-data-science", section: "programmes" },
  { match: /^courses_offered\/computer-science-and-engineering$/, to: () => "/programmes/cse", section: "programmes" },
  { match: /^courses_offered(?:\/.+)?$/, to: () => "/programmes", section: "programmes" },

  // Admissions
  { match: /^admissions\/admissions$/, to: () => "/admissions", section: "admissions" },
  { match: /^admissions\/fee-structure$/, to: () => "/admissions/fee-structure", section: "admissions" },
  { match: /^admissions\/admission-process$/, to: () => "/admissions/eapcet-cut-ranks", section: "admissions" },
  { match: /^admissions(?:\/(.+))?$/, to: (m) => `/admissions${tail(m[1])}`, section: "admissions" },
  { match: /^admissions2023$/, to: () => "/admissions", section: "admissions" },

  // Campus
  { match: /^infrastructure$/, to: () => "/campus", section: "campus" },
  { match: /^facilities$/, to: () => "/campus", section: "campus" },
  {
    match: /^infrastructure\/([a-z-]+)(?:\/(.+))?$/,
    to: (m) => `/campus/${FACILITY[m[1]] ?? m[1]}${tail(m[2])}`,
    section: "campus",
  },
  { match: /^facilities\/(.+)$/, to: (m) => `/campus/${m[1]}`, section: "campus" },
  { match: /^(sports|yoga-center)$/, to: (m) => `/campus/${m[1] === "yoga-center" ? "yoga-centre" : m[1]}`, section: "campus" },
  { match: /^gallery(?:\/(.+))?$/, to: (m) => `/campus/gallery${tail(m[1])}`, section: "campus" },
  { match: /^virtual-tour(?:\/(.+))?$/, to: (m) => `/campus/virtual-tour${tail(m[1])}`, section: "campus" },
  { match: /^disabled-friendly-campus$/, to: () => "/campus/accessibility", section: "campus" },
  {
    match: /^(arena-2k23|science-day-2023|annual-report-for-the-celebration-events|orientation-day-2022(?:-2)*|one-week-fdp-on-ipr-and-patent-filing|farewell-signature-day|ecstasy-2k22)$/,
    to: (m) => `/campus/events/${m[1]}`,
    section: "campus",
  },

  // Placements
  { match: /^placements-cell\/placements-cell$/, to: () => "/placements", section: "placements" },
  { match: /^placements-cell\/placement-cell-intro$/, to: () => "/placements", section: "placements" },
  { match: /^placements-cell(?:\/(.+))?$/, to: (m) => `/placements${tail(m[1])}`, section: "placements" },
  { match: /^placement-cell\/student-trainings$/, to: () => "/placements/training", section: "placements" },
  { match: /^placement-cell(?:\/(.+))?$/, to: (m) => `/placements${tail(m[1])}`, section: "placements" },
  { match: /^placements(?:\/(.+))?$/, to: (m) => `/placements/records${tail(m[1])}`, section: "placements" },

  // Research and innovation
  { match: /^rd(?:\/(.+))?$/, to: (m) => `/research/rd${tail(m[1])}`, section: "research" },
  { match: /^research-development-cell(?:\/(.+))?$/, to: (m) => `/research/rd-cell${tail(m[1])}`, section: "research" },
  { match: /^incubation-center(?:\/(.+))?$/, to: (m) => `/research/incubation${tail(m[1])}`, section: "research" },
  { match: /^mous$/, to: () => "/research/mous", section: "research" },
  {
    match: /^institutional-bodies-committees\/professional-bodies(?:\/(.+))?$/,
    to: (m) => `/research/professional-bodies${tail(m[1])}`,
    section: "research",
  },
  { match: /^institutional-bodies-committees$/, to: () => "/research/professional-bodies", section: "research" },

  // Exams and students
  { match: /^exam-section\/about$/, to: () => "/students/exams", section: "students" },
  { match: /^exam-section(?:\/(.+))?$/, to: (m) => `/students/exams${tail(m[1])}`, section: "students" },
  { match: /^academics\/academic-calendar$/, to: () => "/students/exams/academic-calendar", section: "students" },
  { match: /^academics\/syllabi$/, to: () => "/students/syllabus", section: "students" },
  { match: /^syllabi(?:\/(.+))?$/, to: (m) => `/students/syllabus${tail(m[1])}`, section: "students" },
  { match: /^alumni(?:\/(.+))?$/, to: (m) => `/students/alumni${tail(m[1])}`, section: "students" },
  { match: /^quick-links\/feedback(?:-2)?$/, to: () => "/students/feedback", section: "students" },
  { match: /^stake-holders-feedback-forms$/, to: () => "/students/feedback/stakeholders", section: "students" },
  { match: /^code-of-conduct$/, to: () => "/students/code-of-conduct", section: "students" },
  { match: /^downloads$/, to: () => "/students/downloads", section: "students" },
  { match: /^academics$/, to: () => "/students", section: "students" },

  // Trust and compliance
  { match: /^academics\/iqac-internal-quality-assessment-cell(?:\/(.+))?$/, to: (m) => `/trust/iqac${tail(m[1])}`, section: "trust" },
  { match: /^naac\/naac$/, to: () => "/trust/naac", section: "trust" },
  { match: /^naac(?:\/(.+))?$/, to: (m) => `/trust/naac${tail(m[1])}`, section: "trust" },
  { match: /^criteria-1-7$/, to: () => "/trust/naac/ssr", section: "trust" },
  { match: /^criteria-1-7\/(.+)$/, to: (m) => `/trust/naac/ssr/${m[1]}`, section: "trust" },
  { match: /^(criteria-[1-7](?:\/.+)?|extended-profile|best-practices|institutional-distinctiveness|environmental-promotional-activities-beyond-the-campus|capacty-building-and-skills-enhancement)$/, to: (m) => `/trust/naac/ssr/${m[1].replace("capacty", "capacity")}`, section: "trust" },
  { match: /^dvv-clarification(?:\/(.+))?$/, to: (m) => `/trust/naac/dvv-clarification${tail(m[1])}`, section: "trust" },
  { match: /^nba$/, to: () => "/trust/nba", section: "trust" },
  { match: /^nirf(?:\/(.+))?$/, to: (m) => `/trust/nirf${tail(m[1])}`, section: "trust" },
  { match: /^mandatory-disclosure$/, to: () => "/trust/mandatory-disclosure", section: "trust" },
  { match: /^audit-statement$/, to: () => "/trust/audit-statements", section: "trust" },
  { match: /^quick-links\/aicte-approvals$/, to: () => "/trust/aicte-approvals", section: "trust" },
  { match: /^quick-links\/under-section-2f-12b-of-the-ugc-act-1956$/, to: () => "/trust/ugc-2f-12b", section: "trust" },
  { match: /^terms-and-conditions-of-online-fee$/, to: () => "/trust/online-fee-terms", section: "trust" },
  { match: /^(quick-links\/)?service-rules$/, to: () => "/trust/service-rules", section: "trust" },
  { match: /^privacy-policy$/, to: () => "/trust/privacy", section: "trust" },
  { match: /^quick-links$/, to: () => "/trust", section: "trust" },
];

/** Never published as pages on the new site (theme scaffolding, login designers). */
export const DROPPED = [/^divi-login-designer$/];

export const routeFor = (oldKey: string): { path: string; section: Section } | null => {
  const key = oldKey.replace(/^\/|\/$/g, "");
  for (const rule of RULES) {
    const m = key.match(rule.match);
    if (m) return { path: rule.to(m), section: rule.section };
  }
  return null;
};
