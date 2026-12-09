import { getSearchIndex } from "@/lib/content/loader";

export const dynamic = "force-static";

/** Every page title and every document, fetched by the command palette the first time it opens. */
export function GET() {
  return Response.json(getSearchIndex(), { headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } });
}
