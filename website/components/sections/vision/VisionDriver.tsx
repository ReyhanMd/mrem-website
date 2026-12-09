"use client";

import { useEffect, useRef } from "react";
import { clamp, onScrollFrame } from "@/lib/motion/scroll";

/**
 * The scrubbed part of vision and mission (MOTION.md 6.4), all from one scroll reader:
 *   --fill   on the statement: how many words the light has reached (CSS lights each word with a soft edge)
 *   --cover  on each mission panel: how far the next panel has settled over it (scale to 0.94, dim to 0.4)
 *   the launch film's playhead, following the scroll with a light lag; seeks are chained, never stacked
 * With reduced motion it does nothing: the CSS defaults show the statement lit, the panels listed and
 * the film's poster.
 */
export function VisionDriver() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const section = ref.current?.closest<HTMLElement>(".vm");
    if (!section) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const statement = section.querySelector<HTMLElement>(".vm-statement");
    const panels = Array.from(section.querySelectorAll<HTMLElement>(".vm-panel"));
    const grid = section.querySelector<HTMLElement>(".vm-grid");
    const frame = section.querySelector<HTMLElement>(".vm-frame");
    const video = section.querySelector<HTMLVideoElement>(".vm-video");
    const words = Number(statement?.style.getPropertyValue("--n") || 0);
    const wide = window.matchMedia("(min-width: 768px)");
    const prev = new Map<HTMLElement, string>();

    const set = (el: HTMLElement, k: string, v: number) => {
      const s = v.toFixed(3);
      if (prev.get(el) === k + s) return;
      prev.set(el, k + s);
      el.style.setProperty(k, s);
    };

    // ---- the film: loaded when the section is a viewport away, then scrubbed by currentTime
    let target = 0;
    let current = 0;
    let raf = 0;
    let last = 0;
    let pending = false;
    let primed = false;
    const seek = () => {
      if (!video || !primed || !video.duration) return;
      if (video.seeking) {
        pending = true;
        return;
      }
      const t = current * (video.duration - 0.05);
      if (Math.abs(video.currentTime - t) > 1 / 60) video.currentTime = t;
    };
    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000 || 1 / 60);
      last = now;
      current += (target - current) * (1 - Math.exp(-dt * 10));
      if (Math.abs(target - current) < 0.0005) current = target;
      seek();
      if (current !== target) raf = requestAnimationFrame(tick);
    };
    const follow = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const onSeeked = () => {
      if (video && primed) video.dataset.ready = "true";
      if (pending) {
        pending = false;
        seek();
      }
    };
    const onMeta = () => {
      if (!video) return;
      // iOS paints nothing for a video that has never played; a muted play and pause primes the decoder
      video
        .play()
        .catch(() => {})
        .finally(() => {
          video.pause();
          primed = true;
          video.currentTime = current * (video.duration - 0.05);
        });
    };
    if (video) {
      video.addEventListener("seeked", onSeeked);
      video.addEventListener("loadedmetadata", onMeta, { once: true });
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (!video || !entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        video.preload = "auto";
        video.load();
      },
      { rootMargin: "100% 0px" },
    );
    if (video) io.observe(section);

    // ---- the mission panels' sticky tops, measured on resize
    let tops: number[] = [];
    const measure = () => {
      tops = panels.map((p) => Number.parseFloat(getComputedStyle(p).top) || 0);
    };
    measure();

    const read = () => {
      const vh = window.innerHeight;
      const sr = section.getBoundingClientRect();
      if (sr.bottom < -vh || sr.top > vh * 2) return;

      if (statement && words) {
        const r = statement.getBoundingClientRect();
        const p = clamp((vh * 0.85 - r.top) / (vh * 0.35 + r.height));
        set(statement, "--fill", p * (words + 3));
      }

      for (let j = 0; j < panels.length - 1; j++) {
        const next = panels[j + 1].getBoundingClientRect();
        set(panels[j], "--cover", 1 - clamp((next.top - tops[j + 1]) / (vh * 0.7)));
      }

      if (video && grid && frame) {
        let p: number;
        if (wide.matches) {
          const r = grid.getBoundingClientRect();
          p = clamp((vh * 0.6 - r.top) / (r.height - vh * 0.4));
        } else {
          const r = frame.getBoundingClientRect();
          p = clamp((vh * 0.9 - r.top) / (vh * 0.55 + r.height));
        }
        target = p;
        follow();
      }
    };

    const off = onScrollFrame(read);
    const onResize = () => measure();
    window.addEventListener("resize", onResize, { passive: true });
    wide.addEventListener("change", onResize);

    return () => {
      off();
      io.disconnect();
      window.removeEventListener("resize", onResize);
      wide.removeEventListener("change", onResize);
      if (raf) cancelAnimationFrame(raf);
      if (video) {
        video.removeEventListener("seeked", onSeeked);
        video.removeEventListener("loadedmetadata", onMeta);
      }
      for (const el of prev.keys()) {
        el.style.removeProperty("--fill");
        el.style.removeProperty("--cover");
      }
    };
  }, []);

  return <span ref={ref} hidden />;
}
