"use client";

import { Phone } from "lucide-react";
import { useEffect, useRef } from "react";

type Props = { apply: { label: string; href: string }; call: { label: string; href: string } };

/**
 * Phones only (BRIEF.md §4): Call and Apply stay one thumb away. The bar steps aside while the footer,
 * which carries the same actions, is on screen, and while a dialog is open.
 */
export function ActionBar({ apply, call }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = ref.current;
    const footer = document.querySelector(".site-footer");
    if (!bar || !footer) return;
    const io = new IntersectionObserver(([e]) => (bar.dataset.hidden = e.isIntersecting ? "true" : "false"), { rootMargin: "0px 0px -80px 0px" });
    io.observe(footer);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="action-bar fixed inset-x-0 bottom-0 z-40 border-t border-line bg-black/80 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 backdrop-blur-lg sm:hidden"
      style={{ viewTransitionName: "action-bar" }}
    >
      <div className="container-site flex gap-2.5">
        <a href={call.href} className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full border border-line-strong px-5 font-medium text-bone active:scale-[0.97]">
          <Phone aria-hidden size={17} strokeWidth={1.75} />
          {call.label}
        </a>
        <a
          href={apply.href}
          target="_blank"
          rel="noopener"
          className="apply-btn relative isolate inline-flex h-12 flex-1 items-center justify-center overflow-hidden rounded-full bg-sun-gold font-semibold text-black"
        >
          <span className="relative z-10">{apply.label}</span>
          <span className="sr-only"> (opens MREM's admission form in a new tab)</span>
        </a>
      </div>
    </div>
  );
}
