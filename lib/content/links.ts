/**
 * Re-points links found in harvested content: pages on the old site go to their new routes (the same
 * rule list as the redirects), documents keep their /wp-content/uploads/ paths (served by the site),
 * and everything else is left alone.
 */
import { routeFor } from "./ia.ts";

const OLD_HOST = /^https?:\/\/(www\.)?mrem\.ac\.in/i;

export const isExternal = (href: string) => /^(https?:)?\/\//i.test(href) || href.startsWith("mailto:") || href.startsWith("tel:");

export const rewriteHref = (href: string): string => {
  const trimmed = href.trim();
  if (!OLD_HOST.test(trimmed)) return trimmed;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return trimmed;
  }
  const path = decodeURIComponent(url.pathname);
  if (path.startsWith("/wp-content/")) return url.pathname + url.search;
  const key = path.replace(/^\/|\/$/g, "");
  const mapped = routeFor(key);
  return mapped ? mapped.path + url.hash : trimmed;
};

/**
 * Rewrites every href="" inside a sanitised inline-HTML string and marks outbound links. Entities the
 * old site escaped twice ("&amp;amp;", shown on the page as "&amp;") are put back to one escape, and
 * the "> >" it typed as bullets before links goes (a second one becomes a line break).
 */
export const rewriteHtml = (html: string): string =>
  html
    .replace(/&amp;(amp|nbsp|quot|lt|gt|#\d+);/g, "&$1;")
    .replace(/^((?:\s*<[^>]+>)*)\s*(?:&gt;\s*){2}/, "$1")
    .replace(/\s*(<\/?strong>)?\s*(?:&gt;\s*){2}/g, "$1<br>")
    .replace(/<a\s+([^>]*?)href="([^"]*)"([^>]*)>/gi, (_m, pre: string, href: string, post: string) => {
    const next = rewriteHref(href.replace(/&amp;/g, "&"));
    const ext = /^https?:\/\//i.test(next) || next.startsWith("/wp-content/");
    const attrs = `${pre}href="${next.replace(/&/g, "&amp;")}"${post}`.replace(/\s*target="[^"]*"/i, "").replace(/\s*rel="[^"]*"/i, "");
    return ext ? `<a ${attrs} target="_blank" rel="noopener">` : `<a ${attrs}>`;
  });
