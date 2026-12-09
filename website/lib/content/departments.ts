import { getChildren, getRoute } from "./loader.ts";

/**
 * A department's own pages in the order BRIEF.md §7 gives (overview, head of the department, then
 * people, labs, results, and the outcome documents), whatever order the old site listed them in.
 * Pages a department has beyond these follow, in their own order.
 */
const ORDER = [
  "about-department",
  "head-of-the-department",
  "vision-mission",
  "faculty-profiles",
  "laboratories",
  "achievements",
  "peos-pos-psos",
  "course-outcomes-cos",
  "curriculum-planning",
  "innovations-in-teaching",
  "class-coordinators",
];

const rank = (path: string) => {
  const i = ORDER.indexOf(path.split("/").pop() ?? "");
  return i < 0 ? ORDER.length : i;
};

/** Words the old site set in capitals are shown in title case; initials stay as they are. */
const displayName = (s: string) => s.replace(/\b([A-Z])([A-Z]+)\b/g, (_m, a: string, b: string) => a + b.toLowerCase());

/** The head of the department's name, as the department's own page gives it. */
export const headOfDepartment = (path: string): string | undefined => {
  const e = getRoute(`${path}/head-of-the-department`);
  for (const b of e?.blocks ?? []) {
    const t = (b.type === "heading" || b.type === "paragraph" ? b.text : "").trim();
    if (/^(dr\.?\s*|mr\.?\s*|mrs\.?\s*|ms\.?\s*)?[a-z][a-z. ]{3,40}$/i.test(t) && !/professor|m\.?\s?tech|ph\.?\s?d|head|hod|department|email|b\.?\s?tech|m\.?b\.?a/i.test(t))
      return displayName(t.replace(/\s+/g, " "));
  }
  return undefined;
};

export type DepartmentPage = { title: string; path: string; hint?: string };

export const departmentPages = (path: string): DepartmentPage[] => {
  const hod = headOfDepartment(path);
  return getChildren(path)
    .map((c, i) => ({ c, i }))
    .sort((a, b) => rank(a.c.path) - rank(b.c.path) || a.i - b.i)
    .map(({ c }) => ({ title: c.title, path: c.path, hint: c.path.endsWith("/head-of-the-department") ? hod : undefined }));
};
