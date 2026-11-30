import { describe, expect, it } from "vitest";
import { MeDocument } from "@/shared/graphql";
import { renderWithProviders, screen } from "@/shared/testing";
import { USER_ID, userSkillsMock } from "../../userSkills.mocks";
import { OwnSkills } from "./OwnSkills";

const meMock = (signedIn = true) => ({
  request: { query: MeDocument },
  result: {
    data: {
      me: signedIn
        ? {
            __typename: "SessionUser" as const,
            id: USER_ID,
            email: "ann@example.com",
            firstName: "Ann",
            lastName: "Lee",
            role: "USER" as const,
            isVerified: true,
          }
        : null,
    },
  },
});

const meFailedMock = () => ({
  request: { query: MeDocument },
  error: new Error("Failed to fetch"),
});

const skillsLoaded = () => screen.findByRole("region", { name: "Programming languages" });

describe("OwnSkills", () => {
  it("shows the skills of the signed-in user with the buttons", async () => {
    renderWithProviders(<OwnSkills />, { mocks: [meMock(), userSkillsMock()] });

    await skillsLoaded();
    expect(screen.getByRole("button", { name: "ADD SKILL" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "REMOVE SKILLS" })).toBeEnabled();
  });

  it("shows the loading state while the user loads", () => {
    renderWithProviders(<OwnSkills />, { mocks: [meMock(), userSkillsMock()] });

    expect(screen.getByRole("status", { name: "Loading skills" })).toBeInTheDocument();
  });

  it("shows an error when the user cannot be loaded, and Retry loads the skills", async () => {
    const { user } = renderWithProviders(<OwnSkills />, {
      mocks: [meFailedMock(), meMock(), userSkillsMock()],
    });

    expect(await screen.findByRole("alert")).toHaveTextContent("Failed to load skills");
    await user.click(screen.getByRole("button", { name: "Retry" }));

    await skillsLoaded();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows an error and no buttons when nobody is signed in", async () => {
    renderWithProviders(<OwnSkills />, { mocks: [meMock(false)] });

    expect(await screen.findByRole("alert")).toHaveTextContent("Failed to load skills");
    expect(screen.queryByRole("button", { name: "ADD SKILL" })).not.toBeInTheDocument();
  });
});
