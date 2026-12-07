import { act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen } from "@/shared/testing";
import { setNavigationPending } from "../store";
import { NAVIGATION_LOADER_DELAY_MS } from "./navigationLoader.constants";
import { NavigationLoader } from "./NavigationLoader";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  setNavigationPending("test", false);
  vi.useRealTimers();
});

describe("NavigationLoader", () => {
  it("shows nothing while no navigation is pending", () => {
    renderWithProviders(<NavigationLoader label="Loading" />);

    act(() => vi.advanceTimersByTime(1000));

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("shows the loader when a navigation takes longer than the delay", () => {
    renderWithProviders(<NavigationLoader label="Loading" />);

    act(() => setNavigationPending("test", true));
    act(() => vi.advanceTimersByTime(NAVIGATION_LOADER_DELAY_MS - 1));

    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(1));

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });

  it("never shows the loader for a fast navigation", () => {
    renderWithProviders(<NavigationLoader label="Loading" />);

    act(() => setNavigationPending("test", true));
    act(() => vi.advanceTimersByTime(NAVIGATION_LOADER_DELAY_MS - 50));
    act(() => setNavigationPending("test", false));
    act(() => vi.advanceTimersByTime(1000));

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("hides the loader when the navigation ends", () => {
    renderWithProviders(<NavigationLoader label="Loading" />);
    act(() => setNavigationPending("test", true));
    act(() => vi.advanceTimersByTime(NAVIGATION_LOADER_DELAY_MS));

    act(() => setNavigationPending("test", false));

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
