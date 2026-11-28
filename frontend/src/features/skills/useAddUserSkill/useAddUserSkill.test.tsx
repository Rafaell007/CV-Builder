import type { MockLink } from "@apollo/client/testing";
import { act } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderWithProviders, type RenderWithProvidersOptions } from "@/shared/testing";
import { useUserSkills, type UseUserSkillsResult } from "../useUserSkills";
import {
  addUserSkillMock,
  addUserSkillNetworkErrorMock,
  addUserSkillRefusedMock,
  sampleUserSkills,
  skillOption,
  skillOptionsMock,
  USER_ID,
  userSkill,
  userSkillsMock,
} from "../userSkills.mocks";
import { useAddUserSkill, type UseAddUserSkillResult } from "./useAddUserSkill";

// The page loads the list of the user too, so a test can see that it loads again after a change.
function setup(options: RenderWithProvidersOptions) {
  let current!: UseAddUserSkillResult;
  let list!: UseUserSkillsResult;
  function Probe(): ReactNode {
    list = useUserSkills(USER_ID);
    current = useAddUserSkill(
      USER_ID,
      (list.skills ?? []).map((skill) => skill.skillId),
    );
    return null;
  }
  renderWithProviders(<Probe />, options);
  return { result: () => current, list: () => list };
}

const docker = skillOption();
const dockerSkill = userSkill({
  id: "link-new",
  skillId: docker.id,
  name: docker.name,
  mastery: "EXPERT",
  category: docker.category,
});

/** Opens the modal and waits for the options, so the chosen skill is one of them. */
async function openWithOptions(
  result: () => UseAddUserSkillResult,
  list: () => UseUserSkillsResult,
) {
  await expect.poll(() => list().skills).toEqual(sampleUserSkills);
  act(() => result().open());
  await expect.poll(() => result().options).toBeDefined();
}

describe("useAddUserSkill", () => {
  it("starts closed, without a choice, and ADD is not possible", () => {
    const { result } = setup({ mocks: [userSkillsMock()] });

    expect(result()).toMatchObject({ isOpen: false, skillId: "", mastery: "", canSave: false });
  });

  it("asks for the catalog only while the modal is open and hides the skills the user has", async () => {
    const { result, list } = setup({ mocks: [userSkillsMock(), skillOptionsMock()] });
    await expect.poll(() => list().skills).toBeDefined();
    expect(result().options).toBeUndefined();

    act(() => result().open());

    // The sample user has TypeScript (skill-2), so only Docker and Vue are left.
    await expect
      .poll(() => result().options?.map((option) => option.name))
      .toEqual(["Docker", "Vue"]);
  });

  it("allows ADD only when both a skill and a mastery are chosen", async () => {
    const { result, list } = setup({ mocks: [userSkillsMock(), skillOptionsMock()] });
    await openWithOptions(result, list);

    act(() => result().select(docker.id));
    expect(result().canSave).toBe(false);

    act(() => result().selectMastery("EXPERT"));
    expect(result().canSave).toBe(true);
  });

  it("starts empty each time the modal opens", async () => {
    const { result, list } = setup({
      mocks: [userSkillsMock(), skillOptionsMock(), skillOptionsMock()],
    });
    await openWithOptions(result, list);
    act(() => result().select(docker.id));
    act(() => result().selectMastery("EXPERT"));
    act(() => result().setOpen(false));

    act(() => result().open());

    expect(result()).toMatchObject({ skillId: "", mastery: "", canSave: false });
  });

  it("adds the skill, closes the modal and loads the list again", async () => {
    const { result, list } = setup({
      mocks: [
        userSkillsMock(),
        skillOptionsMock(),
        addUserSkillMock(docker, "EXPERT"),
        userSkillsMock([dockerSkill, ...sampleUserSkills]),
      ],
    });
    await openWithOptions(result, list);
    act(() => result().select(docker.id));
    act(() => result().selectMastery("EXPERT"));

    await act(() => result().submit());

    expect(result().isOpen).toBe(false);
    await expect.poll(() => list().skills?.map((skill) => skill.name)).toContain("Docker");
  });

  it("sends one request when submit is called twice in the same tick", async () => {
    let requests = 0;
    const add = addUserSkillMock(docker, "EXPERT");
    const counted: MockLink.MockedResponse = {
      request: add.request,
      result: () => {
        requests += 1;
        return { data: (add.result as { data: Record<string, unknown> }).data };
      },
    };
    const { result, list } = setup({
      mocks: [userSkillsMock(), skillOptionsMock(), counted, userSkillsMock()],
    });
    await openWithOptions(result, list);
    act(() => result().select(docker.id));
    act(() => result().selectMastery("EXPERT"));

    await act(async () => {
      await Promise.all([result().submit(), result().submit()]);
    });

    expect(requests).toBe(1);
    expect(result().isOpen).toBe(false);
  });

  it("shows CONFLICT on the Skill field, keeps the values and loads the list again", async () => {
    const { result, list } = setup({
      mocks: [
        userSkillsMock(),
        skillOptionsMock(),
        addUserSkillRefusedMock(docker.id, "EXPERT", "CONFLICT"),
        userSkillsMock([dockerSkill, ...sampleUserSkills]),
      ],
    });
    await openWithOptions(result, list);
    act(() => result().select(docker.id));
    act(() => result().selectMastery("EXPERT"));

    await act(() => result().submit());

    expect(result()).toMatchObject({
      isOpen: true,
      skillId: docker.id,
      mastery: "EXPERT",
      fieldError: "This skill is already in the list",
      generalError: undefined,
    });
    // The reloaded list has Docker, so it leaves the options.
    await expect.poll(() => result().options?.map((option) => option.name)).toEqual(["Vue"]);
  });

  it.each([
    ["FORBIDDEN", "EMAIL_NOT_VERIFIED", "Verify your email to change skills."],
    ["FORBIDDEN", undefined, "You are not allowed to change the skills of this user."],
    ["CONFLICT", "CONCURRENT_CHANGE", "Someone changed these skills at the same time. Try again."],
    ["NOT_FOUND", undefined, "This user does not exist any more."],
  ])("shows %s (%s) for the whole modal", async (code, reason, text) => {
    const { result, list } = setup({
      mocks: [
        userSkillsMock(),
        skillOptionsMock(),
        addUserSkillRefusedMock(docker.id, "EXPERT", code, reason),
      ],
    });
    await openWithOptions(result, list);
    act(() => result().select(docker.id));
    act(() => result().selectMastery("EXPERT"));

    await act(() => result().submit());

    expect(result()).toMatchObject({ isOpen: true, fieldError: undefined, generalError: text });
  });

  it("shows the general text when the request fails before the backend answers", async () => {
    const { result, list } = setup({
      mocks: [
        userSkillsMock(),
        skillOptionsMock(),
        addUserSkillNetworkErrorMock(docker.id, "EXPERT"),
      ],
    });
    await openWithOptions(result, list);
    act(() => result().select(docker.id));
    act(() => result().selectMastery("EXPERT"));

    await act(() => result().submit());

    expect(result().generalError).toBe("Something went wrong. Please try again later");
  });
});
