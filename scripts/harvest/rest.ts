/**
 * Step 1: pull every public record from the WordPress REST API.
 * Output: content/_wp/<type>.json (raw API records, trimmed to the fields we use).
 * Run: npm run harvest:rest
 */
import { join } from "node:path";
import { log, politeJson, writeJson } from "./lib/polite.ts";

const OUT = join(process.cwd(), "content", "_wp");

type Collection = { type: string; base: string; fields?: string };

const COLLECTIONS: Collection[] = [
  { type: "pages", base: "pages", fields: "id,date,modified,slug,status,link,title,content,excerpt,parent,menu_order,template" },
  { type: "posts", base: "posts", fields: "id,date,modified,slug,link,title,content,excerpt,categories" },
  { type: "placements", base: "placements" },
  { type: "placements_slider", base: "placements_slider" },
  { type: "courses_offered", base: "courses_offered" },
  { type: "slider_images", base: "slider_images" },
  { type: "prominent_recruiters", base: "prominent_recruiters" },
  { type: "associations_mous", base: "associations___mou_s" },
  { type: "project", base: "project" },
  {
    type: "media",
    base: "media",
    fields: "id,date,modified,slug,link,title,alt_text,caption,mime_type,media_type,source_url,media_details,post",
  },
];

const fetchAll = async ({ type, base, fields }: Collection) => {
  const records: unknown[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const query = new URLSearchParams({ per_page: "100", page: String(page) });
    if (fields) query.set("_fields", fields);
    try {
      const { data, headers } = await politeJson<unknown[]>(`/wp-json/wp/v2/${base}?${query}`);
      totalPages = Number(headers["x-wp-totalpages"] ?? 1);
      records.push(...data);
      log(`${type}: page ${page}/${totalPages} (+${data.length})`);
    } catch (err) {
      log(`${type}: stopped at page ${page}: ${String(err)}`);
      break;
    }
    page++;
  } while (page <= totalPages);
  return records;
};

const trimMedia = (m: any) => ({
  id: m.id,
  date: m.date,
  modified: m.modified,
  slug: m.slug,
  link: m.link,
  title: m.title?.rendered ?? "",
  alt_text: m.alt_text ?? "",
  caption: m.caption?.rendered ?? "",
  mime_type: m.mime_type,
  media_type: m.media_type,
  source_url: m.source_url,
  parent_post: m.post ?? null,
  width: m.media_details?.width ?? null,
  height: m.media_details?.height ?? null,
  filesize: m.media_details?.filesize ?? null,
  sizes: Object.fromEntries(
    Object.entries(m.media_details?.sizes ?? {}).map(([k, v]: [string, any]) => [
      k,
      { width: v.width, height: v.height, source_url: v.source_url },
    ]),
  ),
});

const main = async () => {
  for (const collection of COLLECTIONS) {
    const records = await fetchAll(collection);
    const data = collection.type === "media" ? records.map(trimMedia) : records;
    writeJson(join(OUT, `${collection.type}.json`), data);
    log(`${collection.type}: wrote ${data.length} records`);
  }
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
