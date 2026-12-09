"use client";

import { Menu, Phone, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { SectionMeta } from "@/lib/content/sections";
import { openPalette } from "@/components/palette/events";

type Props = {
  sections: SectionMeta[];
  quick: { label: string; href: string; external?: boolean }[];
  apply: { label: string; href: string };
  call: { label: string; href: string };
  brand: ReactNode;
};

/** Lets the page scroll again. Safe to call more than once. */
const settle = () => {
  document.documentElement.classList.remove("menu-open");
  window.__lenis?.start();
};

/**
 * The phone and tablet menu: a full screen of sections, with results, logins and search first.
 * A native modal <dialog>: the browser traps focus, makes the page inert and closes it on Escape.
 */
export function MobileMenu({ sections, quick, apply, call, brand }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  const show = () => {
    const d = ref.current;
    if (!d || d.open) return;
    d.dataset.state = "open";
    d.showModal();
    document.documentElement.classList.add("menu-open");
    window.__lenis?.stop();
  };
  const hide = useCallback((animate = true) => {
    const d = ref.current;
    if (!d?.open) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    d.dataset.state = "closed";
    const done = () => {
      d.close();
      settle();
    };
    if (!animate || reduce) done();
    else window.setTimeout(done, 220);
  }, []);

  // A navigation from inside the menu closes it at once; the new page's transition takes over.
  useEffect(() => hide(false), [pathname, hide]);

  // However the dialog closes (button, Escape, navigation), the page scrolls again.
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    d.addEventListener("close", settle);
    return () => d.removeEventListener("close", settle);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-haspopup="dialog"
        className="inline-flex h-10 items-center gap-2 rounded-sm px-2 text-[0.9375rem] font-medium text-bone nav:hidden"
        aria-label="Open menu"
      >
        <Menu aria-hidden size={20} strokeWidth={1.75} />
        <span className="hidden sm:inline">Menu</span>
      </button>
      <dialog
        ref={ref}
        aria-label="Menu"
        className="mobile-menu"
        onCancel={(e) => {
          e.preventDefault();
          hide();
        }}
      >
        <div className="flex h-full flex-col">
          <div className="container-site flex h-16 shrink-0 items-center justify-between">
            {brand}
            <button type="button" onClick={() => hide()} className="inline-flex h-10 items-center gap-2 rounded-sm px-2 text-[0.9375rem] font-medium text-bone" aria-label="Close menu">
              <span className="hidden sm:inline">Close</span>
              <X aria-hidden size={20} strokeWidth={1.75} />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-40" data-lenis-prevent>
            <div className="container-site">
              <ul className="grid grid-cols-2 border-y border-line">
                {quick.map((q, i) => (
                  <li key={q.label} className={`${i % 2 ? "border-l border-line" : ""} ${i > 1 ? "border-t border-line" : ""}`}>
                    <a
                      href={q.href}
                      {...(q.external ? { target: "_blank", rel: "noopener" } : {})}
                      className="flex min-h-16 items-center px-1 py-3 text-[1.0625rem] font-medium text-bone"
                    >
                      {q.label}
                    </a>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => {
                  hide(false);
                  requestAnimationFrame(openPalette);
                }}
                className="mt-5 flex h-12 w-full items-center gap-3 border border-line-strong px-4 text-left text-bone-dim"
              >
                <Search aria-hidden size={18} strokeWidth={1.75} />
                Search pages and documents
              </button>

              <nav aria-label="Main" className="mt-6">
                {sections.map((s, i) => (
                  <details
                    key={s.id}
                    className="mobile-section border-b border-line"
                    style={{ "--i": i } as CSSProperties}
                    open={pathname?.startsWith(s.href) && s.href !== "/" ? true : undefined}
                  >
                    <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-3">
                      <span className="type-h3 mobile-section-label">{s.label}</span>
                      <span aria-hidden className="mobile-section-mark" />
                    </summary>
                    <div className="pb-6">
                      <p className="mb-4 max-w-[40ch] text-[0.9375rem] text-bone-faint">{s.summary}</p>
                      {s.groups.map((g) => (
                        <div key={g.label} className="mb-4">
                          <p className="type-caption mb-1 text-bone-faint">{g.label}</p>
                          <ul>
                            {g.links.map((l) => (
                              <li key={l.href + l.label}>
                                <Link href={l.href} className="flex min-h-11 items-center justify-between gap-3 text-[1.0625rem] text-bone-dim" aria-current={pathname === l.href ? "page" : undefined}>
                                  {l.label}
                                  {l.note ? <span className="type-caption text-bone-faint">{l.note}</span> : null}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                      <Link href={s.href} className="mt-1 inline-flex min-h-11 items-center font-medium text-pale-gold">
                        Go to {s.label}
                      </Link>
                    </div>
                  </details>
                ))}
              </nav>
            </div>
          </div>

          <div className="mobile-menu-actions absolute inset-x-0 bottom-0 border-t border-line bg-void/95 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
            <div className="container-site flex gap-3">
              <a href={call.href} className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full border border-line-strong px-5 font-medium text-bone">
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
              </a>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
