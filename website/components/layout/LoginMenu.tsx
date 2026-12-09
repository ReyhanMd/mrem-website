"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

type Login = { label: string; href: string; host: string };

/**
 * Student and staff logins: outbound to MREM's ERP and staff portal, never proxied.
 * A disclosure (a button that shows a list of links), which is the right pattern for navigation:
 * Tab moves through the links, Escape or a click elsewhere closes it.
 */
export function LoginMenu({ logins }: { logins: Login[] }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onFocus = (e: FocusEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocus);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        data-state={open ? "open" : "closed"}
        className="group inline-flex h-10 items-center gap-1 whitespace-nowrap rounded-sm px-3 text-[0.9375rem] font-medium text-bone-dim transition-colors duration-150 hover:text-bone data-[state=open]:text-bone"
      >
        Log in
        <ChevronDown aria-hidden size={15} strokeWidth={1.75} className="transition-transform duration-200 group-data-[state=open]:rotate-180" />
      </button>
      <div id={id} hidden={!open} data-state={open ? "open" : "closed"} className="menu-pop absolute right-0 top-[calc(100%+12px)] z-[60] min-w-64 border border-line-strong bg-void p-1.5">
        <ul>
          {logins.map((l) => (
            <li key={l.label}>
              <a
                href={l.href}
                target="_blank"
                rel="noopener"
                onClick={() => setOpen(false)}
                className="flex flex-col rounded-[2px] px-3 py-2.5 outline-offset-[-2px] transition-colors hover:bg-[color-mix(in_oklab,var(--rim)_10%,transparent)] focus-visible:bg-[color-mix(in_oklab,var(--rim)_10%,transparent)]"
              >
                <span className="text-[0.9375rem] font-medium text-bone">{l.label}</span>
                <span className="type-caption text-bone-faint">{l.host}</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
