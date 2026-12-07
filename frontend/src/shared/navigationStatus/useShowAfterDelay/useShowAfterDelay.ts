"use client";

import { useEffect, useState } from "react";

/**
 * True when `active` has been true for `delayMs`. A short wait ends before the delay, so nothing flashes.
 * It turns false at once when `active` does, and the next time the delay starts again.
 */
export function useShowAfterDelay(active: boolean, delayMs: number): boolean {
  const [elapsed, setElapsed] = useState(false);

  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setElapsed(true), delayMs);
    return () => {
      clearTimeout(timer);
      setElapsed(false);
    };
  }, [active, delayMs]);

  return active && elapsed;
}
