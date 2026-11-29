import { act, screen } from "@testing-library/react";
import { Suspense } from "react";
import { describe, expect, it } from "vitest";
import { UserSkillsDocument } from "@/shared/graphql";
import { renderWithProviders } from "@/shared/testing";
import { meMock } from "../../user-details.mocks";
import { UserSkillsTab } from "./UserSkillsTab";

const USER_ID = "10";

const skillsMock = {
  request: { query: UserSkillsDocument, variables: { userId: USER_ID } },
  result: {
    data: {
      userSkills: [
        {
          __typename: "UserSkill" as const,
          id: "link-1",
          userId: USER_ID,
          skillId: "skill-1",
          name: "TypeScript",
          mastery: "ADVANCED" as const,
          category: {
            __typename: "SkillCategory" as const,
            id: "category-1",
            name: "Programming languages",
          },
        },
      ],
    },
  },
};

// `me` is read with useSuspenseQuery; React 19 shows a suspended tree only inside an awaited act().
const setup = async (me: ReturnType<typeof meMock>) => {
  await act(async () => {
    renderWithProviders(
      <Suspense fallback={<p>Suspended</p>}>
        <UserSkillsTab userId={USER_ID} />
      </Suspense>,
      { mocks: [me, skillsMock] },
    );
  });
  await screen.findByRole("region", { name: "Programming languages" });
};

describe("UserSkillsTab", () => {
  it("lets the owner change the skills", async () => {
    await setup(meMock("USER", true, "10"));

    expect(screen.getByRole("button", { name: "ADD SKILL" })).toBeEnabled();
  });

  it("lets an Admin change the skills of another user", async () => {
    await setup(meMock("ADMIN"));

    expect(screen.getByRole("button", { name: "ADD SKILL" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "REMOVE SKILLS" })).toBeEnabled();
  });

  it("shows a read-only list to anyone else", async () => {
    await setup(meMock("USER"));

    expect(screen.getByText("TypeScript")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
