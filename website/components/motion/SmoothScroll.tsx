"use client";

import Lenis from "lenis";
import { useEffect } from "react";

declare global {
  interface Window {
    __lenis?: Lenis;
  }
}

/**
 * Gentle smooth scrolling on desktop (MOTION.md §1: lerp 0.1, wheelMultiplier 0.9). Lenis writes the
 * real window scroll position every frame, so the scroll engine (lib/motion/scroll.ts), sticky pins,
 * anchors, find-in-page and the back button all keep working. Off for reduced motion and on touch
 * devices, where native scrolling is better.
 */
export function SmoothScroll() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = window.matchMedia("(pointer: coarse)");
    let lenis: Lenis | null = null;

    const start = () => {
      if (lenis || reduce.matches || coarse.matches) return;
      lenis = new Lenis({
        autoRaf: true,
        lerp: 0.1,
        wheelMultiplier: 0.9,
        anchors: { offset: -80 },
        stopInertiaOnNavigate: true,
        allowNestedScroll: true,
        prevent: (node) => node.closest?.("[data-lenis-prevent], [cmdk-list], dialog") != null,
      });
      window.__lenis = lenis;
    };
    const stop = () => {
      lenis?.destroy();
      lenis = null;
      window.__lenis = undefined;
    };
    const onChange = () => (reduce.matches || coarse.matches ? stop() : start());

    start();
    reduce.addEventListener("change", onChange);
    coarse.addEventListener("change", onChange);
    return () => {
      reduce.removeEventListener("change", onChange);
      coarse.removeEventListener("change", onChange);
      stop();
    };
  }, []);

  return null;
}
