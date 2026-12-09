/**
 * Display titles. The old site's titles are a mix of ALL CAPS, Title Case and slugs; the new site
 * uses sentence case (BRIEF.md §5 Voice) without changing meaning. Curated titles win; otherwise a
 * conservative sentence-caser keeps acronyms, names with digits (Arena 2K23) and mixed-case words.
 */

const ACRONYMS = new Set([
  "MREM", "CSE", "IT", "ECE", "EEE", "MBA", "AIML", "AI", "ML", "IOT", "IoT", "DS", "NAAC", "NBA", "NIRF", "IQAC",
  "AICTE", "UGC", "JNTU", "JNTUH", "NCC", "NSS", "COE", "R&D", "PEOS", "POS", "PSOS", "COS", "PEOs", "POs", "PSOs",
  "COs", "ICC", "RTI", "SC", "ST", "BOS", "GOB", "IIIC", "CSI", "IEEE", "IETE", "ISTE", "NPTEL", "TASK", "HMA", "ICI",
  "MOOCS", "SWAYAM", "NDLI", "OPAC", "DELNET", "DVV", "SSR", "FDP", "IPR", "OBE", "HR", "EAPCET", "TS", "M.Tech",
  "B.Tech", "FME", "EWS", "CSO", "HS", "CE", "DS", "HOD", "MoU", "MoUs", "WiFi", "EDC", "TCS", "LPA", "AMA",
]);

/** Upper-case form to canonical spelling; mixed-case spellings (PEOs, MoU) win over all-caps ones. */
const CANON = new Map<string, string>();
for (const a of [...ACRONYMS].sort((x, y) => Number(/[a-z]/.test(y)) - Number(/[a-z]/.test(x))))
  if (!CANON.has(a.toUpperCase())) CANON.set(a.toUpperCase(), a);

/** Words that stay capitalised wherever they appear. */
const PROPER = new Set([
  "Hyderabad", "Medchal", "Telangana", "India", "Malla", "Reddy", "Engineering", "College", "Management", "Sciences",
  "Chairman", "Secretary", "Principal", "Director", "Delnet", "Kistapur", "Mediciti",
]);

const CURATED: Record<string, string> = {
  "/": "Malla Reddy Engineering College and Management Sciences",
  "/about": "About MREM",
  "/about/vision-and-mission": "Vision and mission",
  "/about/approvals": "Approvals and affiliation",
  "/about/governing-body": "Governing body",
  "/about/contact": "Contact and directions",
  "/about/careers": "Careers at MREM",
  "/about/committees": "Institutional committees",
  "/about/leadership": "Leadership",
  "/about/leadership/chairman": "Chairman's message",
  "/about/leadership/secretary": "Secretary's message",
  "/about/leadership/principal": "Principal's welcome",
  "/about/leadership/director-finance-and-accounts": "Director, Finance and Accounts",
  "/about/leadership/director-training-and-placements": "Director, Training and Placements",
  "/about/committees/icc-internal-complaint-committee": "Internal Complaints Committee (ICC)",
  "/about/committees/scst-committee": "SC and ST committee",
  "/about/committees/iiic": "Industry Institute Interaction Cell (IIIC)",
  "/about/committees/bos": "Board of Studies (BOS)",
  "/about/committees/gob": "Governing body (GOB)",
  "/programmes": "Programmes and intake",
  "/programmes/cse": "Computer Science and Engineering",
  "/programmes/cse-aiml": "CSE (Artificial Intelligence and Machine Learning)",
  "/programmes/cse-data-science": "CSE (Data Science)",
  "/programmes/cse-cyber-security": "CSE (Cyber Security)",
  "/programmes/cse-iot": "CSE (Internet of Things)",
  "/programmes/it": "Information Technology",
  "/programmes/ece": "Electronics and Communication Engineering",
  "/programmes/eee": "Electrical and Electronics Engineering",
  "/programmes/civil": "Civil Engineering",
  "/programmes/mechanical": "Mechanical Engineering",
  "/programmes/humanities-and-sciences": "Humanities and Sciences",
  "/programmes/mba": "Master of Business Administration (MBA)",
  "/admissions": "Admissions 2026-27",
  "/admissions/fee-structure": "Fee structure",
  "/admissions/eapcet-cut-ranks": "EAPCET cut ranks",
  "/campus": "Campus",
  "/campus/wifi": "WiFi campus",
  "/campus/yoga-centre": "Yoga centre",
  "/campus/accessibility": "Accessible campus",
  "/campus/events": "Events",
  "/placements": "Placement cell",
  "/placements/training": "Student trainings",
  "/placements/records": "Placement records",
  "/placements/career-guidance-training-placement-committee": "Career guidance, training and placement committee",
  "/research": "Research and innovation",
  "/research/rd": "Research and development",
  "/research/rd-cell": "Research and development cell",
  "/research/incubation": "Incubation centre",
  "/research/incubation/commitee": "Committee",
  "/research/mous": "MoUs",
  "/research/professional-bodies": "Professional bodies",
  "/research/professional-bodies/csi-chapter": "CSI chapter",
  "/students": "Students",
  "/students/exams": "Exam section",
  "/students/exams/coe": "Controller of Examinations",
  "/students/syllabus": "Syllabus",
  "/students/downloads": "Downloads",
  "/trust": "Trust and compliance",
  "/trust/iqac": "Internal Quality Assurance Cell (IQAC)",
  "/trust/aicte-approvals": "AICTE approvals",
  "/trust/ugc-2f-12b": "UGC recognition under Section 2(f) and 12(B)",
  "/trust/audit-statements": "IT returns and audit reports",
  "/trust/online-fee-terms": "Terms and conditions of online fee",
  "/trust/naac/ssr": "NAAC self-study report, criteria 1 to 7",
  "/trust/naac/dvv-clarification": "NAAC DVV clarification",
};

const fixWord = (word: string, first: boolean): string => {
  const bare = word.replace(/[^A-Za-z0-9&.']/g, "");
  if (!bare) return word;
  const upper = bare.toUpperCase();
  const canonical = CANON.get(upper);
  if (canonical) return word.replace(bare, canonical);
  if (/\d/.test(bare)) return word.replace(bare, upper); // Arena 2K23, Techsphere-2K23
  const proper = [...PROPER].find((p) => p.toUpperCase() === upper);
  if (proper) return word.replace(bare, proper);
  const isAllCaps = bare === upper;
  const isMixed = !isAllCaps && /[A-Z]/.test(bare.slice(1)); // e.g. MoU's, eLearning
  if (isMixed) return word;
  const lower = word.toLowerCase();
  return first ? lower.charAt(0).toUpperCase() + lower.slice(1) : lower;
};

export const sentenceCase = (raw: string): string => {
  const s = raw
    .replace(/[–—]/g, "-")
    .replace(/\s*&\s*/g, " and ")
    .replace(/\s*:\s*$/, "")
    .replace(/\s+-(\d)/g, " $1") // "Criteria -2", "TGEAPCET -2026"
    .replace(/\s+/g, " ")
    .trim();
  return s
    .split(" ")
    .map((w, i) => fixWord(w, i === 0))
    .join(" ")
    .replace(/(\d) - (\d)/g, "$1-$2")
    .replace(/ - /g, ": ")
    .replace(/R and D/g, "R&D")
    .replace(/SC and ST/g, "SC and ST");
};

export const displayTitle = (path: string, raw: string): string => CURATED[path] ?? sentenceCase(raw);

/** A short label for breadcrumbs and menus, derived from the last path segment when there is no record. */
export const labelFromSlug = (slug: string): string => sentenceCase(slug.replace(/-/g, " "));
