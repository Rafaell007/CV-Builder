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
  sampleSkillOptions,
  sampleUserSkills,
  skillOption,
  skillOptionsMock,
  USER_ID,
  userSkill,
  userSkillsMock,
  userSkillsNetworkErrorMock,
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

  it("shows the required error of a field only after the user left it empty, and not at the next open", async () => {
    const { result, list } = setup({
      mocks: [userSkillsMock(), skillOptionsMock(), skillOptionsMock()],
    });
    await openWithOptions(result, list);
    expect(result()).toMatchObject({ skillError: undefined, masteryError: undefined });

    act(() => result().touchSkill());
    expect(result()).toMatchObject({ skillError: "Skill is required", masteryError: undefined });

    act(() => result().touchMastery());
    expect(result().masteryError).toBe("Skill mastery is required");

    act(() => result().select(docker.id));
    act(() => result().selectMastery("EXPERT"));
    expect(result()).toMatchObject({ skillError: undefined, masteryError: undefined });

    act(() => result().setOpen(false));
    act(() => result().open());
    expect(result()).toMatchObject({ skillError: undefined, masteryError: undefined });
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
    // No wait here: the modal closes only after the list is loaded, so a new Add does not offer Docker again.
    expect(list().skills?.map((skill) => skill.name)).toContain("Docker");
  });

  it("closes the modal when the skill was added but the list does not load", async () => {
    const { result, list } = setup({
      mocks: [
        userSkillsMock(),
        skillOptionsMock(),
        addUserSkillMock(docker, "EXPERT"),
        userSkillsNetworkErrorMock(),
      ],
    });
    await openWithOptions(result, list);
    act(() => result().select(docker.id));
    act(() => result().selectMastery("EXPERT"));

    await act(() => result().submit());

    expect(result()).toMatchObject({ isOpen: false, generalError: undefined });
    await expect.poll(() => list().failed).toBe(true);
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
      skillError: "This skill is already in the list",
      generalError: undefined,
    });
    // The reloaded list has Docker, so it leaves the options and cannot be sent again.
    await expect.poll(() => result().options?.map((option) => option.name)).toEqual(["Vue"]);
    expect(result()).toMatchObject({
      canSave: false,
      skillId: docker.id,
      unavailable: docker,
      skillError: "This skill is already in the list",
    });
    // A second request has no mock and would replace the error.
    await act(() => result().submit());
    expect(result()).toMatchObject({
      skillError: "This skill is already in the list",
      generalError: undefined,
    });
  });

  it("shows BAD_USER_INPUT on the Skill field and stops ADD when the skill left the catalog", async () => {
    const { result, list } = setup({
      mocks: [
        userSkillsMock(),
        skillOptionsMock(),
        addUserSkillRefusedMock(docker.id, "EXPERT", "BAD_USER_INPUT"),
        skillOptionsMock(sampleSkillOptions.filter((option) => option.id !== docker.id)),
      ],
    });
    await openWithOptions(result, list);
    act(() => result().select(docker.id));
    act(() => result().selectMastery("EXPERT"));

    await act(() => result().submit());

    expect(result().skillError).toBe("This skill is not in the catalog any more");
    await expect.poll(() => result().options?.map((option) => option.name)).toEqual(["Vue"]);
    expect(result()).toMatchObject({ canSave: false, unavailable: docker });

    act(() => result().select("skill-8"));
    expect(result()).toMatchObject({
      canSave: true,
      skillError: undefined,
      unavailable: undefined,
    });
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

    expect(result()).toMatchObject({ isOpen: true, skillError: undefined, generalError: text });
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
