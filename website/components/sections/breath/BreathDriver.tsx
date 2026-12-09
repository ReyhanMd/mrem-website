"use client";

import { useEffect, useRef } from "react";
import { onScrollFrame, passProgress, range } from "@/lib/motion/scroll";

/**
 * The flood (--f) follows the section through the viewport: it rises as the section arrives, holds
 * while it fills the screen and drains as it leaves. The intake counts in once, the first time the
 * flood is up. The server renders the final number, so nothing is lost without script.
 */
export function BreathDriver() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const section = ref.current?.closest<HTMLElement>(".br");
    const num = section?.querySelector<HTMLElement>(".br-count");
    if (!section || !num) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const to = Number(num.dataset.to) || 0;
    // count only if the reader has not reached it yet
    let counted = section.getBoundingClientRect().top < window.innerHeight * 0.5;
    if (!counted) num.textContent = "0";
    let raf = 0;
    const count = () => {
      const t0 = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / 1400);
        num.textContent = String(Math.round(to * (1 - Math.pow(1 - t, 4))));
        if (t < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };

    let last = "";
    const read = () => {
      const p = passProgress(section);
      const f = range(p, 0.2, 0.4) * (1 - range(p, 0.66, 0.86));
      const s = f.toFixed(3);
      if (s !== last) {
        last = s;
        section.style.setProperty("--f", s);
      }
      if (!counted && f > 0.6) {
        counted = true;
        count();
      }
    };
    const off = onScrollFrame(read);
    return () => {
      off();
      cancelAnimationFrame(raf);
      num.textContent = String(to);
      section.style.removeProperty("--f");
    };
  }, []);

  return <span ref={ref} hidden />;
}
