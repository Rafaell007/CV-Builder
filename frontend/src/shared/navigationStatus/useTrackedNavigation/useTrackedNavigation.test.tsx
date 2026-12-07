import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useNavigationPending } from "../useNavigationPending";
import { useTrackedNavigation } from "./useTrackedNavigation";

describe("useTrackedNavigation", () => {
  it("runs the navigation", () => {
    const navigate = vi.fn();
    const { result } = renderHook(() => useTrackedNavigation());

    act(() => result.current(navigate));

    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it("is pending until the transition ends", async () => {
    let finish = () => {};
    const slow = new Promise<void>((resolve) => (finish = resolve));
    const { result } = renderHook(() => ({
      navigate: useTrackedNavigation(),
      pending: useNavigationPending(),
    }));

    act(() => {
      result.current.navigate(async () => {
        await slow;
      });
    });

    expect(result.current.pending).toBe(true);

    await act(async () => finish());

    expect(result.current.pending).toBe(false);
  });
});
