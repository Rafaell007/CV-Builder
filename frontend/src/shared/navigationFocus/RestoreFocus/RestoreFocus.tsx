"use client";

import { useEffect } from "react";

/** The element cannot hold the focus any more: it left the page, or the page keeps it hidden (`display: none`). */
function isGone(element: Node): boolean {
  if (!element.isConnected) return true;
  // Chrome, Firefox and Safari have `checkVisibility`; without it, the element counts as still there.
  return element instanceof Element && element.checkVisibility?.() === false;
}

/**
 * Puts the keyboard focus on the page's `<main>` when the element that had it is gone. A link that is used with Enter
 * belongs to the page that a client navigation replaces. Next.js keeps the old page in the DOM, hidden, so the link is
 * not removed but hidden, and the focus falls to `<body>`. The browser then sends the first Tab to its own toolbar,
 * and only the second Tab reaches the page. With the focus on `<main>`, the first Tab goes to the first control, as
 * after a full load.
 *
 * It reacts to the focus loss itself, not to the path: the browser sends `focusout` when the focused element is
 * removed or hidden. Nothing moves when the focus goes to another element (a modal, the next field), or when the
 * element is still shown (a click on an empty area). It draws nothing.
 */
export function RestoreFocus(): null {
  useEffect(() => {
    let frame = 0;

    const onFocusOut = (event: FocusEvent) => {
      // The focus goes to another element: nothing is lost.
      if (event.relatedTarget !== null) return;
      const left = event.target;
      cancelAnimationFrame(frame);
      // After the page is painted, so the main of the new page exists and Radix has returned the focus it owns.
      frame = requestAnimationFrame(() => {
        if (!(left instanceof Node) || !isGone(left)) return;
        const active = document.activeElement;
        if (active !== null && active !== document.body) return;
        const main = document.querySelector("main");
        if (main === null) return;
        // Not a tab stop: only a target for the focus, so the Tab order of the page does not change.
        main.setAttribute("tabindex", "-1");
        main.focus({ preventScroll: true });
      });
    };

    document.addEventListener("focusout", onFocusOut, true);
    return () => {
      document.removeEventListener("focusout", onFocusOut, true);
      cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
