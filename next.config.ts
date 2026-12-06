import type { NextConfig } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";

type Redirect = { source: string; destination: string; permanent: boolean };

/**
 * Old placement "records" carry students' names and roll numbers and are never published (BRIEF.md §3);
 * their old URLs land on the current placements list instead.
 */
const WITHHELD = /^\/placements\/records\/(?!alumni(?:\/|$))/;
/** Old URLs that are also live routes on the new site: the new page wins (checked by scripts/qa/redirects). */
const SHADOWED = new Set(["/placements"]);

/** The 301 map from the old WordPress URLs (scripts/harvest/redirects.ts writes it). */
const legacyRedirects = (): Redirect[] => {
  const file = JSON.parse(readFileSync(join(process.cwd(), "content", "redirects.json"), "utf8")) as {
    redirects: Redirect[];
  };
  // Next.js normalises trailing slashes before matching, and the home page needs no redirect.
  const seen = new Set<string>();
  return file.redirects
    .map((r) => ({ ...r, source: r.source.replace(/\/+$/, "") || "/" }))
    .map((r) => (WITHHELD.test(r.destination) ? { ...r, destination: "/placements/students-placed" } : r))
    .filter((r) => r.source !== "/" && !SHADOWED.has(r.source) && r.source !== r.destination && !seen.has(r.source) && seen.add(r.source))
    .map(({ source, destination, permanent }) => ({ source, destination, permanent }));
};

/**
 * Documents keep their old paths under /wp-content/uploads/ (DESIGN.md §6). Until every PDF is
 * re-hosted (about 7 GB, PROGRESS.md), these paths are served from the old WordPress origin, which
 * stays up for that purpose. Set LEGACY_UPLOADS_ORIGIN to the subdomain it moves to.
 */
const LEGACY_UPLOADS_ORIGIN = process.env.LEGACY_UPLOADS_ORIGIN ?? "https://mrem.ac.in";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async redirects() {
    return legacyRedirects();
  },
  async rewrites() {
    return {
      afterFiles: [],
      beforeFiles: [],
      fallback: [
        { source: "/wp-content/uploads/:path*", destination: `${LEGACY_UPLOADS_ORIGIN}/wp-content/uploads/:path*` },
      ],
    };
  },
  async headers() {
    return [
      {
        source: "/media/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
