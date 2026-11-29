import type { MockLink } from "@apollo/client/testing";
import type { ApolloClient } from "@apollo/client";
import { useApolloClient } from "@apollo/client/react";
import { act } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderWithProviders, type RenderWithProvidersOptions } from "@/shared/testing";
import { hasCvPreview, writeCvPreview } from "../cvPreviewCache.mocks";
import { useUserLanguages, type UseUserLanguagesResult } from "../useUserLanguages";
import {
  addUserLanguageMock,
  addUserLanguageNetworkErrorMock,
  addUserLanguageRefusedMock,
  sampleLanguageOptions,
  sampleUserLanguages,
  languageOption,
  languageOptionsMock,
  USER_ID,
  userLanguage,
  userLanguagesMock,
  userLanguagesNetworkErrorMock,
} from "../userLanguages.mocks";
import { useAddUserLanguage, type UseAddUserLanguageResult } from "./useAddUserLanguage";

// The page loads the list of the user too, so a test can see that it loads again after a change.
function setup(options: RenderWithProvidersOptions) {
  let current!: UseAddUserLanguageResult;
  let list!: UseUserLanguagesResult;
  let client!: ApolloClient;
  function Probe(): ReactNode {
    client = useApolloClient();
    list = useUserLanguages(USER_ID);
    current = useAddUserLanguage(
      USER_ID,
      (list.languages ?? []).map((language) => language.languageId),
    );
    return null;
  }
  renderWithProviders(<Probe />, options);
  return { result: () => current, list: () => list, client: () => client };
}

const french = languageOption();
const frenchLanguage = userLanguage({
  id: "link-new",
  languageId: french.id,
  name: french.name,
  proficiency: "C2",
});

/** Opens the modal and waits for the options, so the chosen language is one of them. */
async function openWithOptions(
  result: () => UseAddUserLanguageResult,
  list: () => UseUserLanguagesResult,
) {
  await expect.poll(() => list().languages).toEqual(sampleUserLanguages);
  act(() => result().open());
  await expect.poll(() => result().options).toBeDefined();
}

