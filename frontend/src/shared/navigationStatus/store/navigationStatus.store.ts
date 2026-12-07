// Store for useSyncExternalStore: the navigations that are pending are the state, React subscribes to changes.
// Each reporter has an id, so two navigations at once keep the loader until the last one ends.

const pendingIds = new Set<string>();
const listeners = new Set<() => void>();
let snapshot = false;

export const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const getSnapshot = (): boolean => snapshot;

// The server renders no navigation in progress; hydration uses the same value, so the HTML always matches.
export const getServerSnapshot = (): boolean => false;

export const setNavigationPending = (id: string, pending: boolean): void => {
  if (pending) pendingIds.add(id);
  else pendingIds.delete(id);

  const next = pendingIds.size > 0;
  if (next === snapshot) return;
  snapshot = next;
  listeners.forEach((listener) => listener());
};
