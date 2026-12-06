"use client";

import { useEffect } from "react";
import { heroLight, LIGHT_PROPS, mixLight, PRESETS, writeLight, type Light, type LightName } from "@/lib/motion/light";
import { clamp, onScrollFrame, pinProgress, prefersReducedMotion } from "@/lib/motion/scroll";

/**
 * The home page's light (MOTION.md §3). Each home section declares a time of day with `data-light`
 * (the hero uses "hero" and runs its own dawn). The section under the middle of the viewport sets the
 * light; across the last quarter of it, the light blends into the next section's.
 */
export function LightDriver() {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.time = "scroll";
    const sections = () => Array.from(document.querySelectorAll<HTMLElement>("[data-light]"));
    const lightOf = (el: HTMLElement): Light => {
      const name = el.dataset.light;
      if (name === "hero") return heroLight(prefersReducedMotion() ? 1 : pinProgress(el));
      return PRESETS[(name as LightName) in PRESETS ? (name as LightName) : "plain"];
    };

    const read = () => {
      const list = sections();
      if (!list.length) return;
      const mid = window.innerHeight / 2;
      let i = list.findIndex((el) => {
        const r = el.getBoundingClientRect();
        return r.top <= mid && r.bottom > mid;
      });
      if (i < 0) i = list[0].getBoundingClientRect().top > mid ? 0 : list.length - 1;
      const el = list[i];
      const r = el.getBoundingClientRect();
      const local = clamp((mid - r.top) / r.height);
      const next = list[i + 1];
      const blend = next ? clamp((local - 0.75) / 0.25) : 0;
      const here = lightOf(el);
      writeLight(root, next && blend > 0 ? mixLight(here, lightOf(next), blend * blend * (3 - 2 * blend)) : here);
    };

    const off = onScrollFrame(read);
    return () => {
      off();
      for (const p of LIGHT_PROPS) root.style.removeProperty(p);
    };
  }, []);
  return null;
}
