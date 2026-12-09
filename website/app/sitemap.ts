import type { MetadataRoute } from "next";
import { getAllPaths, getRoute } from "@/lib/content/loader";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://mrem.ac.in";

export default function sitemap(): MetadataRoute.Sitemap {
  return getAllPaths().map((p) => {
    const modified = getRoute(p)
      ?.sources.map((s) => s.modified)
      .filter((m): m is string => Boolean(m))
      .sort()
      .pop();
    return { url: SITE_URL + (p === "/" ? "" : p), lastModified: modified ? new Date(modified) : undefined };
  });
}
