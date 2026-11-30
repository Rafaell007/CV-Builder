import { describe, expect, it } from "vitest";
import { MeDocument } from "@/shared/graphql";
import { renderWithProviders, screen } from "@/shared/testing";
import { USER_ID, userLanguagesMock } from "../../userLanguages.mocks";
import { OwnLanguages } from "./OwnLanguages";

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

const languagesLoaded = () => screen.findByRole("region", { name: "Current languages" });

describe("OwnLanguages", () => {
  it("shows the languages of the signed-in user with the buttons", async () => {
    renderWithProviders(<OwnLanguages />, { mocks: [meMock(), userLanguagesMock()] });

    await languagesLoaded();
    expect(screen.getByRole("button", { name: "ADD LANGUAGE" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "REMOVE LANGUAGES" })).toBeEnabled();
  });

  it("shows the loading state while the user loads", () => {
    renderWithProviders(<OwnLanguages />, { mocks: [meMock(), userLanguagesMock()] });

    expect(screen.getByRole("status", { name: "Loading languages" })).toBeInTheDocument();
  });

  it("shows an error when the user cannot be loaded, and Retry loads the languages", async () => {
    const { user } = renderWithProviders(<OwnLanguages />, {
      mocks: [meFailedMock(), meMock(), userLanguagesMock()],
    });

    expect(await screen.findByRole("alert")).toHaveTextContent("Failed to load languages");
    await user.click(screen.getByRole("button", { name: "Retry" }));

    await languagesLoaded();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows an error and no buttons when nobody is signed in", async () => {
    renderWithProviders(<OwnLanguages />, { mocks: [meMock(false)] });

    expect(await screen.findByRole("alert")).toHaveTextContent("Failed to load languages");
    expect(screen.queryByRole("button", { name: "ADD LANGUAGE" })).not.toBeInTheDocument();
  });
});
