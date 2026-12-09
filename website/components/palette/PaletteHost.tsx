"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import { PALETTE_EVENT } from "./events";

type Item = { t: string; h: string; s: string; k: "page" | "file" | "notice" | "action" };

const CommandPalette = lazy(() => import("./CommandPalette").then((m) => ({ default: m.CommandPalette })));

/**
 * Listens for Ctrl/Cmd + K, "/" and the header's search button, and only then loads the palette.
 * The palette's code (cmdk and its dialog) stays out of every page's first load.
 */
export function PaletteHost({ actions }: { actions: Item[] }) {
  const [wanted, setWanted] = useState(false);

  useEffect(() => {
    if (wanted) return;
    const want = () => setWanted(true);
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if (((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        want();
      }
    };
    // Warm the chunk when the pointer heads for search, so it opens without a wait.
    const warm = (e: Event) => {
      if ((e.target as HTMLElement | null)?.closest?.("[data-palette-trigger]")) void import("./CommandPalette");
    };
    window.addEventListener(PALETTE_EVENT, want);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerover", warm, { passive: true });
    return () => {
      window.removeEventListener(PALETTE_EVENT, want);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerover", warm);
    };
  }, [wanted]);

  if (!wanted) return null;
  return (
    <Suspense fallback={null}>
      <CommandPalette actions={actions} initialOpen />
    </Suspense>
  );
}
