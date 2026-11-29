import type { ApolloClient } from "@apollo/client";
import { useApolloClient } from "@apollo/client/react";
import { act, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderWithProviders, type RenderWithProvidersOptions } from "@/shared/testing";
import { hasCvPreview, writeCvPreview } from "../cvPreviewCache.mocks";
import { useUserLanguages, type UseUserLanguagesResult } from "../useUserLanguages";
import {
  removeUserLanguagesMock,
  removeUserLanguagesRefusedMock,
  sampleUserLanguages,
  USER_ID,
  userLanguagesMock,
  userLanguagesNetworkErrorMock,
} from "../userLanguages.mocks";
import {
  useRemoveUserLanguages,
  type UseRemoveUserLanguagesResult,
} from "./useRemoveUserLanguages";

// The selection mode itself (choose, count, Escape, cancel) is tested in `useSelectionMode` (shared/hooks).

function setup(options: RenderWithProvidersOptions) {
  let current!: UseRemoveUserLanguagesResult;
  let list!: UseUserLanguagesResult;
  let client!: ApolloClient;
  function Probe(): ReactNode {
    client = useApolloClient();
    list = useUserLanguages(USER_ID);
    current = useRemoveUserLanguages(USER_ID);
    return null;
  }
  renderWithProviders(<Probe />, options);
  return { result: () => current, list: () => list, client: () => client };
}

const withoutEnglish = sampleUserLanguages.filter((language) => language.id !== "link-1");

/** Waits for the list, chooses English (link-1) and opens the confirmation. */
async function chooseEnglish(
  result: () => UseRemoveUserLanguagesResult,
  list: () => UseUserLanguagesResult,
) {
  await expect.poll(() => list().languages).toEqual(sampleUserLanguages);
  act(() => result().start());
  act(() => result().toggle("link-1"));
  act(() => result().askToRemove());
}

describe("useRemoveUserLanguages", () => {
  it("is not in selection mode at the start and sends nothing without a choice", async () => {
    // No mock for `removeUserLanguages`: a request would fail the test.
    const { result } = setup({ mocks: [userLanguagesMock()] });
    expect(result()).toMatchObject({ selecting: false, count: 0, confirming: false });

    await expect(act(() => result().confirm())).resolves.toBe(false);
  });

  it("removes the chosen languages, leaves the mode and shows the list without them", async () => {
    const { result, list } = setup({
      mocks: [
        userLanguagesMock(),
        removeUserLanguagesMock(["link-1"]),
        userLanguagesMock(withoutEnglish),
      ],
    });
    await chooseEnglish(result, list);

    await act(async () => {
      await expect(result().confirm()).resolves.toBe(true);
    });

    expect(result()).toMatchObject({ selecting: false, confirming: false, count: 0 });
    // No wait here: the mode ends only after the list is loaded.
    expect(list().languages).toEqual(withoutEnglish);
  });

  it("leaves the mode when the languages were removed but the list does not load", async () => {
    const { result, list } = setup({
      mocks: [
        userLanguagesMock(),
        removeUserLanguagesMock(["link-1"]),
        userLanguagesNetworkErrorMock(),
      ],
    });
    await chooseEnglish(result, list);

    await act(async () => {
      await expect(result().confirm()).resolves.toBe(true);
    });

    expect(result()).toMatchObject({ selecting: false, confirming: false });
    await expect.poll(() => list().failed).toBe(true);
  });

  it("drops the cached CV preview, which shows the languages", async () => {
    const { result, list, client } = setup({
      mocks: [
        userLanguagesMock(),
        removeUserLanguagesMock(["link-1"]),
        userLanguagesMock(withoutEnglish),
      ],
    });
    await chooseEnglish(result, list);
    writeCvPreview(client().cache);

    await act(async () => {
      await result().confirm();
    });

    expect(hasCvPreview(client().cache)).toBe(false);
  });

  it("on NOT_FOUND loads the list again, leaves the mode and shows a toast", async () => {
    const { result, list } = setup({
      mocks: [
        userLanguagesMock(),
        removeUserLanguagesRefusedMock(["link-1"], "NOT_FOUND"),
        userLanguagesMock(withoutEnglish),
      ],
    });
    await chooseEnglish(result, list);

    await act(async () => {
      await expect(result().confirm()).resolves.toBe(false);
    });

    expect(result()).toMatchObject({ selecting: false, confirming: false });
    expect(
      await screen.findByText(
        "Some of these languages are not in the list any more. The list was updated.",
      ),
    ).toBeInTheDocument();
    await expect.poll(() => list().languages).toEqual(withoutEnglish);
  });

  it("on FORBIDDEN for an unverified email keeps the choice and shows a toast", async () => {
    const { result, list } = setup({
      mocks: [
        userLanguagesMock(),
        removeUserLanguagesRefusedMock(["link-1"], "FORBIDDEN", "EMAIL_NOT_VERIFIED"),
      ],
    });
    await chooseEnglish(result, list);

    await act(async () => {
      await result().confirm();
    });

    expect(result()).toMatchObject({ selecting: true, confirming: false, selectedIds: ["link-1"] });
    expect(await screen.findByText("Verify your email to change languages.")).toBeInTheDocument();
  });
});
