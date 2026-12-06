"use client";

import { useEffect, useRef } from "react";

/** Fills the record's rails once, as the list comes into view (data-in on the section). */
export function RecordDriver() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const section = ref.current?.closest<HTMLElement>(".rc");
    const table = section?.querySelector<HTMLElement>(".rc-table");
    if (!section || !table) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = table.getBoundingClientRect();
    // already on screen or scrolled past (a reload partway down): leave it lit
    if (r.top < window.innerHeight * 0.85) return;
    section.dataset.ready = "true";
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          section.dataset.in = "true";
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -20% 0px" },
    );
    io.observe(table);
    return () => {
      io.disconnect();
      delete section.dataset.ready;
      delete section.dataset.in;
    };
  }, []);

  return <span ref={ref} hidden />;
}
