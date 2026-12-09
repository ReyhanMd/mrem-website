"use client";

import { useLayoutEffect } from "react";
import type { TimeOfDay as Time } from "@/lib/content/sections";

/**
 * Holds the time of day for an inner page (MOTION.md §3). Writing the attribute on <html> lets the
 * registered light properties cross-fade between sections during a route change. The home page uses
 * "scroll" and drives the light itself.
 */
export function TimeOfDay({ time }: { time: Time | "scroll" }) {
  useLayoutEffect(() => {
    document.documentElement.dataset.time = time;
  }, [time]);
  return null;
}
