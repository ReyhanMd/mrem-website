/**
 * The light system as numbers (MOTION.md §3), so the home page can blend one time of day into the
 * next as it scrolls. The fixed presets mirror the [data-time] rules in styles/tokens.css; the hero
 * adds the moments before sunrise. Only LightDriver writes these properties, on :root.
 */

export type Light = {
  light: string;
  ambient: string;
  rim: string;
  lightI: number;
  ambientI: number;
  horizonI: number;
  flood: number;
  sunElev: number;
  sunX: number;
  sunY: number;
};

const L = (light: string, ambient: string, rim: string, lightI: number, ambientI: number, sunElev: number, sunX: number, sunY: number, horizonI = 0, flood = 0): Light => ({
  light,
  ambient,
  rim,
  lightI,
  ambientI,
  horizonI,
  flood,
  sunElev,
  sunX,
  sunY,
});

export const PRESETS = {
  plain: L("#0b0d2e", "#0b0d2e", "#ffd48a", 0.12, 0.18, -0.4, 78, -30),
  dawn: L("#ee8714", "#2e3092", "#ffd48a", 0.55, 0.3, 0.05, 74, -18),
  morning: L("#ffd48a", "#ee8714", "#ffd48a", 0.5, 0.12, 0.5, 80, -24),
  noon: L("#fdd202", "#ee8714", "#fdd202", 0.55, 0.14, 1, 60, -34),
  afternoon: L("#feedb7", "#ffd48a", "#feedb7", 0.42, 0.08, 0.6, 30, -26),
  evening: L("#ee8714", "#ee8714", "#ee8714", 0.6, 0.14, 0.15, 18, -16),
  night: L("#2e3092", "#2e3092", "#aeb6f5", 0.45, 0.35, -0.6, 50, -40),
} satisfies Record<string, Light>;

export type LightName = keyof typeof PRESETS;

/** The hero's own day, keyed by its scroll progress, in step with the film's sky (scripts/film/scene.mjs). */
const HERO: [number, Light][] = [
  [0, L("#0b0d2e", "#0b0d2e", "#aeb6f5", 0, 0.1, -1, 50, 118)],
  [0.06, L("#0b0d2e", "#2e3092", "#aeb6f5", 0.05, 0.2, -0.8, 50, 104, 1)],
  [0.2, L("#2e3092", "#2e3092", "#aeb6f5", 0.35, 0.35, -0.3, 42, 70, 1)],
  [0.45, L("#ee8714", "#ee8714", "#ffd48a", 0.95, 0.15, 0.1, 34, 12, 0.6)],
  [1, PRESETS.morning],
];

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a: string, b: string, t: number) => {
  const A = hex(a), B = hex(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
};
const n = (a: number, b: number, t: number) => a + (b - a) * t;

export const mixLight = (a: Light, b: Light, t: number): Light => {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return {
    light: mixHex(a.light, b.light, t),
    ambient: mixHex(a.ambient, b.ambient, t),
    rim: mixHex(a.rim, b.rim, t),
    lightI: n(a.lightI, b.lightI, t),
    ambientI: n(a.ambientI, b.ambientI, t),
    horizonI: n(a.horizonI, b.horizonI, t),
    flood: n(a.flood, b.flood, t),
    sunElev: n(a.sunElev, b.sunElev, t),
    sunX: n(a.sunX, b.sunX, t),
    sunY: n(a.sunY, b.sunY, t),
  };
};

const smooth = (t: number) => t * t * (3 - 2 * t);

export const heroLight = (p: number): Light => {
  let k = 0;
  while (k < HERO.length - 2 && p > HERO[k + 1][0]) k++;
  const [pa, a] = HERO[k];
  const [pb, b] = HERO[k + 1];
  return mixLight(a, b, smooth(Math.min(1, Math.max(0, (p - pa) / (pb - pa)))));
};

export const LIGHT_PROPS = ["--light", "--ambient", "--rim", "--light-i", "--ambient-i", "--horizon-i", "--flood", "--sun-elev", "--sun-x", "--sun-y"] as const;

export const writeLight = (el: HTMLElement, l: Light) => {
  const s = el.style;
  s.setProperty("--light", l.light);
  s.setProperty("--ambient", l.ambient);
  s.setProperty("--rim", l.rim);
  s.setProperty("--light-i", l.lightI.toFixed(3));
  s.setProperty("--ambient-i", l.ambientI.toFixed(3));
  s.setProperty("--horizon-i", l.horizonI.toFixed(3));
  s.setProperty("--flood", l.flood.toFixed(3));
  s.setProperty("--sun-elev", l.sunElev.toFixed(3));
  s.setProperty("--sun-x", `${l.sunX.toFixed(2)}%`);
  s.setProperty("--sun-y", `${l.sunY.toFixed(2)}%`);
};
