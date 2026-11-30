import type { ApolloClient } from "@apollo/client";
import { useApolloClient } from "@apollo/client/react";
import { act, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { CvSkillsDocument } from "@/shared/graphql";
import { renderWithProviders, type RenderWithProvidersOptions } from "@/shared/testing";
import { useUserSkills, type UseUserSkillsResult } from "../useUserSkills";
import {
  removeUserSkillsMock,
  removeUserSkillsRefusedMock,
  sampleUserSkills,
  USER_ID,
  userSkillsMock,
  userSkillsNetworkErrorMock,
} from "../userSkills.mocks";
import { useRemoveUserSkills, type UseRemoveUserSkillsResult } from "./useRemoveUserSkills";

// The selection mode itself (choose, count, Escape, cancel) is tested in `useSelectionMode` (shared/hooks).

function setup(options: RenderWithProvidersOptions) {
  let current!: UseRemoveUserSkillsResult;
  let list!: UseUserSkillsResult;
  let client!: ApolloClient;
  function Probe(): ReactNode {
    client = useApolloClient();
    list = useUserSkills(USER_ID);
    current = useRemoveUserSkills(USER_ID);
    return null;
  }
  renderWithProviders(<Probe />, options);
  return { result: () => current, list: () => list, client: () => client };
}

const withoutJavaScript = sampleUserSkills.filter((skill) => skill.id !== "link-1");

/** Waits for the list, chooses JavaScript (link-1) and opens the confirmation. */
async function chooseJavaScript(
  result: () => UseRemoveUserSkillsResult,
  list: () => UseUserSkillsResult,
) {
  await expect.poll(() => list().skills).toEqual(sampleUserSkills);
  act(() => result().start());
  act(() => result().toggle("link-1"));
  act(() => result().askToRemove());
}

describe("useRemoveUserSkills", () => {
  it("is not in selection mode at the start and sends nothing without a choice", async () => {
    // No mock for `removeUserSkills`: a request would fail the test.
    const { result } = setup({ mocks: [userSkillsMock()] });
    expect(result()).toMatchObject({ selecting: false, count: 0, confirming: false });

    await expect(act(() => result().confirm())).resolves.toBe(false);
  });

  it("removes the chosen skills, leaves the mode and shows the list without them", async () => {
    const { result, list } = setup({
      mocks: [
        userSkillsMock(),
        removeUserSkillsMock(["link-1"]),
        userSkillsMock(withoutJavaScript),
      ],
    });
    await chooseJavaScript(result, list);

    await act(async () => {
      await expect(result().confirm()).resolves.toBe(true);
    });

    expect(result()).toMatchObject({ selecting: false, confirming: false, count: 0 });
    // No wait here: the mode ends only after the list is loaded.
    expect(list().skills).toEqual(withoutJavaScript);
  });

  it("leaves the mode when the skills were removed but the list does not load", async () => {
    const { result, list } = setup({
      mocks: [userSkillsMock(), removeUserSkillsMock(["link-1"]), userSkillsNetworkErrorMock()],
    });
    await chooseJavaScript(result, list);

    await act(async () => {
      await expect(result().confirm()).resolves.toBe(true);
    });

    expect(result()).toMatchObject({ selecting: false, confirming: false });
    await expect.poll(() => list().failed).toBe(true);
  });

  it("drops the cached CV skills, because the backend removed the skills from the CVs too (D13)", async () => {
    const { result, list, client } = setup({
      mocks: [
        userSkillsMock(),
        removeUserSkillsMock(["link-1"]),
        userSkillsMock(withoutJavaScript),
      ],
    });
    await chooseJavaScript(result, list);
    client().writeQuery({
      query: CvSkillsDocument,
      variables: { cvId: "cv-1" },
      data: { cvSkills: [] },
    });

    await act(async () => {
      await result().confirm();
    });

    expect(client().readQuery({ query: CvSkillsDocument, variables: { cvId: "cv-1" } })).toBeNull();
  });

  it("on NOT_FOUND loads the list again, leaves the mode and shows a toast", async () => {
    const { result, list } = setup({
      mocks: [
        userSkillsMock(),
        removeUserSkillsRefusedMock(["link-1"], "NOT_FOUND"),
        userSkillsMock(withoutJavaScript),
      ],
    });
    await chooseJavaScript(result, list);

    await act(async () => {
      await expect(result().confirm()).resolves.toBe(false);
    });

    expect(result()).toMatchObject({ selecting: false, confirming: false });
    expect(
      await screen.findByText(
        "Some of these skills are not in the list any more. The list was updated.",
      ),
    ).toBeInTheDocument();
    await expect.poll(() => list().skills).toEqual(withoutJavaScript);
  });

  it("on FORBIDDEN for an unverified email keeps the choice and shows a toast", async () => {
    const { result, list } = setup({
      mocks: [
        userSkillsMock(),
        removeUserSkillsRefusedMock(["link-1"], "FORBIDDEN", "EMAIL_NOT_VERIFIED"),
      ],
    });
    await chooseJavaScript(result, list);

    await act(async () => {
      await result().confirm();
    });

    expect(result()).toMatchObject({ selecting: true, confirming: false, selectedIds: ["link-1"] });
    expect(await screen.findByText("Verify your email to change skills.")).toBeInTheDocument();
  });

  it("on any other failure keeps the choice and shows the general text", async () => {
    const { result, list } = setup({
      mocks: [userSkillsMock(), removeUserSkillsRefusedMock(["link-1"], "INTERNAL_SERVER_ERROR")],
    });
    await chooseJavaScript(result, list);

    await act(async () => {
      await expect(result().confirm()).resolves.toBe(false);
    });

    expect(result()).toMatchObject({ selecting: true, confirming: false, selectedIds: ["link-1"] });
    expect(await screen.findByText("Could not remove the skills")).toBeInTheDocument();
    expect(screen.getByText("Something went wrong. Please try again.")).toBeInTheDocument();
  });

  it("sends one request when it is confirmed twice in the same tick", async () => {
    // One mock for `removeUserSkills`: a second request would fail and show the error toast.
    const { result, list } = setup({
      mocks: [
        userSkillsMock(),
        removeUserSkillsMock(["link-1"]),
        userSkillsMock(withoutJavaScript),
      ],
    });
    await chooseJavaScript(result, list);

    await act(async () => {
      // Both calls come from the same render, before `pending` could change.
      const { confirm } = result();
      await expect(Promise.all([confirm(), confirm()])).resolves.toEqual([true, false]);
    });

    expect(screen.queryByText("Could not remove the skills")).not.toBeInTheDocument();
    expect(list().skills).toEqual(withoutJavaScript);
  });
});
