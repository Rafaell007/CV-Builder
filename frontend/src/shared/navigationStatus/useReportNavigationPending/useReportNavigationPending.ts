"use client";

import { useEffect, useId } from "react";
import { setNavigationPending } from "../store";

/** Tells the store that this component waits for a navigation while `pending` is true, and when it unmounts. */
export function useReportNavigationPending(pending: boolean): void {
  const id = useId();

  useEffect(() => {
    if (!pending) return;
    setNavigationPending(id, true);
    return () => setNavigationPending(id, false);
  }, [id, pending]);
}
