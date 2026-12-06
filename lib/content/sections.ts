/**
 * The eight top-level sections of the new site (DESIGN.md §6): their labels, the one-line promise
 * each makes to a visitor, the time of day its light holds (MOTION.md §3), and the curated order of
 * the links that appear in the header menus and the footer sitemap. Paths are new-site routes.
 */
import type { Section } from "./ia.ts";

export type TimeOfDay = "plain" | "dawn" | "morning" | "noon" | "afternoon" | "evening" | "night";

export type NavLink = { label: string; href: string; note?: string };
export type NavGroup = { label: string; links: NavLink[] };

export type SectionMeta = {
  id: Exclude<Section, "home">;
  label: string;
  href: string;
  /** One plain sentence: what you find here. Shown in the menu panel and on the section index. */
  summary: string;
  time: TimeOfDay;
  groups: NavGroup[];
};

export const SECTIONS: SectionMeta[] = [
  {
    id: "about",
    label: "About",
    href: "/about",
    summary: "Who runs MREM, what it stands for, and how it is approved and governed.",
    time: "dawn",
    groups: [
      {
        label: "The college",
        links: [
          { label: "About MREM", href: "/about" },
          { label: "Vision and mission", href: "/about/vision-and-mission" },
          { label: "Approvals and affiliation", href: "/about/approvals" },
          { label: "Contact and directions", href: "/about/contact" },
          { label: "Careers at MREM", href: "/about/careers" },
        ],
      },
      {
        label: "Leadership",
        links: [
          { label: "Chairman's message", href: "/about/leadership/chairman" },
          { label: "Secretary's message", href: "/about/leadership/secretary" },
          { label: "Principal's welcome", href: "/about/leadership/principal" },
          { label: "Director, Finance and Accounts", href: "/about/leadership/director-finance-and-accounts" },
          { label: "Director, Training and Placements", href: "/about/leadership/director-training-and-placements" },
          { label: "Governing body", href: "/about/governing-body" },
        ],
      },
      {
        label: "Committees",
        links: [
          { label: "All committees", href: "/about/committees" },
          { label: "Anti-ragging", href: "/about/committees/anti-ragging" },
          { label: "Grievance redressal", href: "/about/committees/grievance-redressal-committee" },
          { label: "Internal complaints (ICC)", href: "/about/committees/icc-internal-complaint-committee" },
          { label: "Women protection cell", href: "/about/committees/women-protection-cell" },
        ],
      },
    ],
  },
  {
    id: "programmes",
    label: "Programmes",
    href: "/programmes",
    summary: "Eight B.Tech branches, an MBA and an M.Tech, each with its own department page.",
    time: "morning",
    groups: [
      {
        label: "B.Tech, four years",
        links: [
          { label: "Computer Science and Engineering", href: "/programmes/cse" },
          { label: "CSE (AI and Machine Learning)", href: "/programmes/cse-aiml" },
          { label: "CSE (Data Science)", href: "/programmes/cse-data-science" },
          { label: "Information Technology", href: "/programmes/it" },
          { label: "Electronics and Communication", href: "/programmes/ece" },
          { label: "Electrical and Electronics", href: "/programmes/eee" },
          { label: "Mechanical Engineering", href: "/programmes/mechanical" },
          { label: "Civil Engineering", href: "/programmes/civil" },
        ],
      },
      {
        label: "Postgraduate",
        links: [
          { label: "MBA, two years", href: "/programmes/mba" },
          { label: "M.Tech Structural Engineering", href: "/programmes/civil" },
        ],
      },
      {
        label: "Also",
        links: [
          { label: "Humanities and Sciences", href: "/programmes/humanities-and-sciences" },
          { label: "CSE (Cyber Security)", href: "/programmes/cse-cyber-security", note: "Intake to confirm" },
          { label: "CSE (IoT)", href: "/programmes/cse-iot", note: "Intake to confirm" },
          { label: "All programmes and intake", href: "/programmes" },
        ],
      },
    ],
  },
  {
    id: "admissions",
    label: "Admissions",
    href: "/admissions",
    summary: "How to apply for 2026-27, what it costs, and the ranks that got in last year.",
    time: "evening",
    groups: [
      {
        label: "Apply",
        links: [
          { label: "Admissions 2026-27", href: "/admissions" },
          { label: "Fee structure", href: "/admissions/fee-structure" },
          { label: "EAPCET cut ranks", href: "/admissions/eapcet-cut-ranks" },
          { label: "Programmes and intake", href: "/programmes" },
        ],
      },
    ],
  },
  {
    id: "campus",
    label: "Campus",
    href: "/campus",
    summary: "The library, halls, hostels, buses and everything else on the Medchal campus.",
    time: "afternoon",
    groups: [
      {
        label: "Facilities",
        links: [
          { label: "Library", href: "/campus/library" },
          { label: "Seminar halls", href: "/campus/seminar-halls" },
          { label: "Hostels", href: "/campus/hostels" },
          { label: "Transport", href: "/campus/transport" },
          { label: "WiFi campus", href: "/campus/wifi" },
          { label: "Medical centre", href: "/campus/medical-centre" },
          { label: "Accessible campus", href: "/campus/accessibility" },
        ],
      },
      {
        label: "Life on campus",
        links: [
          { label: "Sports", href: "/campus/sports" },
          { label: "Gym", href: "/campus/gym" },
          { label: "Yoga centre", href: "/campus/yoga-centre" },
          { label: "NCC", href: "/campus/ncc" },
          { label: "NSS", href: "/campus/nss" },
        ],
      },
      {
        label: "See it",
        links: [
          { label: "Virtual tour", href: "/campus/virtual-tour" },
          { label: "Gallery", href: "/campus/gallery" },
        ],
      },
    ],
  },
  {
    id: "placements",
    label: "Placements",
    href: "/placements",
    summary: "Training, career guidance and the companies that hire from MREM.",
    time: "noon",
    groups: [
      {
        label: "Placement cell",
        links: [
          { label: "Placement cell", href: "/placements" },
          { label: "Student training", href: "/placements/student-training" },
          { label: "Career guidance", href: "/placements/career-guidance" },
          { label: "Assessments", href: "/placements/assessments" },
          { label: "Entrepreneur development cell", href: "/placements/entrepreneur-development-cell" },
        ],
      },
      {
        label: "Results",
        links: [
          { label: "Students placed", href: "/placements/students-placed" },
          { label: "Companies visited", href: "/placements/companies-visited" },
          { label: "Collaborations and MoUs", href: "/placements/collaborations-mous" },
        ],
      },
    ],
  },
  {
    id: "research",
    label: "Research",
    href: "/research",
    summary: "R&D, the incubation centre, professional bodies and partner MoUs.",
    time: "afternoon",
    groups: [
      {
        label: "Research and innovation",
        links: [
          { label: "Research and development", href: "/research/rd" },
          { label: "R&D cell", href: "/research/rd-cell" },
          { label: "Incubation centre", href: "/research/incubation" },
          { label: "MoUs", href: "/research/mous" },
        ],
      },
      {
        label: "Professional bodies",
        links: [
          { label: "All professional bodies", href: "/research/professional-bodies" },
          { label: "IEEE", href: "/research/professional-bodies/ieee" },
          { label: "CSI chapter", href: "/research/professional-bodies/csi-chapter" },
          { label: "ISTE", href: "/research/professional-bodies/iste" },
          { label: "IETE", href: "/research/professional-bodies/iete" },
          { label: "NPTEL", href: "/research/professional-bodies/nptel" },
        ],
      },
    ],
  },
  {
    id: "students",
    label: "Students",
    href: "/students",
    summary: "Results, notices, the calendar, syllabus and logins, fast.",
    time: "plain",
    groups: [
      {
        label: "Exams",
        links: [
          { label: "Exam results", href: "/students/exams/exam-results" },
          { label: "Exam notifications", href: "/students/exams/notifications" },
          { label: "Exam schedules", href: "/students/exams/exam-schedules" },
          { label: "Academic calendar", href: "/students/exams/academic-calendar" },
          { label: "Exam applications", href: "/students/exams/exam-applications" },
          { label: "Exam fee", href: "/students/exams/exam-fee" },
          { label: "Previous question papers", href: "/students/exams/previous-question-papers" },
          { label: "Controller of Examinations", href: "/students/exams/coe" },
        ],
      },
      {
        label: "Study",
        links: [
          { label: "Syllabus", href: "/students/syllabus" },
          { label: "Academic regulations", href: "/students/exams/academic-regulations" },
          { label: "Consolidated internal marks", href: "/students/exams/consolidated-internal-marks" },
          { label: "Downloads", href: "/students/downloads" },
          { label: "Code of conduct", href: "/students/code-of-conduct" },
        ],
      },
      {
        label: "Community",
        links: [
          { label: "Alumni", href: "/students/alumni" },
          { label: "Feedback", href: "/students/feedback" },
        ],
      },
    ],
  },
  {
    id: "trust",
    label: "Trust",
    href: "/trust",
    summary: "Accreditation, approvals, disclosures and policies. Plain and always findable.",
    time: "plain",
    groups: [
      {
        label: "Accreditation",
        links: [
          { label: "NAAC", href: "/trust/naac" },
          { label: "NBA", href: "/trust/nba" },
          { label: "NIRF", href: "/trust/nirf" },
          { label: "IQAC", href: "/trust/iqac" },
        ],
      },
      {
        label: "Approvals and disclosure",
        links: [
          { label: "Mandatory disclosure", href: "/trust/mandatory-disclosure" },
          { label: "AICTE approvals", href: "/trust/aicte-approvals" },
          { label: "UGC 2(f) and 12(B)", href: "/trust/ugc-2f-12b" },
          { label: "IT returns and audit reports", href: "/trust/audit-statements" },
        ],
      },
      {
        label: "Policies",
        links: [
          { label: "Service rules", href: "/trust/service-rules" },
          { label: "Online fee terms", href: "/trust/online-fee-terms" },
          { label: "Privacy policy", href: "/trust/privacy" },
        ],
      },
    ],
  },
];

