"use client";

import { useTransition, type TransitionStartFunction } from "react";
import { useReportNavigationPending } from "../useReportNavigationPending";

/**
 * For a navigation that is not a link, such as a click on a table row: `navigate(() => router.push(path))`. The
 * navigation runs in a transition, so the app counts it as pending until the new page is ready.
 */
export function useTrackedNavigation(): TransitionStartFunction {
  const [pending, startTransition] = useTransition();
  useReportNavigationPending(pending);
  return startTransition;
}
