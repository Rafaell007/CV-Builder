import { act } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderWithProviders } from "@/shared/testing";
import { useSkillSelection, type UseSkillSelectionResult } from "./useSkillSelection";

function setup() {
  let current!: UseSkillSelectionResult;
  function Probe(): ReactNode {
    current = useSkillSelection();
    return null;
  }
  renderWithProviders(<Probe />);
  return { result: () => current };
}

function pressEscape() {
  act(() => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  });
}

describe("useSkillSelection", () => {
  it("is not in selection mode at the start", () => {
    const { result } = setup();

    expect(result()).toMatchObject({ selecting: false, count: 0, confirming: false });
  });

  it("chooses and un-chooses skills by id and counts them", () => {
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

  it("asks for a confirmation when a skill is chosen", () => {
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

    pressEscape();

    expect(result()).toMatchObject({ selecting: false, count: 0 });
  });

  it("does nothing on Escape outside the selection mode", () => {
    const { result } = setup();

    pressEscape();

    expect(result()).toMatchObject({ selecting: false, count: 0, confirming: false });
  });

  it("leaves Escape to the confirmation while it is open", () => {
    const { result } = setup();
    act(() => result().start());
    act(() => result().toggle("link-1"));
    act(() => result().askToRemove());

    pressEscape();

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
