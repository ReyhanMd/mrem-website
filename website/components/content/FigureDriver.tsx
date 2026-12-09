"use client";

import { useEffect, useRef } from "react";
import { clamp, onScrollFrame } from "@/lib/motion/scroll";

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * A department's line figure draws itself (BRIEF.md §7, MOTION.md 7.1): most of it on arrival, the
 * rest over the first third of a screen of scrolling, so it is finished while still in view; a
 * reader who does not scroll sees it finish 2.4 s after arrival. Once drawn, signal pulses run along
 * its main lines (CSS).
 * Until it finishes by itself, scrolling back up undraws the last part. On a page too short to scroll, the arrival
 * draws it all. Without JavaScript or with reduced motion it is simply drawn (CSS).
 */
export function FigureDriver() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const fig = ref.current?.closest<HTMLElement>(".dp-fig");
    const svg = fig?.querySelector<SVGSVGElement>("svg");
    if (!fig || !svg) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      svg.style.setProperty("--p", "1");
      return;
    }

    let intro = 0;
    let auto = 0;
    let last = "";
    const write = () => {
      const vh = window.innerHeight;
      const room = document.documentElement.scrollHeight - vh;
      const reach = Math.min(vh * 0.3, room * 0.8);
      // a reader who stays put sees it finish anyway, a moment after arrival
      const scrolled = Math.max(auto, reach > 40 ? clamp(window.scrollY / reach) : 1);
      const p = intro * (0.6 + 0.4 * scrolled);
      const s = p.toFixed(4);
      if (s !== last) {
        last = s;
        svg.style.setProperty("--p", s);
      }
    };

    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      intro = easeOut(clamp((now - t0) / 1700));
      auto = easeOut(clamp((now - t0 - 2400) / 1600));
      write();
      if (auto < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const off = onScrollFrame(write);

    return () => {
      cancelAnimationFrame(raf);
      off();
    };
  }, []);

  return <span ref={ref} hidden />;
}
