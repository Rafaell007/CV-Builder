"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

/**
 * Keyboard focus of the selection mode. The mode replaces the action buttons with the toolbar, so the pressed button
 * leaves the page and its focus would be lost. Entering the mode focuses CANCEL; leaving it focuses REMOVE SKILLS, or
 * ADD SKILL when the list is empty (REMOVE SKILLS is disabled then). Put each ref on its button.
 */
export function useSelectionFocus(selecting: boolean, isEmpty: boolean) {
  const addRef = useRef<HTMLButtonElement>(null);
  const removeRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const wasSelecting = useRef(selecting);

  // Not a layout effect: a closing confirmation must stop trapping the focus first.
  useEffect(() => {
    // Only a change of the mode moves the focus, not the first render of the page.
    if (wasSelecting.current === selecting) return;
    wasSelecting.current = selecting;
    if (selecting) {
      cancelRef.current?.focus();
      return;
    }
    const remove = removeRef.current;
    (remove?.disabled ? addRef.current : remove)?.focus();
  }, [selecting]);

  // The list can become empty after the mode ended (the backend answer arrives later): the browser takes the focus from
  // a button that becomes disabled. A layout effect runs before the browser does that.
  useLayoutEffect(() => {
    if (isEmpty && removeRef.current && document.activeElement === removeRef.current) {
      addRef.current?.focus();
    }
  }, [isEmpty]);

  return { addRef, removeRef, cancelRef };
}

export type UseSelectionFocusResult = ReturnType<typeof useSelectionFocus>;
