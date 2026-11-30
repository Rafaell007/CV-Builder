import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderWithProviders, type RenderWithProvidersOptions } from "@/shared/testing";
import {
  sampleUserSkills,
  USER_ID,
  userSkillsMock,
  userSkillsNetworkErrorMock,
} from "../userSkills.mocks";
import { useUserSkills, type UseUserSkillsResult } from "./useUserSkills";

// renderWithProviders renders elements; this small component lets the hook run inside the same providers.
function setup(options: RenderWithProvidersOptions) {
  let current!: UseUserSkillsResult;
  function Probe(): ReactNode {
    current = useUserSkills(USER_ID);
    return null;
  }
  renderWithProviders(<Probe />, options);
  return { result: () => current };
}

describe("useUserSkills", () => {
  it("is loading, with no skills yet, until the backend answers", () => {
    const { result } = setup({ mocks: [userSkillsMock()] });

    expect(result()).toMatchObject({ loading: true, skills: undefined, failed: false });
  });

  it("returns the skills of the backend in its order", async () => {
    const { result } = setup({ mocks: [userSkillsMock()] });

    await expect.poll(() => result().skills).toEqual(sampleUserSkills);
    expect(result()).toMatchObject({ loading: false, failed: false });
  });

  it("reports a failed request, and retry sends it again", async () => {
    const { result } = setup({ mocks: [userSkillsNetworkErrorMock(), userSkillsMock()] });

    await expect.poll(() => result().failed).toBe(true);
    expect(result().skills).toBeUndefined();

    result().retry();

    await expect.poll(() => result().skills).toEqual(sampleUserSkills);
    expect(result().failed).toBe(false);
  });
});
