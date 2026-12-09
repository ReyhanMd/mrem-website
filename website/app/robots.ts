import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://mrem.ac.in";
/** Preview deployments stay out of search until MREM approves the launch. */
const isProduction = process.env.VERCEL_ENV === "production" && process.env.SITE_LAUNCHED === "true";

export default function robots(): MetadataRoute.Robots {
  return isProduction
    ? { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE_URL}/sitemap.xml` }
    : { rules: { userAgent: "*", disallow: "/" } };
}
