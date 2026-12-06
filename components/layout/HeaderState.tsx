"use client";

import { useEffect } from "react";

/**
 * Marks the header as scrolled (it gains its surface once the page moves) and, on the home page,
 * as "arrived" after the first scroll movement (BRIEF.md §6.2). Writes data attributes only.
 */
export function HeaderState() {
  useEffect(() => {
    const header = document.getElementById("site-header");
    if (!header) return;
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      header.dataset.scrolled = y > 8 ? "true" : "false";
      if (y > 2) document.documentElement.dataset.arrived = "true";
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return null;
}
