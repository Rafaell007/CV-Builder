import { afterEach, describe, expect, it, vi } from "vitest";
import { getSnapshot, setNavigationPending, subscribe } from "./navigationStatus.store";

afterEach(() => {
  setNavigationPending("a", false);
  setNavigationPending("b", false);
});

describe("navigationStatus store", () => {
  it("is idle at the start", () => {
    expect(getSnapshot()).toBe(false);
  });

  it("is pending while a navigation is pending", () => {
    setNavigationPending("a", true);

    expect(getSnapshot()).toBe(true);
  });

  it("stays pending until the last of two navigations ends", () => {
    setNavigationPending("a", true);
    setNavigationPending("b", true);
    setNavigationPending("a", false);

    expect(getSnapshot()).toBe(true);

    setNavigationPending("b", false);

    expect(getSnapshot()).toBe(false);
  });

  it("tells the listeners only when the state changes", () => {
    const listener = vi.fn();
    const unsubscribe = subscribe(listener);

    setNavigationPending("a", true);
    setNavigationPending("b", true);
    setNavigationPending("a", false);
    setNavigationPending("b", false);
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("does not tell a listener that unsubscribed", () => {
    const listener = vi.fn();
    subscribe(listener)();

    setNavigationPending("a", true);

    expect(listener).not.toHaveBeenCalled();
  });

  it("ignores an end of a navigation that never started", () => {
    const listener = vi.fn();
    const unsubscribe = subscribe(listener);

    setNavigationPending("a", false);
    unsubscribe();

    expect(listener).not.toHaveBeenCalled();
  });
});
