/**
 * One plain line per programme for the home explorer (MOTION.md 6.5). Each is condensed from the
 * department's own page on mrem.ac.in (the route's `sourceUrl`): the labs, areas and dates it names.
 * Facts only, no superlatives. "since" is given only where the department states the year.
 */
export type MotifKey = "cse" | "aiml" | "ds" | "it" | "ece" | "eee" | "mech" | "civil" | "mba" | "mtech" | "hs";

export type ProgrammeNote = { motif: MotifKey; level: string; since?: string; line: string };

/** Keyed by the programme's short name from the intake table (lib/content/loader.ts getProgrammes). */
export const PROGRAMME_NOTES: Record<string, ProgrammeNote> = {
  "Computer Science and Engineering": {
    motif: "cse",
    level: "B.Tech, four years",
    line: "Problem solving and coding, with labs in Python, cryptography and network security, ethical hacking, machine learning, and web and cloud application development.",
  },
  "CSE (AI and Machine Learning)": {
    motif: "aiml",
    level: "B.Tech, four years",
    since: "2020",
    line: "Neural networks, natural language processing, robotics, deep learning and computer vision, built on the logic and probabilistic models of machine learning.",
  },
  "CSE (Data Science)": {
    motif: "ds",
    level: "B.Tech, four years",
    since: "2020",
    line: "Statistics, linear algebra and programming for data warehousing and mining, with a Centre of Excellence for research and a Technology Business Incubator for start-ups.",
  },
  "Information Technology": {
    motif: "it",
    level: "B.Tech, four years",
    since: "2008",
    line: "Designing and developing computing systems that bring software and hardware together, in a department that is a Centre of Excellence in Data Science.",
  },
  "Electronics and Communication": {
    motif: "ece",
    level: "B.Tech, four years",
    line: "VLSI, embedded systems, communications, the Internet of Things, and signal and image processing, with MATLAB, HFSS and Multisim in the labs.",
  },
  "Electrical and Electronics": {
    motif: "eee",
    level: "B.Tech, four years",
    line: "The design and application of electrical and electronic systems, from generation to transmission and distribution.",
  },
  "Mechanical Engineering": {
    motif: "mech",
    level: "B.Tech, four years",
    line: "Labs in metrology and machine tools, CAD/CAM, fuels and lubricants testing, and thermal engineering, with IEI and ASME student chapters.",
  },
  "Civil Engineering": {
    motif: "civil",
    level: "B.Tech, four years",
    since: "2008",
    line: "Structural, transportation, geotechnical and environmental engineering, hydraulics and surveying.",
  },
  MBA: {
    motif: "mba",
    level: "MBA, two years, full time",
    line: "Approved by AICTE and affiliated to JNTU Hyderabad, for graduates who want a career in management.",
  },
  "M.Tech Structural Engineering": {
    motif: "mtech",
    level: "M.Tech",
    line: "MREM lists this programme and its intake; the course details are not on the college’s site yet, so ask admissions.",
  },
};

/** The first-year department every B.Tech student passes through (no intake of its own). */
export const FIRST_YEAR = {
  name: "Humanities and Sciences",
  href: "/programmes/humanities-and-sciences",
  note: {
    motif: "hs",
    level: "First year, every branch",
    since: "2008-09",
    line: "English, mathematics, physics, chemistry, soft skills, gender sensitisation and environmental sciences for first-year students of every branch.",
  } satisfies ProgrammeNote,
};
