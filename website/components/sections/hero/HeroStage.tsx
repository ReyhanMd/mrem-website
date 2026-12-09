"use client";

import { useEffect, useRef } from "react";
import { FrameSequence } from "@/lib/motion/frames";
import { lin, onScrollFrame, pinProgress, range } from "@/lib/motion/scroll";

type Variant = { base: string; width: number; height: number; v?: string };

/**
 * The scrubbed part of the hero (MOTION.md §4, 6.2). Scroll progress through the 300vh section runs
 * the film from night to morning and writes the beats as CSS properties on the section:
 *   --wd   the wordmark's width axis, 75 to 100 as the sun rises
 *   --s1, --s2   the slogan's two lines rising out of their masks
 *   --sg   the slogan stepping aside so the last of the film has the whole frame
 *   --t    the title block handing the frame over to the film
 *   --n    the note that says what the film is
 * The film follows the scroll with a light lag so a wheel step becomes a glide, not a jump.
 */
export function HeroStage({ frames, land, port }: { frames: number; land: Variant; port: Variant }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const section = canvas?.closest<HTMLElement>(".hero");
    if (!canvas || !section) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    ctx.imageSmoothingQuality = "high";

    const portrait = window.matchMedia("(max-aspect-ratio: 3/4)");
    let seq: FrameSequence | null = null;
    let target = 0;
    let current = 0;
    let raf = 0;
    let last = 0;
    const prev: Record<string, string> = {};

    const set = (k: string, v: number) => {
      const s = v.toFixed(3);
      if (prev[k] === s) return;
      prev[k] = s;
      section.style.setProperty(k, s);
    };

    const paint = () => {
      if (!seq) return;
      seq.focusX = 0.5 + 0.25 * range(current, 0.75, 1);
      if (seq.draw(ctx, current * (frames - 1)) && !canvas.dataset.ready) canvas.dataset.ready = "true";
    };
    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000 || 1 / 60);
      last = now;
      current += (target - current) * (1 - Math.exp(-dt * 12));
      if (Math.abs(target - current) < 0.0003) current = target;
      paint();
      if (current !== target) raf = requestAnimationFrame(tick);
    };
    const follow = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const size = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (w === canvas.width && h === canvas.height) return;
      canvas.width = w;
      canvas.height = h;
      ctx.imageSmoothingQuality = "high";
      seq?.setDrawSize(w, h);
      paint();
    };

    const start = () => {
      seq?.destroy();
      delete canvas.dataset.ready;
      const v = portrait.matches ? port : land;
      seq = new FrameSequence({ base: v.base, frames, width: v.width, height: v.height, v: v.v });
      seq.onUpdate = paint;
      canvas.width = canvas.height = 0;
      size();
      void seq.load();
    };

    const read = () => {
      const r = section.getBoundingClientRect();
      if (r.bottom < -window.innerHeight || r.top > window.innerHeight * 2) return;
      const h = pinProgress(section);
      set("--wd", 75 + 25 * range(h, 0.04, 0.42));
      set("--s1", range(h, 0.42, 0.54));
      set("--s2", range(h, 0.48, 0.6));
      set("--t", 1 - range(h, 0.64, 0.8));
      set("--n", range(h, 0.78, 0.9));
      set("--sg", 1 - range(h, 0.82, 0.92));
      section.dataset.titleGone = h > 0.79 ? "true" : "false";
      target = lin(h, 0, 0.9);
      follow();
    };

    // the film starts loading once the page has painted, so it never competes with the first view
    let begun = false;
    const begin = () => {
      if (begun) return;
      begun = true;
      start();
    };
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });
    const late = window.setTimeout(begin, 2500);

    const off = onScrollFrame(read);
    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    portrait.addEventListener("change", start);

    return () => {
      off();
      ro.disconnect();
      portrait.removeEventListener("change", start);
      window.removeEventListener("load", begin);
      window.clearTimeout(late);
      if (raf) cancelAnimationFrame(raf);
      seq?.destroy();
      for (const k of Object.keys(prev)) section.style.removeProperty(k);
    };
  }, [frames, land, port]);

  return <canvas ref={ref} className="hero-canvas" aria-hidden="true" />;
}
