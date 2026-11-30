import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderWithProviders, type RenderWithProvidersOptions } from "@/shared/testing";
import {
  sampleUserLanguages,
  USER_ID,
  userLanguagesMock,
  userLanguagesNetworkErrorMock,
} from "../userLanguages.mocks";
import { useUserLanguages, type UseUserLanguagesResult } from "./useUserLanguages";

// renderWithProviders renders elements; this small component lets the hook run inside the same providers.
function setup(options: RenderWithProvidersOptions) {
  let current!: UseUserLanguagesResult;
  function Probe(): ReactNode {
    current = useUserLanguages(USER_ID);
    return null;
  }
  renderWithProviders(<Probe />, options);
  return { result: () => current };
}

describe("useUserLanguages", () => {
  it("is loading, with no languages yet, until the backend answers", () => {
    const { result } = setup({ mocks: [userLanguagesMock()] });

    expect(result()).toMatchObject({ loading: true, languages: undefined, failed: false });
  });

  it("returns the languages of the backend in its order", async () => {
    const { result } = setup({ mocks: [userLanguagesMock()] });

    await expect.poll(() => result().languages).toEqual(sampleUserLanguages);
    expect(result()).toMatchObject({ loading: false, failed: false });
  });

  it("reports a failed request, and retry sends it again", async () => {
    const { result } = setup({ mocks: [userLanguagesNetworkErrorMock(), userLanguagesMock()] });

    await expect.poll(() => result().failed).toBe(true);
    expect(result().languages).toBeUndefined();

    result().retry();

    await expect.poll(() => result().languages).toEqual(sampleUserLanguages);
    expect(result().failed).toBe(false);
  });
});
