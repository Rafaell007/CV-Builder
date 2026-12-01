import { useEffect } from "react";
import { findScrollParent } from "./utils";

function getScrollBehavior(): ScrollBehavior {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

// An open list hangs under the field and can reach below the visible part of a scrolling container (a modal).
// On open the container scrolls just enough to show the whole list, and again when the chips wrap to a new row
// (`selectedCount` changes: the field grows and the list moves down). On close it goes back to where it was.
export function useScrollListIntoView(isOpen: boolean, menuId: string, selectedCount: number) {
  // Declared first: it must read the scroll position before the effect below scrolls.
  useEffect(() => {
    if (!isOpen) return;
    const list = document.getElementById(menuId);
    const container = list && findScrollParent(list);
    if (!container) return;
    const initialTop = container.scrollTop;
    return () => container.scrollTo?.({ top: initialTop, behavior: getScrollBehavior() });
  }, [isOpen, menuId]);

  useEffect(() => {
    if (!isOpen) return;
    document
      .getElementById(menuId)
      ?.scrollIntoView?.({ block: "nearest", behavior: getScrollBehavior() });
  }, [isOpen, menuId, selectedCount]);
}
