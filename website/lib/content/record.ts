/**
 * Content for the second half of the home page (MOTION.md 6.8 to 6.11): placements, research and
 * partners, leadership and the record. Every line is taken or condensed from MREM's own pages, named
 * beside each block; nothing here is estimated. Where MREM has not published something, it is marked
 * as a gap instead of filled in.
 */

/* ---------------------------------------------------------------- 6.8 placements
   Source: /placements-cell/placement-cell-intro, /student-training, /assessments (all 2024-09-20). */
export type RouteStop = { when: string; title: string; text: string };

export const PLACEMENT_ROUTE: RouteStop[] = [
  {
    when: "Year 1",
    title: "Soft skills from the first year",
    text: "Training in learning, behavioural and life skills starts in the first year, alongside aptitude and communication.",
  },
  {
    when: "Every year",
    title: "Online aptitude tests",
    text: "Tests at several levels of difficulty, with instant results and an explained answer for every question. The reports shape the next round of training.",
  },
  {
    when: "Year 3",
    title: "Campus Recruitment Training",
    text: "Problem solving, critical thinking, communication and teamwork, then a seven-day programme on CVs, interviews, aptitude tests and personality development.",
  },
  {
    when: "Year 4",
    title: "A technical refresher",
    text: "Ten hours of C and data structures before the technical tests, for students of every branch who are heading into software jobs.",
  },
  {
    when: "Placement",
    title: "Interviews, on campus and off",
    text: "The Training and Placement cell arranges the drives, industry visits and guest lectures. A student can take up two offers: one core, one IT.",
  },
];

/** Source: /about-college/director-training-and-placements. */
export const PLACEMENT_DIRECTOR = { name: "V. Bharath Simha Reddy", role: "Director of Training and Placements", href: "/about/leadership/director-training-and-placements" };

/** The placement results MREM has not published for the last three academic years (CONTENT_GAPS). */
export const PLACEMENT_GAP_YEARS = ["2023-24", "2024-25", "2025-26"];

/* ---------------------------------------------------------------- 6.9 research and partners */

/** Source: /incubation-center/introduction (2024-11-23), quoted as written. */
export const INCUBATION = {
  aim: "To encourage the students and faculty members with innovative ideas and develop these ideas into commercial products and bridging the gap between industry and Academia",
  after: "Support is also given to protect students’ ideas as patents.",
  href: "/research/incubation",
};

/** Sources: the IT and CSE (Data Science) department pages; /rd/intro. */
export const RESEARCH_UNITS = [
  { name: "Centre of Excellence in Data Science", where: "Department of Information Technology", href: "/programmes/it" },
  { name: "Technology Business Incubator", where: "For start-ups, in CSE (Data Science)", href: "/programmes/cse-data-science" },
  { name: "Research and Development cell", where: "With an R&D policy for faculty, researchers and students", href: "/research/rd" },
];

/** Professional bodies with a chapter, forum or association at MREM. Sources: /institutional-bodies-committees/professional-bodies/* and the Mechanical department page. */
export const CHAPTERS: { short: string; name: string; note?: string; href: string }[] = [
  { short: "IEEE", name: "Institute of Electrical and Electronics Engineers", href: "/research/professional-bodies/ieee" },
  { short: "CSI", name: "Computer Society of India", note: "Student chapter", href: "/research/professional-bodies/csi-chapter" },
  { short: "ISTE", name: "Indian Society for Technical Education", href: "/research/professional-bodies/iste" },
  { short: "IETE", name: "Institution of Electronics and Telecommunication Engineers", note: "Student forum in ECE since January 2014", href: "/research/professional-bodies/iete" },
  { short: "IEI", name: "Institution of Engineers (India)", note: "Student chapter in Mechanical", href: "/programmes/mechanical" },
  { short: "ASME", name: "American Society of Mechanical Engineers", note: "Student chapter in Mechanical", href: "/programmes/mechanical" },
  { short: "NPTEL", name: "National Programme on Technology Enhanced Learning", note: "SWAYAM NPTEL local chapter", href: "/research/professional-bodies/nptel" },
  { short: "TASK", name: "Telangana Academy for Skill and Knowledge", note: "Since 2017", href: "/research/professional-bodies/task" },
  { short: "HMA", name: "Hyderabad Management Association", note: "Since 2023", href: "/research/professional-bodies/hma" },
];

