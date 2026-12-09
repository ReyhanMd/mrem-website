"use client";

import { useEffect, useRef } from "react";
import { onScrollFrame, range } from "@/lib/motion/scroll";

/**
 * The finale's two motions (MOTION.md 6.13):
 *   lights   the drawing brightens as the section arrives (--on, 0 to 1), as if the windows come on;
 *   magnet   on a fine pointer, Apply leans up to 10 px toward the cursor when it comes within 120 px,
 *            and settles back when it leaves. Keyboard focus never moves it.
 * Reduced motion: neither runs; the drawing is shown lit.
 */
export function FinaleDriver() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const section = ref.current?.closest<HTMLElement>(".fn");
    if (!section) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    section.dataset.ready = "true";

    const read = () => {
      const r = section.getBoundingClientRect();
      const vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      const p = Math.max(0, Math.min(1, (vh - r.top) / vh));
      section.style.setProperty("--on", range(p, 0.35, 0.9).toFixed(3));
    };
    const off = onScrollFrame(read);

    const magnet = section.querySelector<HTMLElement>(".fn-magnet");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    let raf = 0;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    const step = () => {
      raf = 0;
      x += (tx - x) * 0.18;
      y += (ty - y) * 0.18;
      if (Math.abs(tx - x) < 0.05 && Math.abs(ty - y) < 0.05) {
        x = tx;
        y = ty;
      }
      magnet!.style.transform = x || y ? `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)` : "";
      if (x !== tx || y !== ty) raf = requestAnimationFrame(step);
    };
    const onMove = (e: PointerEvent) => {
      if (!magnet || !fine.matches) return;
      const b = magnet.getBoundingClientRect();
      const dx = e.clientX - (b.left + b.width / 2);
      const dy = e.clientY - (b.top + b.height / 2);
      const reach = Math.max(0, 1 - Math.hypot(Math.max(0, Math.abs(dx) - b.width / 2), Math.max(0, Math.abs(dy) - b.height / 2)) / 120);
      tx = reach ? (dx / Math.max(1, Math.hypot(dx, dy))) * 10 * reach : 0;
      ty = reach ? (dy / Math.max(1, Math.hypot(dx, dy))) * 10 * reach : 0;
      if (!raf) raf = requestAnimationFrame(step);
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      if (!raf && magnet) raf = requestAnimationFrame(step);
    };
    section.addEventListener("pointermove", onMove, { passive: true });
    section.addEventListener("pointerleave", onLeave);

    return () => {
      off();
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
      if (magnet) magnet.style.transform = "";
      section.style.removeProperty("--on");
      delete section.dataset.ready;
    };
  }, []);

  return <span ref={ref} hidden />;
}
