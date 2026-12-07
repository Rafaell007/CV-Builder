import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SignOutDocument } from "@/shared/graphql";
import { useNavigationPending } from "@/shared/navigationStatus";
import { redirectToSignIn } from "@/shared/session";
import { renderWithProviders } from "@/shared/testing";
import { useSignOut } from "./useSignOut";

vi.mock("@/shared/session", () => ({ redirectToSignIn: vi.fn() }));

function SignOutButton() {
  const { signOut } = useSignOut();
  const pending = useNavigationPending();
  return (
    <>
      <button type="button" onClick={signOut}>
        Logout
      </button>
      <output aria-label="Navigation">{pending ? "pending" : "idle"}</output>
    </>
  );
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("useSignOut", () => {
  it("goes to the sign-in page after the backend ends the session", async () => {
    const { user } = renderWithProviders(<SignOutButton />, {
      mocks: [{ request: { query: SignOutDocument }, result: { data: { signOut: true } } }],
    });

    await user.click(screen.getByRole("button", { name: "Logout" }));

    await vi.waitFor(() => expect(redirectToSignIn).toHaveBeenCalledOnce());
  });

  it("stays on the page and shows an error when the request fails", async () => {
    const { user } = renderWithProviders(<SignOutButton />, {
      mocks: [{ request: { query: SignOutDocument }, error: new Error("Network down") }],
    });

    await user.click(screen.getByRole("button", { name: "Logout" }));

    expect(await screen.findByText("Could not log out. Please try again.")).toBeInTheDocument();
    expect(redirectToSignIn).not.toHaveBeenCalled();
  });

  it("reports a pending navigation from the click, so the loader shows", async () => {
    const { user } = renderWithProviders(<SignOutButton />, {
      mocks: [
        { request: { query: SignOutDocument }, result: { data: { signOut: true } }, delay: 50 },
      ],
    });
    expect(screen.getByRole("status", { name: "Navigation" })).toHaveTextContent("idle");

    await user.click(screen.getByRole("button", { name: "Logout" }));

    expect(screen.getByRole("status", { name: "Navigation" })).toHaveTextContent("pending");
    // Let the request end inside this test, so its redirect does not count in the next one.
    await vi.waitFor(() => expect(redirectToSignIn).toHaveBeenCalledOnce());
  });

  it("stays pending after the request succeeds, because the old page stays until the full load", async () => {
    const { user } = renderWithProviders(<SignOutButton />, {
      mocks: [{ request: { query: SignOutDocument }, result: { data: { signOut: true } } }],
    });

    await user.click(screen.getByRole("button", { name: "Logout" }));
    await vi.waitFor(() => expect(redirectToSignIn).toHaveBeenCalledOnce());

    expect(screen.getByRole("status", { name: "Navigation" })).toHaveTextContent("pending");
  });

  it("is idle again when the request fails, so the user can try again", async () => {
    const { user } = renderWithProviders(<SignOutButton />, {
      mocks: [{ request: { query: SignOutDocument }, error: new Error("Network down") }],
    });

    await user.click(screen.getByRole("button", { name: "Logout" }));
    await screen.findByText("Could not log out. Please try again.");

    expect(screen.getByRole("status", { name: "Navigation" })).toHaveTextContent("idle");
  });

  it("sends one request when Logout is chosen twice", async () => {
    const { user } = renderWithProviders(<SignOutButton />, {
      mocks: [
        { request: { query: SignOutDocument }, result: { data: { signOut: true } }, delay: 50 },
      ],
    });

    await user.dblClick(screen.getByRole("button", { name: "Logout" }));
    await vi.waitFor(() => expect(redirectToSignIn).toHaveBeenCalledOnce());

    // A second request would have no mocked answer and show the error toast.
    expect(screen.queryByText("Could not log out. Please try again.")).not.toBeInTheDocument();
  });
});