/** Source: /placements-cell/collaborations-mous (2024-09-20), names as written there. */
export const MOU_PARTNERS = [
  "NSDC and Ethnotech Academic Solutions",
  "Vishwgna Devmatics",
  "Eduzone",
  "MSR",
  "ByteXL",
  "Smrithi Industries",
  "Maven Management",
  "Saiven",
  "SAK Informatics",
  "HIEE",
  "Tirumala Constructions",
  "EPIT Research Labs",
  "Axis",
];
export const MOU_HREF = "/placements/collaborations-mous";

/* ---------------------------------------------------------------- 6.10 leadership
   Sources: /about-college/about-chairman, about-secretary, about-principal. Quotation marks only
   around words the person wrote; the other lines are MREM's own description of them, condensed. */
export type Leader = {
  id: "chairman" | "principal" | "secretary";
  name: string;
  role: string;
  quote?: string;
  line: string;
  meta?: string;
  href: string;
};

export const LEADERS: Leader[] = [
  {
    id: "chairman",
    name: "Sri V. Malla Reddy",
    role: "Chairman",
    line: "His vision was to bring technical education to the door step of rural India, in conventional and new branches of engineering alike.",
    href: "/about/leadership/chairman",
  },
  {
    id: "principal",
    name: "Dr. M. Sreedhar Reddy",
    role: "Principal",
    quote: "We believe Engineers are makers of history.",
    line: "His role, in his words, is to keep students at the forefront of teaching and learning, with parents as partners.",
    meta: "Ph.D (CSE), Ph.D (Management), FIE, MIEEE, LMISTE, LCSI",
    href: "/about/leadership/principal",
  },
  {
    id: "secretary",
    name: "Sri V. Kista Reddy",
    role: "Secretary",
    line: "He guards the broad layout of the institute, with a focus on youth development and technical education that reaches everyone.",
    href: "/about/leadership/secretary",
  },
];

/* ---------------------------------------------------------------- 6.11 the record
   One row per approval or report, with the academic (or financial) years MREM has published a
   document for. Sources: /academics/affiliations, /nba, /nirf/*, /audit-statement (file index). */
export const RECORD_YEARS = ["2018-19", "2019-20", "2020-21", "2021-22", "2022-23", "2023-24", "2024-25", "2025-26", "2026-27"];

export type RecordRow = {
  body: string;
  says: string;
  /** Years with a published document. */
  years: string[];
  /** A continuous span instead of separate documents (accreditation cycles). */
  span?: [string, string];
  href: string;
  link: string;
};

export const RECORD: RecordRow[] = [
  {
    body: "NBA",
    says: "B.Tech CSE, IT, ECE and EEE are accredited by the National Board of Accreditation.",
    years: [],
    span: ["2024-25", "2026-27"],
    href: "/trust/nba",
    link: "Accreditation",
  },
  {
    body: "AICTE",
    says: "Extension of approval from the All India Council for Technical Education, every year since 2018-19.",
    years: ["2018-19", "2019-20", "2020-21", "2021-22", "2022-23", "2023-24", "2024-25"],
    href: "/about/approvals",
    link: "Approval letters",
  },
  {
    body: "JNTUH",
    says: "Affiliated to Jawaharlal Nehru Technological University Hyderabad. Proceedings online for these years.",
    years: ["2018-19", "2019-20", "2021-22", "2022-23", "2023-24"],
    href: "/about/approvals",
    link: "Affiliation proceedings",
  },
  {
    body: "NIRF",
    says: "Data submitted to the National Institutional Ranking Framework: engineering, management and overall.",
    years: ["2023-24", "2024-25"],
    href: "/trust/nirf",
    link: "NIRF data",
  },
  {
    body: "Audit",
    says: "Income tax returns and audited statements, by financial year.",
    years: ["2019-20", "2020-21", "2021-22", "2022-23"],
    href: "/trust/audit-statements",
    link: "Audit reports",
  },
];

/** Undated parts of the record, each a page of its own. */
export const RECORD_MORE = [
  { label: "UGC recognition under Section 2(f)", href: "/trust/ugc-2f-12b" },
  { label: "NAAC: certificate, self-study report and clarifications", href: "/trust/naac" },
  { label: "Mandatory disclosure", href: "/trust/mandatory-disclosure" },
  { label: "Internal Quality Assurance Cell", href: "/trust/iqac" },
  { label: "Anti-ragging committee", href: "/about/committees/anti-ragging" },
  { label: "Grievance redressal", href: "/about/committees/grievance-redressal-committee" },
  { label: "Internal complaints committee", href: "/about/committees/icc-internal-complaint-committee" },
  { label: "Right to information", href: "/about/committees/rti-committee" },
];
