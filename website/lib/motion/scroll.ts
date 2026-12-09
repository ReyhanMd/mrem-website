/**
 * The scroll engine (MOTION.md §1, revised in PROGRESS.md: GSAP is not shipped to the browser).
 * One rAF callback per frame, only while the page is scrolling or resizing; every scrubbed section
 * subscribes a reader that measures and writes in the same frame. Pins are CSS `position: sticky`
 * inside a tall section, so scroll is never trapped and the browser does the pinning.
 */

type Reader = () => void;

const readers = new Set<Reader>();
let frame = 0;
let listening = false;

const run = () => {
  frame = 0;
  for (const r of readers) r();
};

export const requestScrollFrame = () => {
  if (!frame) frame = requestAnimationFrame(run);
};

const listen = () => {
  if (listening || typeof window === "undefined") return;
  listening = true;
  window.addEventListener("scroll", requestScrollFrame, { passive: true });
  window.addEventListener("resize", requestScrollFrame, { passive: true });
  document.fonts?.ready.then(requestScrollFrame);
};

/** Calls `reader` on the next frame and on every frame the page scrolls. Returns an unsubscribe. */
export const onScrollFrame = (reader: Reader): (() => void) => {
  readers.add(reader);
  listen();
  requestScrollFrame();
  return () => {
    readers.delete(reader);
  };
};

export const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);

/**
 * Progress of a tall section whose child is sticky: 0 when its top reaches the top of the viewport,
 * 1 when its bottom reaches the bottom. Elements shorter than the viewport use their pass through it.
 */
export const pinProgress = (el: Element): number => {
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight;
  const travel = r.height - vh;
  return travel > 1 ? clamp(-r.top / travel) : clamp((vh - r.top) / (vh + r.height));
};

/** Progress of an element passing through the viewport: 0 as its top enters at the bottom, 1 as its bottom leaves the top. */
export const passProgress = (el: Element): number => {
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight;
  return clamp((vh - r.top) / (vh + r.height));
};

/** Smoothstep between two progress points: 0 before `a`, 1 after `b`. */
export const range = (p: number, a: number, b: number) => {
  const t = clamp((p - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Linear map between two progress points. */
export const lin = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

export const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
