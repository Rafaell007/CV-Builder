import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useNavigationPending } from "../useNavigationPending";
import { useReportNavigationPending } from "./useReportNavigationPending";

describe("useReportNavigationPending", () => {
  it("makes the app pending while it reports true and idle after it reports false", () => {
    const { result, rerender } = renderHook(
      ({ pending }) => {
        useReportNavigationPending(pending);
        return useNavigationPending();
      },
      { initialProps: { pending: false } },
    );

    expect(result.current).toBe(false);

    rerender({ pending: true });

    expect(result.current).toBe(true);

    rerender({ pending: false });

    expect(result.current).toBe(false);
  });

  it("ends the pending state when the reporter unmounts", () => {
    const reporter = renderHook(() => useReportNavigationPending(true));
    const reader = renderHook(() => useNavigationPending());

    expect(reader.result.current).toBe(true);

    reporter.unmount();

    expect(reader.result.current).toBe(false);
  });
});
