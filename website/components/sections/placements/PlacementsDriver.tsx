"use client";

import { useEffect, useRef } from "react";
import { onScrollFrame } from "@/lib/motion/scroll";

/**
 * The route's line of light (MOTION.md 6.8): its end sits at 62% of the window height, so the line
 * grows as the reader moves down the stops (--fill, in px) and a stop lights once the line passes
 * its marker (data-lit). Reduced motion and no script: the CSS shows the whole route lit.
 */
export function PlacementsDriver() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const section = ref.current?.closest<HTMLElement>(".pl");
    const route = section?.querySelector<HTMLElement>(".pl-route");
    if (!section || !route) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const stops = Array.from(route.querySelectorAll<HTMLElement>(".pl-stop"));
    section.dataset.ready = "true";

    let lastFill = -1;
    const read = () => {
      const r = route.getBoundingClientRect();
      const vh = window.innerHeight;
      if (r.bottom < -vh || r.top > vh * 2) return;
      const line = vh * 0.62;
      const fill = Math.max(0, Math.min(r.height, line - r.top));
      if (Math.abs(fill - lastFill) < 0.5) return;
      lastFill = fill;
      route.style.setProperty("--fill", `${fill.toFixed(1)}px`);
      for (const s of stops) {
        const lit = s.offsetTop + 14 <= fill;
        if (lit !== s.hasAttribute("data-lit")) s.toggleAttribute("data-lit", lit);
      }
    };
    const off = onScrollFrame(read);
    return () => {
      off();
      delete section.dataset.ready;
      route.style.removeProperty("--fill");
      stops.forEach((s) => s.removeAttribute("data-lit"));
    };
  }, []);

  return <span ref={ref} hidden />;
}