export const sectionById = (id: Section | undefined) => SECTIONS.find((s) => s.id === id);

/** Footer quick links: the old site's quick-links menu, re-pointed to the new routes and old PDF paths. */
export const QUICK_LINKS: NavLink[] = [
  { label: "Mandatory disclosure", href: "/trust/mandatory-disclosure" },
  { label: "Terms and conditions of online fee", href: "/trust/online-fee-terms" },
  { label: "IT returns and audit reports", href: "/trust/audit-statements" },
  { label: "Governing body: roles and responsibilities", href: "/wp-content/uploads/2024/01/Governing-Boy-RoR.pdf" },
  { label: "HR policy", href: "/wp-content/uploads/2024/01/HR-POLICY.pdf" },
  { label: "Strategic plan 2020-25", href: "/wp-content/uploads/2024/01/MREM-Strategic-plan-_-2020-25.pdf" },
  { label: "OBE manual", href: "/wp-content/uploads/2024/01/MREM_OBE_MANUAL.pdf" },
  { label: "AICTE approvals", href: "/trust/aicte-approvals" },
  { label: "UGC 2(f) and 12(B)", href: "/trust/ugc-2f-12b" },
  { label: "Ombudsperson", href: "/wp-content/uploads/2024/01/713Ombudsperson-Cir.pdf.crdownload.pdf" },
  { label: "Feedback", href: "/students/feedback" },
];
