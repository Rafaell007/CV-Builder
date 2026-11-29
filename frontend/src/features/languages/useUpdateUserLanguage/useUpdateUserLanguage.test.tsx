import type { ApolloClient } from "@apollo/client";
import { useApolloClient } from "@apollo/client/react";
import { act } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderWithProviders, type RenderWithProvidersOptions } from "@/shared/testing";
import { hasCvPreview, writeCvPreview } from "../cvPreviewCache.mocks";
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
  let client!: ApolloClient;
  function Probe(): ReactNode {
    client = useApolloClient();
    list = useUserLanguages(USER_ID);
    current = useUpdateUserLanguage();
    return null;
  }
  renderWithProviders(<Probe />, options);
  return { result: () => current, list: () => list, client: () => client };
}

// German, C1.
const german = sampleUserLanguages[1]!;

describe("useUpdateUserLanguage", () => {
  it("opens with the saved proficiency, and UPDATE is possible only after a change", () => {
    const { result } = setup({ mocks: [userLanguagesMock()] });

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

  it("drops the cached CV preview, which shows the languages", async () => {
    const { result, list, client } = setup({
      mocks: [userLanguagesMock(), updateUserLanguageMock(german, "C2")],
    });
    await expect.poll(() => list().languages).toEqual(sampleUserLanguages);
    writeCvPreview(client().cache);
    act(() => result().open(german));
    act(() => result().select("C2"));

    await act(() => result().submit());

    expect(hasCvPreview(client().cache)).toBe(false);
  });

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
    const { result } = setup({
      mocks: [userLanguagesMock(), updateUserLanguageRefusedMock(german.id, "C2", code, reason)],
    });
    act(() => result().open(german));
    act(() => result().select("C2"));

    await act(() => result().submit());

    expect(result()).toMatchObject({ isOpen: true, error: text });
  });
});
