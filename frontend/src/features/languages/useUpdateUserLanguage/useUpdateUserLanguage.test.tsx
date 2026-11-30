import { act } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderWithProviders, type RenderWithProvidersOptions } from "@/shared/testing";
import { useUserLanguages, type UseUserLanguagesResult } from "../useUserLanguages";
import {
  sampleUserLanguages,
  updateUserLanguageMock,
  updateUserLanguageRefusedMock,
  USER_ID,
  userLanguagesMock,
} from "../userLanguages.mocks";
import { useUpdateUserLanguage, type UseUpdateUserLanguageResult } from "./useUpdateUserLanguage";

function setup(options: RenderWithProvidersOptions) {
  let current!: UseUpdateUserLanguageResult;
  let list!: UseUserLanguagesResult;
  function Probe(): ReactNode {
    list = useUserLanguages(USER_ID);
    current = useUpdateUserLanguage(list.languages);
    return null;
  }
  renderWithProviders(<Probe />, options);
  return { result: () => current, list: () => list };
}

// German, C1.
const german = sampleUserLanguages[1]!;

describe("useUpdateUserLanguage", () => {
  it("opens with the saved proficiency, and UPDATE is possible only after a change", async () => {
    const { result, list } = setup({ mocks: [userLanguagesMock()] });
    await expect.poll(() => list().languages).toEqual(sampleUserLanguages);

    act(() => result().open(german));
    expect(result()).toMatchObject({ isOpen: true, proficiency: "C1", canSave: false });

    act(() => result().select("C2"));
    expect(result().canSave).toBe(true);

    act(() => result().select("C1"));
    expect(result().canSave).toBe(false);
  });

  it("saves the proficiency, closes the modal and shows it in the list", async () => {
    const { result, list } = setup({
      mocks: [userLanguagesMock(), updateUserLanguageMock(german, "C2")],
    });
    await expect.poll(() => list().languages).toEqual(sampleUserLanguages);
    act(() => result().open(german));
    act(() => result().select("C2"));

    await act(() => result().submit());

    expect(result().isOpen).toBe(false);
    // The answer updates the cached language, so the list has the new level without a reload.
    expect(list().languages?.find((language) => language.id === german.id)?.proficiency).toBe("C2");
  });

  it.each(["NOT_FOUND", "FORBIDDEN"])(
    "stops UPDATE after %s when the reloaded list has no such language",
    async (code) => {
      const withoutGerman = sampleUserLanguages.filter((language) => language.id !== german.id);
      const { result, list } = setup({
        mocks: [
          userLanguagesMock(),
          updateUserLanguageRefusedMock(german.id, "C2", code),
          userLanguagesMock(withoutGerman),
        ],
      });
      await expect.poll(() => list().languages).toEqual(sampleUserLanguages);
      act(() => result().open(german));
      act(() => result().select("C2"));

      await act(() => result().submit());
      await expect.poll(() => list().languages).toEqual(withoutGerman);

      expect(result()).toMatchObject({ isOpen: true, canSave: false });
      const { error } = result();
      // A second request has no mock and would replace the error; another level does not help either.
      await act(() => result().submit());
      expect(result().error).toBe(error);
      act(() => result().select("A1"));
      expect(result().canSave).toBe(false);
    },
  );

  it("shows NOT_FOUND, keeps the proficiency and loads the list again", async () => {
    const withoutGerman = sampleUserLanguages.filter((language) => language.id !== german.id);
    const { result, list } = setup({
      mocks: [
        userLanguagesMock(),
        updateUserLanguageRefusedMock(german.id, "C2", "NOT_FOUND"),
        userLanguagesMock(withoutGerman),
      ],
    });
    await expect.poll(() => list().languages).toEqual(sampleUserLanguages);
    act(() => result().open(german));
    act(() => result().select("C2"));

    await act(() => result().submit());

    expect(result()).toMatchObject({
      isOpen: true,
      proficiency: "C2",
      error: "This language is not in the list any more. The list was updated.",
    });
    await expect.poll(() => list().languages).toEqual(withoutGerman);
  });

  it("loads the list again on FORBIDDEN: the owner gets it when the language is gone", async () => {
    const withoutGerman = sampleUserLanguages.filter((language) => language.id !== german.id);
    const { result, list } = setup({
      mocks: [
        userLanguagesMock(),
        updateUserLanguageRefusedMock(german.id, "C2", "FORBIDDEN"),
        userLanguagesMock(withoutGerman),
      ],
    });
    await expect.poll(() => list().languages).toEqual(sampleUserLanguages);
    act(() => result().open(german));
    act(() => result().select("C2"));

    await act(() => result().submit());

    expect(result()).toMatchObject({
      isOpen: true,
      proficiency: "C2",
      error: "You cannot change this language. It may have been removed from the list.",
    });
    await expect.poll(() => list().languages).toEqual(withoutGerman);
  });

  it.each([
    ["FORBIDDEN", "EMAIL_NOT_VERIFIED", "Verify your email to change languages."],
    [
      "CONFLICT",
      "CONCURRENT_CHANGE",
      "Someone changed these languages at the same time. Try again.",
    ],
    ["BAD_USER_INPUT", undefined, "Something went wrong. Please try again later"],
  ])("shows %s (%s) in the modal", async (code, reason, text) => {
    const { result, list } = setup({
      mocks: [userLanguagesMock(), updateUserLanguageRefusedMock(german.id, "C2", code, reason)],
    });
    await expect.poll(() => list().languages).toEqual(sampleUserLanguages);
    act(() => result().open(german));
    act(() => result().select("C2"));

    await act(() => result().submit());

    expect(result()).toMatchObject({ isOpen: true, error: text });
  });
});
