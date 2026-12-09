"use client";

import { useEffect, useRef } from "react";
import { clamp, onScrollFrame } from "@/lib/motion/scroll";

/**
 * Research and partners (MOTION.md 6.9): a front of light runs across the wall of initials with the
 * scroll, opening each one on the font's width axis as it passes and leaving it lit; rules of light
 * draw under the research units one after another. Scrubbed, so it runs back when scrolled back.
 * Without JavaScript, or with reduced motion, everything is simply lit (the CSS defaults).
 */
export function ResearchDriver() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const section = ref.current?.closest<HTMLElement>(".rs");
    if (!section) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wall = section.querySelector<HTMLElement>(".rs-wall");
    const units = section.querySelector<HTMLElement>(".rs-units");
    const bodies = Array.from(section.querySelectorAll<HTMLElement>(".rs-body"));
    const rows = Array.from(section.querySelectorAll<HTMLElement>(".rs-unit"));
    if (!wall || !units) return;
    section.dataset.ready = "true";

    // how far an element has come up the screen: 0 with its top at 92% of the height, 1 at 34%
    const rise = (el: Element) => {
      const vh = window.innerHeight;
      return clamp((vh * 0.92 - el.getBoundingClientRect().top) / (vh * 0.58));
    };
    const last = new Map<HTMLElement, string>();
    const set = (el: HTMLElement, name: string, v: number) => {
      const s = v.toFixed(3);
      const key = `${name}:${s}`;
      if (last.get(el) === key) return;
      last.set(el, key);
      el.style.setProperty(name, s);
    };
    const setPair = (el: HTMLElement, lit: number) => {
      const s = `${lit.toFixed(3)}`;
      if (last.get(el) === s) return;
      last.set(el, s);
      el.style.setProperty("--lit", s);
      el.style.setProperty("--glow", (4 * lit * (1 - lit)).toFixed(3));
    };

    const off = onScrollFrame(() => {
      // each initial lights from its own place on the screen, later the further right it stands,
      // so the front runs across the wall on a diagonal, row by row, as the wall comes up
      const vh = window.innerHeight;
      const w = wall.getBoundingClientRect();
      for (const b of bodies) {
        const r = b.getBoundingClientRect();
        const across = w.width > 0 ? (r.left - w.left) / w.width : 0;
        setPair(b, clamp((vh * 0.9 - r.top - across * vh * 0.16) / (vh * 0.26)));
      }
      const u = rise(units);
      const m = rows.length;
      rows.forEach((r, i) => set(r, "--draw", clamp((u * (m + 1.2) - i) / 1.2)));
    });

    return () => {
      off();
      delete section.dataset.ready;
      for (const el of [...bodies, ...rows]) {
        el.style.removeProperty("--lit");
        el.style.removeProperty("--glow");
        el.style.removeProperty("--draw");
      }
    };
  }, []);

  return <span ref={ref} hidden />;
}
