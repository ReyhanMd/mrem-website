import { siteConfig } from "../site.config.ts";

/** +919346009494 -> "93460 09494" (how Indian mobile numbers are read aloud and written). */
export const formatPhone = (e164: string) => {
  const d = e164.replace(/\D/g, "").replace(/^91/, "");
  return d.length === 10 ? `${d.slice(0, 5)} ${d.slice(5)}` : e164;
};

export const telHref = (e164: string) => `tel:${e164.replace(/[^\d+]/g, "")}`;

export const applyLabel = `Apply for ${siteConfig.admissions.year}`;

export const examResultsUrl =
  siteConfig.notices.find((n) => /result/i.test(n.label))?.href ?? "/students/exams/exam-results";

export { siteConfig };
