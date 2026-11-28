import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderWithProviders, type RenderWithProvidersOptions } from "@/shared/testing";
import {
  sampleSkillOptions,
  skillOptionsMock,
  skillOptionsNetworkErrorMock,
} from "../userSkills.mocks";
import { useSkillOptions, type UseSkillOptionsResult } from "./useSkillOptions";

function setup(enabled: boolean, options: RenderWithProvidersOptions) {
  let current!: UseSkillOptionsResult;
  function Probe(): ReactNode {
    current = useSkillOptions(enabled);
    return null;
  }
  renderWithProviders(<Probe />, options);
  return { result: () => current };
}

describe("useSkillOptions", () => {
  it("sends nothing while the modal is closed", () => {
    // No mock: a request would fail the test with an unexpected-request error.
    const { result } = setup(false, { mocks: [] });

    expect(result()).toMatchObject({ options: undefined, loading: false, failed: false });
  });

  it("returns the catalog of the backend while the modal is open", async () => {
    const { result } = setup(true, { mocks: [skillOptionsMock()] });

    await expect.poll(() => result().options).toEqual(sampleSkillOptions);
  });

  it("reports a failed request, and retry sends it again", async () => {
    const { result } = setup(true, { mocks: [skillOptionsNetworkErrorMock(), skillOptionsMock()] });

    await expect.poll(() => result().failed).toBe(true);

    result().retry();

    await expect.poll(() => result().options).toEqual(sampleSkillOptions);
    expect(result().failed).toBe(false);
  });
});
