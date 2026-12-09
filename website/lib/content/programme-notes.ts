/**
 * One plain line per programme for the home explorer (MOTION.md 6.5). Each is condensed from the
 * department's own page on mrem.ac.in (the route's `sourceUrl`): the labs, areas and dates it names.
 * Facts only, no superlatives. "since" is given only where the department states the year.
 */
export type MotifKey = "cse" | "aiml" | "ds" | "cyber" | "iot" | "it" | "ece" | "eee" | "mech" | "civil" | "mba" | "mtech" | "hs";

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

/**
 * Each department page's drawing (BRIEF.md §7: a bespoke line figure per discipline that draws itself
 * on scroll), keyed by route, with the plain words for what it shows.
 */
export const DEPARTMENT_FIGURES: Record<string, { motif: MotifKey; caption: string }> = {
  "/programmes/cse": { motif: "cse", caption: "A butterfly switching network: eight lines through three stages of exchanges." },
  "/programmes/cse-aiml": { motif: "aiml", caption: "A feed-forward neural network: four inputs, two hidden layers of six, three outputs." },
  "/programmes/cse-data-science": { motif: "ds", caption: "Thirty observations, their fitted line and four of the residuals." },
  "/programmes/cse-cyber-security": { motif: "cyber", caption: "A padlock and its signal: the plain bits combined with a key stream into ciphertext." },
  "/programmes/cse-iot": { motif: "iot", caption: "Eight sensors meshed to their neighbours, two gateways and the hub they report to." },
  "/programmes/it": { motif: "it", caption: "A network: a core switch, a ring of seven nodes and the machines on three of them." },
  "/programmes/ece": { motif: "ece", caption: "An amplitude-modulated carrier inside its envelope." },
  "/programmes/eee": { motif: "eee", caption: "Two lattice towers carrying three conductors and an earth wire." },
  "/programmes/mechanical": { motif: "mech", caption: "A gear pair in mesh, with pitch circles and centre marks." },
  "/programmes/civil": { motif: "civil", caption: "A Warren truss bridge on two abutments over water." },
  "/programmes/mba": { motif: "mba", caption: "A decision tree: decisions as squares, chances as circles, outcomes as triangles." },
  "/programmes/humanities-and-sciences": { motif: "hs", caption: "An atom's three orbits beside a benzene ring." },
};
