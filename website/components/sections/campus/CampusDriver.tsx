"use client";

import { useEffect, useRef } from "react";
import { onScrollFrame, passProgress, range } from "@/lib/motion/scroll";

/**
 * Each campus photograph opens as it comes up the screen (--r, 0 to 1): the frame's inset falls
 * away and the picture settles from a slight zoom. The library's rule of light draws across the
 * same way. With reduced motion nothing runs and the CSS shows everything open.
 */
export function CampusDriver() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const section = ref.current?.closest<HTMLElement>(".cw");
    if (!section) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = Array.from(section.querySelectorAll<HTMLElement>(".cw-photo, .cw-type"));
    const last = new Map<HTMLElement, string>();
    const read = () => {
      const sr = section.getBoundingClientRect();
      if (sr.bottom < 0 || sr.top > window.innerHeight) return;
      for (const el of items) {
        const r = range(passProgress(el), 0.04, 0.42).toFixed(3);
        if (last.get(el) === r) continue;
        last.set(el, r);
        el.style.setProperty("--r", r);
      }
    };
    const off = onScrollFrame(read);
    return () => {
      off();
      for (const el of items) el.style.removeProperty("--r");
    };
  }, []);

  return <span ref={ref} hidden />;
}
