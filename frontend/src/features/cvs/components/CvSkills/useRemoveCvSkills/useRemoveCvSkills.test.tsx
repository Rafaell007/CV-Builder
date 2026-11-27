import { act } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderWithProviders, type RenderWithProvidersOptions } from "@/shared/testing";
import { CV_ID, cvSkillsMock, removeCvSkillsMock } from "../cvSkills.mocks";
import { useRemoveCvSkills, type UseRemoveCvSkillsResult } from "./useRemoveCvSkills";

// The selection mode itself (choose, count, Escape, cancel) is tested in `useSkillSelection` (features/skills).

function setup(options: RenderWithProvidersOptions = { mocks: [] }) {
  let current!: UseRemoveCvSkillsResult;
  function Probe(): ReactNode {
    current = useRemoveCvSkills(CV_ID);
    return null;
  }
  renderWithProviders(<Probe />, options);
  return { result: () => current };
}

describe("useRemoveCvSkills", () => {
  it("is not in selection mode at the start", () => {
    const { result } = setup();

    expect(result()).toMatchObject({ selecting: false, count: 0, confirming: false });
  });

  it("sends nothing when confirm is called without a choice", async () => {
    // No mock for `removeCvSkills`: a request would fail the test.
    const { result } = setup();

    await expect(act(() => result().confirm())).resolves.toBe(false);
    expect(result().pending).toBe(false);
  });

  it("removes the chosen skills, then leaves the mode", async () => {
    const { result } = setup({
      mocks: [cvSkillsMock(), removeCvSkillsMock(["link-1"]), cvSkillsMock([])],
    });
    act(() => result().start());
    act(() => result().toggle("link-1"));
    act(() => result().askToRemove());

    await act(async () => {
      await result().confirm();
    });

    expect(result()).toMatchObject({ selecting: false, confirming: false, count: 0 });
  });
});
