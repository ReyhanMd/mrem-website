"use client";

import { useEffect, useRef } from "react";
import { onScrollFrame, pinProgress } from "@/lib/motion/scroll";

/**
 * The explorer's behaviour (MOTION.md 6.5), in two modes chosen by the same media query as the CSS:
 *   pin    (wide and tall enough) the 280vh track's progress picks the programme; a row click, the
 *          arrow keys or tabbing onto a row scroll the page to that programme's beat, so scroll
 *          position and selection never disagree.
 *   strip  (phones, short windows) the panes swipe sideways; the visible one is the selection and the
 *          strip of choices above follows it; a choice scrolls the panes.
 * Reduced motion: nothing runs; the CSS lays every pane out in a grid.
 */
export function ProgrammesDriver() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const section = ref.current?.closest<HTMLElement>(".px");
    if (!section) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const track = section.querySelector<HTMLElement>(".px-track");
    const index = section.querySelector<HTMLElement>(".px-index");
    const panesBox = section.querySelector<HTMLElement>(".px-panes");
    if (!track || !index || !panesBox) return;
    const rows = Array.from(section.querySelectorAll<HTMLButtonElement>(".px-row"));
    const panes = Array.from(section.querySelectorAll<HTMLElement>(".px-pane"));
    const n = panes.length;
    const pinMode = window.matchMedia("screen and (min-width: 768px) and (min-height: 560px)");
    section.dataset.ready = "true";

    let active = 0;
    const activate = (i: number) => {
      if (i === active || i < 0 || i >= n) return;
      panesBox.dataset.dir = i > active ? "down" : "up";
      panes[active].removeAttribute("data-active");
      rows[active]?.removeAttribute("aria-current");
      active = i;
      panes[i].setAttribute("data-active", "");
      rows[i]?.setAttribute("aria-current", "true");
      if (!pinMode.matches) {
        // keep the chosen chip in view inside the strip, without moving the page
        const chip = rows[i];
        if (chip) index.scrollTo({ left: chip.offsetLeft - (index.clientWidth - chip.offsetWidth) / 2, behavior: "smooth" });
      }
    };

    // ---- pin mode: progress through the track picks the row
    const beat = (i: number) => {
      const top = track.getBoundingClientRect().top + window.scrollY;
      const travel = track.offsetHeight - window.innerHeight;
      return top + ((i + 0.5) / n) * travel;
    };
    const go = (i: number) => {
      if (pinMode.matches) {
        const y = beat(i);
        if (window.__lenis) window.__lenis.scrollTo(y, { duration: 0.9 });
        else window.scrollTo({ top: y, behavior: "smooth" });
      } else {
        const pane = panes[i];
        panesBox.scrollTo({ left: pane.offsetLeft - panesBox.offsetLeft, behavior: "smooth" });
      }
    };
    const read = () => {
      if (!pinMode.matches) return;
      const r = track.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      activate(Math.min(n - 1, Math.floor(pinProgress(track) * n)));
    };

    // ---- strip mode: the pane nearest the left edge is the selection
    let stripFrame = 0;
    const onPanesScroll = () => {
      if (pinMode.matches || stripFrame) return;
      stripFrame = requestAnimationFrame(() => {
        stripFrame = 0;
        const step = panes[1] ? panes[1].offsetLeft - panes[0].offsetLeft : panesBox.clientWidth;
        activate(Math.max(0, Math.min(n - 1, Math.round(panesBox.scrollLeft / step))));
      });
    };

    // ---- rows: click, arrows, focus
    const onClick = (e: MouseEvent) => {
      const row = (e.target as Element).closest<HTMLButtonElement>(".px-row");
      if (!row) return;
      const i = Number(row.dataset.i);
      if (!pinMode.matches) activate(i);
      go(i);
    };
    const onKey = (e: KeyboardEvent) => {
      const row = (e.target as Element).closest<HTMLButtonElement>(".px-row");
      if (!row) return;
      const i = Number(row.dataset.i);
      const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[e.key];
      if (to === undefined || to < 0 || to >= n) return;
      e.preventDefault();
      rows[to].focus({ preventScroll: true });
      if (!pinMode.matches) activate(to);
      go(to);
    };
    const onFocus = (e: FocusEvent) => {
      // tabbing onto a row in the pinned stage brings the page to its beat
      const row = (e.target as Element).closest<HTMLButtonElement>(".px-row");
      if (!row || !pinMode.matches || !row.matches(":focus-visible")) return;
      const i = Number(row.dataset.i);
      if (i !== active) go(i);
    };

    index.addEventListener("click", onClick);
    index.addEventListener("keydown", onKey);
    index.addEventListener("focusin", onFocus);
    panesBox.addEventListener("scroll", onPanesScroll, { passive: true });
    const off = onScrollFrame(read);

    return () => {
      off();
      index.removeEventListener("click", onClick);
      index.removeEventListener("keydown", onKey);
      index.removeEventListener("focusin", onFocus);
      panesBox.removeEventListener("scroll", onPanesScroll);
      if (stripFrame) cancelAnimationFrame(stripFrame);
      delete section.dataset.ready;
    };
  }, []);

  return <span ref={ref} hidden />;
}
