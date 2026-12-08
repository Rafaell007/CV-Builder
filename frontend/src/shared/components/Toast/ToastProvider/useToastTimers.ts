import { useCallback, useEffect, useRef } from "react";

/**
 * Starts one timer per toast and clears them all when the provider unmounts. The count starts when the toast is
 * shown, and the pointer, the focus, the window and other toasts cannot pause it. Radix has its own timer, but it
 * pauses while the pointer is over the toasts, while focus is inside them and while the window is blurred, so a
 * toast could stay on the page for good. An infinite `ms` (an error toast) starts no timer.
 */
export function useToastTimers() {
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const running = timers.current;
    return () => running.forEach(clearTimeout);
  }, []);

  return useCallback((ms: number, onElapsed: () => void) => {
    if (!Number.isFinite(ms)) return;
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      onElapsed();
    }, ms);
    timers.current.add(timer);
  }, []);
}
