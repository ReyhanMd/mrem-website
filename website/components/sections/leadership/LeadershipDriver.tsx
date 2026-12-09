"use client";

import { useEffect, useRef } from "react";
import { onScrollFrame } from "@/lib/motion/scroll";

/**
 * Portrait drift (MOTION.md 6.10): each frame's photograph moves a few percent against the scroll,
 * by where the frame sits in the window (--py, -1 at the bottom edge to 1 at the top).
 */
export function LeadershipDriver() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const section = ref.current?.closest<HTMLElement>(".ld");
    if (!section) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const frames = Array.from(section.querySelectorAll<HTMLElement>(".ld-frame"));
    const read = () => {
      const vh = window.innerHeight;
      for (const f of frames) {
        const r = f.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) continue;
        const py = Math.max(-1, Math.min(1, (vh / 2 - (r.top + r.height / 2)) / (vh / 2 + r.height / 2)));
        f.style.setProperty("--py", py.toFixed(3));
      }
    };
    const off = onScrollFrame(read);
    return () => {
      off();
      frames.forEach((f) => f.style.removeProperty("--py"));
    };
  }, []);

  return <span ref={ref} hidden />;
}
