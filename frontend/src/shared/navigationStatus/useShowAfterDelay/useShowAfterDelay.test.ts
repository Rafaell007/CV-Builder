import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useShowAfterDelay } from "./useShowAfterDelay";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const render = (active: boolean) =>
  renderHook(({ active }) => useShowAfterDelay(active, 150), { initialProps: { active } });

describe("useShowAfterDelay", () => {
  it("is false when not active", () => {
    const { result } = render(false);

    act(() => vi.advanceTimersByTime(1000));

    expect(result.current).toBe(false);
  });

  it("is false before the delay and true after it", () => {
    const { result } = render(true);

    act(() => vi.advanceTimersByTime(149));

    expect(result.current).toBe(false);

    act(() => vi.advanceTimersByTime(1));

    expect(result.current).toBe(true);
  });

  it("never shows when the wait ends before the delay", () => {
    const { result, rerender } = render(true);

    act(() => vi.advanceTimersByTime(100));
    rerender({ active: false });
    act(() => vi.advanceTimersByTime(1000));

    expect(result.current).toBe(false);
  });

  it("turns false at once when the wait ends", () => {
    const { result, rerender } = render(true);
    act(() => vi.advanceTimersByTime(150));

    rerender({ active: false });

    expect(result.current).toBe(false);
  });

  it("starts the delay again for the next wait", () => {
    const { result, rerender } = render(true);
    act(() => vi.advanceTimersByTime(150));
    rerender({ active: false });

    rerender({ active: true });

    expect(result.current).toBe(false);

    act(() => vi.advanceTimersByTime(150));

    expect(result.current).toBe(true);
  });
});
