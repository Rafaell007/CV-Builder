"use client";

import { useLinkStatus } from "next/link";
import { useReportNavigationPending } from "../useReportNavigationPending";

/**
 * Place it inside a `Link`: it tells the store while that link waits for its page. `useLinkStatus` reads the nearest
 * Link above it, so it cannot sit next to the link. It draws nothing.
 */
export function NavigationPendingReporter(): null {
  const { pending } = useLinkStatus();
  useReportNavigationPending(pending);
  return null;
}
