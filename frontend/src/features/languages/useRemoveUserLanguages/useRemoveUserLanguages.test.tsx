import { act, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderWithProviders, type RenderWithProvidersOptions } from "@/shared/testing";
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
  function Probe(): ReactNode {
    list = useUserLanguages(USER_ID);
    current = useRemoveUserLanguages(USER_ID);
    return null;
  }
  renderWithProviders(<Probe />, options);
  return { result: () => current, list: () => list };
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
        "Some of these languages are not in the list any more, or the user does not exist any more.",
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

  it("on any other failure keeps the choice and shows the general text", async () => {
    const { result, list } = setup({
      mocks: [
        userLanguagesMock(),
        removeUserLanguagesRefusedMock(["link-1"], "INTERNAL_SERVER_ERROR"),
      ],
    });
    await chooseEnglish(result, list);

    await act(async () => {
      await expect(result().confirm()).resolves.toBe(false);
    });

    expect(result()).toMatchObject({ selecting: true, confirming: false, selectedIds: ["link-1"] });
    expect(await screen.findByText("Could not remove the languages")).toBeInTheDocument();
    expect(screen.getByText("Something went wrong. Please try again.")).toBeInTheDocument();
  });

  it("sends one request when it is confirmed twice in the same tick", async () => {
    // One mock for `removeUserLanguages`: a second request would fail and show the error toast.
    const { result, list } = setup({
      mocks: [
        userLanguagesMock(),
        removeUserLanguagesMock(["link-1"]),
        userLanguagesMock(withoutEnglish),
      ],
    });
    await chooseEnglish(result, list);

    await act(async () => {
      // Both calls come from the same render, before `pending` could change.
      const { confirm } = result();
      await expect(Promise.all([confirm(), confirm()])).resolves.toEqual([true, false]);
    });

    expect(screen.queryByText("Could not remove the languages")).not.toBeInTheDocument();
    expect(list().languages).toEqual(withoutEnglish);
  });
});
