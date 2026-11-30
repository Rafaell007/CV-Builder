import { act } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderWithProviders, type RenderWithProvidersOptions } from "@/shared/testing";
import { useUserSkills, type UseUserSkillsResult } from "../useUserSkills";
import {
  sampleUserSkills,
  updateUserSkillMock,
  updateUserSkillRefusedMock,
  USER_ID,
  userSkillsMock,
} from "../userSkills.mocks";
import { useUpdateUserSkill, type UseUpdateUserSkillResult } from "./useUpdateUserSkill";

function setup(options: RenderWithProvidersOptions) {
  let current!: UseUpdateUserSkillResult;
  let list!: UseUserSkillsResult;
  function Probe(): ReactNode {
    list = useUserSkills(USER_ID);
    current = useUpdateUserSkill(list.skills);
    return null;
  }
  renderWithProviders(<Probe />, options);
  return { result: () => current, list: () => list };
}

// TypeScript, ADVANCED.
const typeScript = sampleUserSkills[1]!;

describe("useUpdateUserSkill", () => {
  it("opens with the saved mastery, and UPDATE is possible only after a change", async () => {
    const { result, list } = setup({ mocks: [userSkillsMock()] });
    await expect.poll(() => list().skills).toEqual(sampleUserSkills);

    act(() => result().open(typeScript));
    expect(result()).toMatchObject({ isOpen: true, mastery: "ADVANCED", canSave: false });

    act(() => result().select("EXPERT"));
    expect(result().canSave).toBe(true);

    act(() => result().select("ADVANCED"));
    expect(result().canSave).toBe(false);
  });

  it("saves the mastery, closes the modal and shows it in the list", async () => {
    const { result, list } = setup({
      mocks: [userSkillsMock(), updateUserSkillMock(typeScript, "EXPERT")],
    });
    await expect.poll(() => list().skills).toEqual(sampleUserSkills);
    act(() => result().open(typeScript));
    act(() => result().select("EXPERT"));

    await act(() => result().submit());

    expect(result().isOpen).toBe(false);
    // The answer updates the cached skill, so the list has the new level without a reload.
    expect(list().skills?.find((skill) => skill.id === typeScript.id)?.mastery).toBe("EXPERT");
  });

  it.each(["NOT_FOUND", "FORBIDDEN"])(
    "stops UPDATE after %s when the reloaded list has no such skill",
    async (code) => {
      const withoutTypeScript = sampleUserSkills.filter((skill) => skill.id !== typeScript.id);
      const { result, list } = setup({
        mocks: [
          userSkillsMock(),
          updateUserSkillRefusedMock(typeScript.id, "EXPERT", code),
          userSkillsMock(withoutTypeScript),
        ],
      });
      await expect.poll(() => list().skills).toEqual(sampleUserSkills);
      act(() => result().open(typeScript));
      act(() => result().select("EXPERT"));

      await act(() => result().submit());
      await expect.poll(() => list().skills).toEqual(withoutTypeScript);

      expect(result()).toMatchObject({ isOpen: true, canSave: false });
      const { error } = result();
      // A second request has no mock and would replace the error; another mastery does not help either.
      await act(() => result().submit());
      expect(result().error).toBe(error);
      act(() => result().select("BEGINNER"));
      expect(result().canSave).toBe(false);
    },
  );

  it("shows NOT_FOUND, keeps the mastery and loads the list again", async () => {
    const withoutTypeScript = sampleUserSkills.filter((skill) => skill.id !== typeScript.id);
    const { result, list } = setup({
      mocks: [
        userSkillsMock(),
        updateUserSkillRefusedMock(typeScript.id, "EXPERT", "NOT_FOUND"),
        userSkillsMock(withoutTypeScript),
      ],
    });
    await expect.poll(() => list().skills).toEqual(sampleUserSkills);
    act(() => result().open(typeScript));
    act(() => result().select("EXPERT"));

    await act(() => result().submit());

    expect(result()).toMatchObject({
      isOpen: true,
      mastery: "EXPERT",
      error: "This skill is not in the list any more. The list was updated.",
    });
    await expect.poll(() => list().skills).toEqual(withoutTypeScript);
  });

  it("loads the list again on FORBIDDEN: the owner gets it when the skill is gone", async () => {
    const withoutTypeScript = sampleUserSkills.filter((skill) => skill.id !== typeScript.id);
    const { result, list } = setup({
      mocks: [
        userSkillsMock(),
        updateUserSkillRefusedMock(typeScript.id, "EXPERT", "FORBIDDEN"),
        userSkillsMock(withoutTypeScript),
      ],
    });
    await expect.poll(() => list().skills).toEqual(sampleUserSkills);
    act(() => result().open(typeScript));
    act(() => result().select("EXPERT"));

    await act(() => result().submit());

    expect(result()).toMatchObject({
      isOpen: true,
      mastery: "EXPERT",
      error: "You cannot change this skill. It may have been removed from the list.",
    });
    await expect.poll(() => list().skills).toEqual(withoutTypeScript);
  });

  it.each([
    ["FORBIDDEN", "EMAIL_NOT_VERIFIED", "Verify your email to change skills."],
    ["CONFLICT", "CONCURRENT_CHANGE", "Someone changed these skills at the same time. Try again."],
    ["BAD_USER_INPUT", undefined, "Something went wrong. Please try again later"],
  ])("shows %s (%s) in the modal", async (code, reason, text) => {
    const { result, list } = setup({
      mocks: [userSkillsMock(), updateUserSkillRefusedMock(typeScript.id, "EXPERT", code, reason)],
    });
    await expect.poll(() => list().skills).toEqual(sampleUserSkills);
    act(() => result().open(typeScript));
    act(() => result().select("EXPERT"));

    await act(() => result().submit());

    expect(result()).toMatchObject({ isOpen: true, error: text });
  });
});
