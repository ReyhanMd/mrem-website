/**
 * Polite fetcher for harvesting mrem.ac.in.
 *
 * - One request per second at most, across every caller (a single global queue).
 * - Identifies itself in the user agent.
 * - Honours robots.txt Disallow rules for "*".
 * - Never touches login-gated hosts (the ERP and the staff portal); those stay outbound links.
 * - Caches every response on disk so a crashed or interrupted run resumes without refetching.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const USER_AGENT =
  "MREM-site-migration-harvester/0.1 (content migration for the MREM website rebuild; 1 req/s)";

export const ORIGIN = "https://mrem.ac.in";
const BLOCKED_HOSTS = ["mremerp.in", "mrem.schoolsera.com"];
// The host (Hostinger CDN) throttles bursts with HTTP 429 even at 1 req/s, so default to one request
// every 3 seconds, and widen the gap further whenever a 429 arrives.
let minIntervalMs = Number(process.env.HARVEST_INTERVAL_MS ?? 3000);
export const CACHE_DIR = join(process.cwd(), ".cache", "harvest");

let lastRequestAt = 0;
let chain: Promise<unknown> = Promise.resolve();
let disallowed: string[] | null = null;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const isBlockedHost = (url: URL) =>
  BLOCKED_HOSTS.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`));

const loadRobots = async (): Promise<string[]> => {
  if (disallowed) return disallowed;
  const res = await rawFetch(new URL("/robots.txt", ORIGIN));
  const text = res.ok ? await res.text() : "";
  const rules: string[] = [];
  let applies = false;
  for (const line of text.split(/\r?\n/)) {
    const [key, ...rest] = line.split(":");
    const value = rest.join(":").trim();
    if (/^user-agent$/i.test(key.trim())) applies = value === "*";
    else if (applies && /^disallow$/i.test(key.trim()) && value) rules.push(value);
  }
  disallowed = rules;
  return rules;
};

const rawFetch = (url: URL): Promise<Response> => {
  const run = async () => {
    const wait = lastRequestAt + minIntervalMs - Date.now();
    if (wait > 0) await sleep(wait);
    lastRequestAt = Date.now();
    return fetch(url, {
      headers: { "user-agent": USER_AGENT, accept: "*/*" },
      redirect: "follow",
      signal: AbortSignal.timeout(120_000),
    });
  };
  const next = chain.then(run, run);
  chain = next.catch(() => undefined);
  return next;
};

export type Fetched = {
  url: string;
  finalUrl: string;
  status: number;
  contentType: string;
  headers: Record<string, string>;
  body: Buffer;
  fromCache: boolean;
};

const cachePath = (url: string) => {
  const hash = createHash("sha1").update(url).digest("hex");
  return join(CACHE_DIR, "http", hash.slice(0, 2), hash);
};

/**
 * Fetch a URL politely. Cached responses are returned without touching the network.
 * Throws for blocked hosts and robots-disallowed paths so a caller can never reach them by accident.
 */
export const politeFetch = async (input: string, opts: { cache?: boolean; retries?: number } = {}): Promise<Fetched> => {
  const url = new URL(input, ORIGIN);
  if (isBlockedHost(url)) throw new Error(`Refusing login-gated host: ${url.hostname}`);
  const useCache = opts.cache !== false;
  const path = cachePath(url.href);
  if (useCache && existsSync(`${path}.json`)) {
    const meta = JSON.parse(readFileSync(`${path}.json`, "utf8"));
    return { ...meta, body: readFileSync(`${path}.bin`), fromCache: true };
  }
  if (process.env.HARVEST_OFFLINE) throw new Error(`not cached (HARVEST_OFFLINE): ${url.href}`);
  if (url.origin === ORIGIN) {
    const rules = await loadRobots();
    if (rules.some((rule) => url.pathname.startsWith(rule))) throw new Error(`robots.txt disallows ${url.pathname}`);
  }
  const retries = opts.retries ?? 3;
  let lastError: unknown;
  let throttled = 0;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await rawFetch(url);
      if (res.status === 429) {
        // Back off hard and slow every later request; 429s do not count against the retry budget.
        throttled++;
        const retryAfter = Number(res.headers.get("retry-after")) || 0;
        minIntervalMs = Math.min(10_000, Math.round(minIntervalMs * 1.5));
        const pause = Math.max(retryAfter * 1000, 60_000 * Math.min(throttled, 5));
        log(`429 on ${url.pathname}; pausing ${pause / 1000}s, interval now ${minIntervalMs}ms`);
        await sleep(pause);
        if (throttled < 8) attempt--;
        continue;
      }
      if (res.status >= 500) throw new Error(`HTTP ${res.status}`);
      const body = Buffer.from(await res.arrayBuffer());
      const headers: Record<string, string> = {};
      res.headers.forEach((v, k) => (headers[k] = v));
      const result: Fetched = {
        url: url.href,
        finalUrl: res.url,
        status: res.status,
        contentType: res.headers.get("content-type") ?? "",
        headers,
        body,
        fromCache: false,
      };
      if (useCache && res.status < 500) {
        mkdirSync(dirname(path), { recursive: true });
        const { body: _b, fromCache: _f, ...meta } = result;
        writeFileSync(`${path}.json`, JSON.stringify(meta));
        writeFileSync(`${path}.bin`, body);
      }
      return result;
    } catch (err) {
      lastError = err;
      await sleep(2000 * (attempt + 1));
    }
  }
  throw new Error(`Failed after ${retries + 1} attempts: ${url.href}: ${String(lastError)}`);
};

export const politeJson = async <T = unknown>(input: string): Promise<{ data: T; headers: Record<string, string> }> => {
  const res = await politeFetch(input);
  if (res.status !== 200) throw new Error(`HTTP ${res.status} for ${input}`);
  return { data: JSON.parse(res.body.toString("utf8")) as T, headers: res.headers };
};

export const writeJson = (path: string, data: unknown) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
};

export const readJson = <T = unknown>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

export const log = (...args: unknown[]) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...args);
