"use client";

import { useEffect, useRef } from "react";
import { onScrollFrame, pinProgress } from "@/lib/motion/scroll";

/**
 * Pin mode (wide and tall enough): the section's progress moves the strip sideways (--x, in px)
 * with a light follow, so a wheel step glides. The strip's own width sets how far it travels; the
 * section is 300vh at most, so a longer strip simply moves faster. Each photograph drifts a little
 * inside its frame against the travel (--sx, -1 to 1 across the window), and the rule under the strip
 * shows how far along it the reader is (--p).
 * Everywhere: a frame opens in the lightbox (a native modal dialog: Esc and the Close button shut it
 * and focus returns to the frame).
 */
export function LifeDriver() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const section = ref.current?.closest<HTMLElement>(".lf");
    const strip = section?.querySelector<HTMLElement>(".lf-strip");
    const box = section?.querySelector<HTMLDialogElement>(".lf-box");
    if (!section || !strip || !box) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pinMode = window.matchMedia("screen and (min-width: 768px) and (min-height: 560px)");

    // ---- the lightbox
    const img = box.querySelector<HTMLImageElement>(".lf-box-img")!;
    const cap = box.querySelector<HTMLElement>(".lf-box-caption")!;
    let opener: HTMLElement | null = null;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>(".lf-open");
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      opener = a;
      img.src = a.dataset.full ?? a.href;
      img.alt = a.dataset.alt ?? "";
      cap.textContent = a.dataset.caption ?? "";
      box.showModal();
    };
    const onClose = () => {
      opener?.focus({ preventScroll: true });
      img.removeAttribute("src");
    };
    const onBackdrop = (e: MouseEvent) => {
      if (e.target === box) box.close();
    };
    strip.addEventListener("click", onClick);
    box.addEventListener("close", onClose);
    box.addEventListener("click", onBackdrop);

    // ---- the strip
    const frames = Array.from(strip.querySelectorAll<HTMLElement>(".lf-frame"));
    let centres: number[] = [];
    let travel = 0;
    let target = 0;
    let current = 0;
    let raf = 0;
    let last = 0;
    const measure = () => {
      travel = Math.max(0, strip.scrollWidth - strip.clientWidth);
      centres = frames.map((f) => f.offsetLeft + f.offsetWidth / 2);
    };
    const paint = () => {
      strip.style.setProperty("--x", `${(-current).toFixed(1)}px`);
      section.style.setProperty("--p", travel ? (current / travel).toFixed(4) : "0");
      const vw = window.innerWidth;
      frames.forEach((f, i) => {
        const sx = Math.max(-1.5, Math.min(1.5, (centres[i] - current - vw / 2) / vw));
        f.style.setProperty("--sx", sx.toFixed(3));
      });
    };
    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000 || 1 / 60);
      last = now;
      current += (target - current) * (1 - Math.exp(-dt * 10));
      if (Math.abs(target - current) < 0.3) current = target;
      paint();
      if (current !== target) raf = requestAnimationFrame(tick);
    };
    const read = () => {
      if (reduce.matches || !pinMode.matches) return;
      const r = section.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      target = pinProgress(section) * travel;
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    const onMode = () => {
      measure();
      if (!pinMode.matches || reduce.matches) clear();
      else paint();
    };
    const clear = () => {
      strip.style.removeProperty("--x");
      section.style.removeProperty("--p");
      frames.forEach((f) => f.style.removeProperty("--sx"));
    };
    measure();
    if (pinMode.matches && !reduce.matches) paint();
    const ro = new ResizeObserver(measure);
    ro.observe(strip);
    pinMode.addEventListener("change", onMode);
    const off = onScrollFrame(read);

    return () => {
      off();
      ro.disconnect();
      pinMode.removeEventListener("change", onMode);
      strip.removeEventListener("click", onClick);
      box.removeEventListener("close", onClose);
      box.removeEventListener("click", onBackdrop);
      if (raf) cancelAnimationFrame(raf);
      clear();
    };
  }, []);

  return <span ref={ref} hidden />;
}
