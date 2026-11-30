import { act, screen } from "@testing-library/react";
import { Suspense } from "react";
import { describe, expect, it } from "vitest";
import { UserLanguagesDocument } from "@/shared/graphql";
import { renderWithProviders } from "@/shared/testing";
import { meMock } from "../../user-details.mocks";
import { UserLanguagesTab } from "./UserLanguagesTab";

const USER_ID = "10";

const languagesMock = {
  request: { query: UserLanguagesDocument, variables: { userId: USER_ID } },
  result: {
    data: {
      userLanguages: [
        {
          __typename: "UserLanguage" as const,
          id: "link-1",
          userId: USER_ID,
          languageId: "language-1",
          name: "English",
          proficiency: "B2" as const,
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
        <UserLanguagesTab userId={USER_ID} />
      </Suspense>,
      { mocks: [me, languagesMock] },
    );
  });
  await screen.findByRole("region", { name: "Current languages" });
};

describe("UserLanguagesTab", () => {
  it("lets the owner change the languages", async () => {
    await setup(meMock("USER", true, "10"));

    expect(screen.getByRole("button", { name: "ADD LANGUAGE" })).toBeEnabled();
  });

  it("lets an Admin change the languages of another user", async () => {
    await setup(meMock("ADMIN"));

    expect(screen.getByRole("button", { name: "ADD LANGUAGE" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "REMOVE LANGUAGES" })).toBeEnabled();
  });

  it("shows a read-only list to anyone else", async () => {
    await setup(meMock("USER"));

    expect(screen.getByText("English — B2")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
