import { act } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderWithProviders } from "@/shared/testing";
import { useSelectionMode, type UseSelectionModeResult } from "./useSelectionMode";

function setup() {
  let current!: UseSelectionModeResult;
  function Probe(): ReactNode {
    current = useSelectionMode();
    return null;
  }
  renderWithProviders(<Probe />);
  return { result: () => current };
}

function pressKey(key: string) {
  act(() => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key }));
  });
}

describe("useSelectionMode", () => {
  it("is not in selection mode at the start", () => {
    const { result } = setup();

    expect(result()).toMatchObject({ selecting: false, count: 0, confirming: false });
  });

  it("chooses and un-chooses items by id and counts them", () => {
    const { result } = setup();
    act(() => result().start());

    act(() => result().toggle("link-1"));
    act(() => result().toggle("link-2"));
    expect(result()).toMatchObject({ selectedIds: ["link-1", "link-2"], count: 2 });

    act(() => result().toggle("link-1"));
    expect(result()).toMatchObject({ selectedIds: ["link-2"], count: 1 });
  });

  it("does not ask for a confirmation when nothing is chosen", () => {
    const { result } = setup();
    act(() => result().start());

    act(() => result().askToRemove());

    expect(result().confirming).toBe(false);
  });

  it("asks for a confirmation when an item is chosen", () => {
    const { result } = setup();
    act(() => result().start());
    act(() => result().toggle("link-1"));

    act(() => result().askToRemove());

    expect(result().confirming).toBe(true);
  });

  it("clears the choice when the mode is left and when it starts again", () => {
    const { result } = setup();
    act(() => result().start());
    act(() => result().toggle("link-1"));

    act(() => result().cancel());
    expect(result()).toMatchObject({ selecting: false, count: 0 });

    act(() => result().start());
    expect(result().count).toBe(0);
  });

  it("leaves the mode on Escape", () => {
    const { result } = setup();
    act(() => result().start());
    act(() => result().toggle("link-1"));

    pressKey("Escape");

    expect(result()).toMatchObject({ selecting: false, count: 0 });
  });

  it("keeps the mode and the choice on any other key", () => {
    const { result } = setup();
    act(() => result().start());
    act(() => result().toggle("link-1"));

    pressKey("Enter");

    expect(result()).toMatchObject({ selecting: true, selectedIds: ["link-1"] });
  });

  it("does nothing on Escape outside the selection mode", () => {
    const { result } = setup();

    pressKey("Escape");

    expect(result()).toMatchObject({ selecting: false, count: 0, confirming: false });
  });

  it("leaves Escape to the confirmation while it is open", () => {
    const { result } = setup();
    act(() => result().start());
    act(() => result().toggle("link-1"));
    act(() => result().askToRemove());

    pressKey("Escape");

    expect(result()).toMatchObject({ selecting: true, confirming: true, count: 1 });
  });

  it("keeps the choice when the confirmation is closed", () => {
    const { result } = setup();
    act(() => result().start());
    act(() => result().toggle("link-1"));
    act(() => result().askToRemove());

    act(() => result().closeConfirm());

    expect(result()).toMatchObject({ selecting: true, confirming: false, count: 1 });
  });
});
