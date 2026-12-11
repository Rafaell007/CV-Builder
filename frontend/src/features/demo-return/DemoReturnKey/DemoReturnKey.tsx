"use client";

import { useEffect } from "react";

// The slide show (`/demo`) has 5 slides. Index 3 is the logo slide, the second to last one.
const SLIDES_URL = "http://localhost:5000/#3";

// A click on one of these does something, so the next Space press belongs to the app.
const INTERACTIVE =
  "a, button, input, select, textarea, label, summary, [role], [tabindex], [contenteditable]";

type Props = {
  onReturn?: (url: string) => void;
};

// Demo only. Ctrl+Alt+Space (Option+Command+Space on a Mac), or Space after a click on an empty part of the page (nothing gets focus), goes back to the slide show.
export function DemoReturnKey({ onReturn = (url) => window.location.assign(url) }: Props) {
  useEffect(() => {
    let armed = false;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      armed = event.button === 0 && target !== null && !target.closest(INTERACTIVE);
    };
    const onFocusIn = () => {
      armed = false;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      // event.code, not event.key: Option+Command+Space on a Mac gives a non-breaking space as the key.
      if (event.code !== "Space") return;
      // Ctrl+Alt+Space (Windows) or Option+Command+Space (Mac) works everywhere.
      const chord = event.altKey && (event.ctrlKey || event.metaKey);
      // Space alone only works after a click on an empty part of the page, with nothing focused.
      const nothingFocused =
        document.activeElement === null || document.activeElement === document.body;
      const plain = armed && nothingFocused && !event.altKey && !event.ctrlKey && !event.metaKey;
      if (!chord && !plain) return;
      event.preventDefault();
      onReturn(SLIDES_URL);
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onReturn]);

  return null;
}