describe("useAddUserLanguage", () => {
  it("starts closed, without a choice, and ADD is not possible", () => {
    const { result } = setup({ mocks: [userLanguagesMock()] });

    expect(result()).toMatchObject({
      isOpen: false,
      languageId: "",
      proficiency: "",
      canSave: false,
    });
  });

  it("asks for the catalog only while the modal is open and hides the languages the user has", async () => {
    const { result, list } = setup({ mocks: [userLanguagesMock(), languageOptionsMock()] });
    await expect.poll(() => list().languages).toBeDefined();
    expect(result().options).toBeUndefined();

    act(() => result().open());

    // The sample user has German (language-2), so only French and Spanish are left.
    await expect
      .poll(() => result().options?.map((option) => option.name))
      .toEqual(["French", "Spanish"]);
  });

  it("allows ADD only when both a language and a proficiency are chosen", async () => {
    const { result, list } = setup({ mocks: [userLanguagesMock(), languageOptionsMock()] });
    await openWithOptions(result, list);

    act(() => result().select(french.id));
    expect(result().canSave).toBe(false);

    act(() => result().selectProficiency("C2"));
    expect(result().canSave).toBe(true);
  });

  it("shows the required error of a field only after the user left it empty, and not at the next open", async () => {
    const { result, list } = setup({
      mocks: [userLanguagesMock(), languageOptionsMock(), languageOptionsMock()],
    });
    await openWithOptions(result, list);
    expect(result()).toMatchObject({ languageError: undefined, proficiencyError: undefined });

    act(() => result().touchLanguage());
    expect(result()).toMatchObject({
      languageError: "Language is required",
      proficiencyError: undefined,
    });

    act(() => result().touchProficiency());
    expect(result().proficiencyError).toBe("Language proficiency is required");

    act(() => result().select(french.id));
    act(() => result().selectProficiency("C2"));
    expect(result()).toMatchObject({ languageError: undefined, proficiencyError: undefined });

    act(() => result().setOpen(false));
    act(() => result().open());
    expect(result()).toMatchObject({ languageError: undefined, proficiencyError: undefined });
  });

  it("starts empty each time the modal opens", async () => {
    const { result, list } = setup({
      mocks: [userLanguagesMock(), languageOptionsMock(), languageOptionsMock()],
    });
    await openWithOptions(result, list);
    act(() => result().select(french.id));
    act(() => result().selectProficiency("C2"));
    act(() => result().setOpen(false));

    act(() => result().open());

    expect(result()).toMatchObject({ languageId: "", proficiency: "", canSave: false });
  });

  it("adds the language, closes the modal and loads the list again", async () => {
    const { result, list } = setup({
      mocks: [
        userLanguagesMock(),
        languageOptionsMock(),
        addUserLanguageMock(french, "C2"),
        userLanguagesMock([frenchLanguage, ...sampleUserLanguages]),
      ],
    });
    await openWithOptions(result, list);
    act(() => result().select(french.id));
    act(() => result().selectProficiency("C2"));

    await act(() => result().submit());

    expect(result().isOpen).toBe(false);
    // No wait here: the modal closes only after the list is loaded, so a new Add does not offer French again.
    expect(list().languages?.map((language) => language.name)).toContain("French");
  });

  it("drops the cached CV preview, which shows the languages", async () => {
    const { result, list, client } = setup({
      mocks: [
        userLanguagesMock(),
        languageOptionsMock(),
        addUserLanguageMock(french, "C2"),
        userLanguagesMock([frenchLanguage, ...sampleUserLanguages]),
      ],
    });
    await openWithOptions(result, list);
    writeCvPreview(client().cache);
    act(() => result().select(french.id));
    act(() => result().selectProficiency("C2"));

    await act(() => result().submit());

    expect(hasCvPreview(client().cache)).toBe(false);
  });

  it("closes the modal when the language was added but the list does not load", async () => {
    const { result, list } = setup({
      mocks: [
        userLanguagesMock(),
        languageOptionsMock(),
        addUserLanguageMock(french, "C2"),
        userLanguagesNetworkErrorMock(),
      ],
    });
    await openWithOptions(result, list);
    act(() => result().select(french.id));
    act(() => result().selectProficiency("C2"));

    await act(() => result().submit());

    expect(result()).toMatchObject({ isOpen: false, generalError: undefined });
    await expect.poll(() => list().failed).toBe(true);
  });

  it("sends one request when submit is called twice in the same tick", async () => {
    let requests = 0;
    const add = addUserLanguageMock(french, "C2");
    const counted: MockLink.MockedResponse = {
      request: add.request,
      result: () => {
        requests += 1;
        return { data: (add.result as { data: Record<string, unknown> }).data };
      },
    };
    const { result, list } = setup({
      mocks: [userLanguagesMock(), languageOptionsMock(), counted, userLanguagesMock()],
    });
    await openWithOptions(result, list);
    act(() => result().select(french.id));
    act(() => result().selectProficiency("C2"));

    await act(async () => {
      await Promise.all([result().submit(), result().submit()]);
    });

    expect(requests).toBe(1);
    expect(result().isOpen).toBe(false);
  });

  it("shows CONFLICT on the Language field, keeps the values and loads the list again", async () => {
    const { result, list } = setup({
      mocks: [
        userLanguagesMock(),
        languageOptionsMock(),
        addUserLanguageRefusedMock(french.id, "C2", "CONFLICT"),
        userLanguagesMock([frenchLanguage, ...sampleUserLanguages]),
      ],
    });
    await openWithOptions(result, list);
    act(() => result().select(french.id));
    act(() => result().selectProficiency("C2"));

    await act(() => result().submit());

    expect(result()).toMatchObject({
      isOpen: true,
      languageId: french.id,
      proficiency: "C2",
      languageError: "This language is already in the list",
      generalError: undefined,
    });
    // The reloaded list has French, so it leaves the options and cannot be sent again.
    await expect.poll(() => result().options?.map((option) => option.name)).toEqual(["Spanish"]);
    expect(result()).toMatchObject({
      canSave: false,
      languageError: "This language is already in the list",
    });
    // A second request has no mock and would replace the error.
    await act(() => result().submit());
    expect(result()).toMatchObject({
      languageError: "This language is already in the list",
      generalError: undefined,
    });
  });

  it("shows BAD_USER_INPUT on the Language field and stops ADD when the language left the catalog", async () => {
    const { result, list } = setup({
      mocks: [
        userLanguagesMock(),
        languageOptionsMock(),
        addUserLanguageRefusedMock(french.id, "C2", "BAD_USER_INPUT"),
        languageOptionsMock(sampleLanguageOptions.filter((option) => option.id !== french.id)),
      ],
    });
    await openWithOptions(result, list);
    act(() => result().select(french.id));
    act(() => result().selectProficiency("C2"));

    await act(() => result().submit());

    expect(result().languageError).toBe("This language is not in the catalog any more");
    await expect.poll(() => result().options?.map((option) => option.name)).toEqual(["Spanish"]);
    expect(result().canSave).toBe(false);

    act(() => result().select("language-8"));
    expect(result()).toMatchObject({ canSave: true, languageError: undefined });
  });

  it.each([
    ["FORBIDDEN", "EMAIL_NOT_VERIFIED", "Verify your email to change languages."],
    ["FORBIDDEN", undefined, "You are not allowed to change the languages of this user."],
    [
      "CONFLICT",
      "CONCURRENT_CHANGE",
      "Someone changed these languages at the same time. Try again.",
    ],
    ["NOT_FOUND", undefined, "This user does not exist any more."],
  ])("shows %s (%s) for the whole modal", async (code, reason, text) => {
    const { result, list } = setup({
      mocks: [
        userLanguagesMock(),
        languageOptionsMock(),
        addUserLanguageRefusedMock(french.id, "C2", code, reason),
      ],
    });
    await openWithOptions(result, list);
    act(() => result().select(french.id));
    act(() => result().selectProficiency("C2"));

    await act(() => result().submit());

    expect(result()).toMatchObject({ isOpen: true, languageError: undefined, generalError: text });
  });

  it("shows the general text when the request fails before the backend answers", async () => {
    const { result, list } = setup({
      mocks: [
        userLanguagesMock(),
        languageOptionsMock(),
        addUserLanguageNetworkErrorMock(french.id, "C2"),
      ],
    });
    await openWithOptions(result, list);
    act(() => result().select(french.id));
    act(() => result().selectProficiency("C2"));

    await act(() => result().submit());

    expect(result().generalError).toBe("Something went wrong. Please try again later");
  });
});
