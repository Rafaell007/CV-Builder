import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderWithProviders, type RenderWithProvidersOptions } from "@/shared/testing";
import {
  sampleLanguageOptions,
  languageOptionsMock,
  languageOptionsNetworkErrorMock,
} from "../userLanguages.mocks";
import { useLanguageOptions, type UseLanguageOptionsResult } from "./useLanguageOptions";

function setup(enabled: boolean, options: RenderWithProvidersOptions) {
  let current!: UseLanguageOptionsResult;
  function Probe(): ReactNode {
    current = useLanguageOptions(enabled);
    return null;
  }
  renderWithProviders(<Probe />, options);
  return { result: () => current };
}

describe("useLanguageOptions", () => {
  it("sends nothing while the modal is closed", () => {
    // No mock: a request would fail the test with an unexpected-request error.
    const { result } = setup(false, { mocks: [] });

    expect(result()).toMatchObject({ options: undefined, loading: false, failed: false });
  });

  it("returns the catalog of the backend while the modal is open", async () => {
    const { result } = setup(true, { mocks: [languageOptionsMock()] });

    await expect.poll(() => result().options).toEqual(sampleLanguageOptions);
  });

  it("reports a failed request, and retry sends it again", async () => {
    const { result } = setup(true, {
      mocks: [languageOptionsNetworkErrorMock(), languageOptionsMock()],
    });

    await expect.poll(() => result().failed).toBe(true);

    result().retry();

    await expect.poll(() => result().options).toEqual(sampleLanguageOptions);
    expect(result().failed).toBe(false);
  });
});
