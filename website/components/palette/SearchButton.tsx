"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { openPalette } from "./events";

/** Opens the command palette. Shows the shortcut for this platform once it is known (Ctrl K or ⌘ K). */
export function SearchButton({ compact = false }: { compact?: boolean }) {
  const [mod, setMod] = useState<string | null>(null);
  useEffect(() => {
    setMod(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "⌘" : "Ctrl");
  }, []);
  return (
    <button
      type="button"
      onClick={openPalette}
      aria-label="Search pages, notices and documents"
      aria-keyshortcuts="Control+K Meta+K"
      data-palette-trigger
      className={`group inline-flex h-10 items-center gap-2 rounded-sm text-bone-dim transition-colors duration-150 hover:text-bone ${compact ? "w-10 justify-center" : "px-3"}`}
    >
      <Search aria-hidden size={17} strokeWidth={1.75} />
      {compact ? null : (
        <>
          <span className="text-[0.9375rem] font-medium">Search</span>
          {mod ? (
            <kbd className="type-caption whitespace-nowrap rounded-[3px] border border-line-strong px-1.5 py-px font-sans text-bone-faint transition-colors group-hover:border-bone-faint">
              {mod} K
            </kbd>
          ) : null}
        </>
      )}
    </button>
  );
}
