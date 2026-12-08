import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/shared/testing";
import type { ToastContent, ToastVariant } from "../Toast.types";
import { useToast } from "../useToast";

function ShowButton({ variant, ...content }: ToastContent & { variant: ToastVariant }) {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast[variant](content)}>
      Show {content.title}
    </button>
  );
}

// renderWithProviders wraps the UI in the app's ToastProvider with the real (English) labels.
function renderToasts(buttons: ReadonlyArray<ToastContent & { variant: ToastVariant }>) {
  return renderWithProviders(
    <>
      {buttons.map((button) => (
        <ShowButton key={button.title} {...button} />
      ))}
    </>,
  );
}

function toastArea() {
  return screen.getByRole("region", { name: "Notifications (F8)" });
}

function shownToasts() {
  return within(toastArea()).queryAllByRole("listitem");
}

afterEach(() => {
  vi.useRealTimers();
});

describe("ToastProvider", () => {
  it("shows a toast with its title and text", async () => {
    const { user } = renderToasts([
      { variant: "success", title: "Saved", description: "Skill added" },
    ]);

    await user.click(screen.getByRole("button", { name: "Show Saved" }));

    const toast = within(toastArea()).getByRole("listitem");
    expect(within(toast).getByText("Saved")).toBeInTheDocument();
    expect(within(toast).getByText("Skill added")).toBeInTheDocument();
  });

  it("closes a toast with its close button", async () => {
    const { user } = renderToasts([{ variant: "info", title: "Heads up" }]);
    await user.click(screen.getByRole("button", { name: "Show Heads up" }));

    await user.click(
      within(within(toastArea()).getByRole("listitem")).getByRole("button", {
        name: "Close notification",
      }),
    );

    await waitFor(() => expect(shownToasts()).toHaveLength(0));
  });

  it("keeps at most three toasts; a new one pushes out the oldest", async () => {
    const titles = ["One", "Two", "Three", "Four"];
    const { user } = renderToasts(titles.map((title) => ({ variant: "info", title })));

    for (const title of titles) {
      await user.click(screen.getByRole("button", { name: `Show ${title}` }));
    }

    await waitFor(() => expect(shownToasts()).toHaveLength(3));
    expect(shownToasts().map((toast) => toast.textContent)).toEqual([
      expect.stringContaining("Two"),
      expect.stringContaining("Three"),
      expect.stringContaining("Four"),
    ]);
  });

  it.each([
    ["error", "assertive"],
    ["success", "polite"],
  ] as const)("announces a %s toast as %s", async (variant, live) => {
    const { user } = renderToasts([{ variant, title: "Something happened" }]);

    await user.click(screen.getByRole("button", { name: "Show Something happened" }));

    // Radix copies the text into a hidden live region; screen readers read that one.
    const announcement = await screen.findByText(/Notification\s+Something happened/);
    expect(announcement.closest("[aria-live]")).toHaveAttribute("aria-live", live);
  });

  it("closes a toast after the default 5 seconds", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { user } = renderToasts([{ variant: "warning", title: "Careful" }]);
    await user.click(screen.getByRole("button", { name: "Show Careful" }));
    expect(shownToasts()).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(5000);

    await waitFor(() => expect(shownToasts()).toHaveLength(0));
  });

  // The toast must not wait for the user: the 5 s count from the moment it is shown (KAN: toasts hanging).
  describe("closes a toast 5 seconds after it was shown, whatever the user does", () => {
    async function showFirst() {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const view = renderToasts([
        { variant: "success", title: "First" },
        { variant: "success", title: "Second" },
      ]);
      await view.user.click(screen.getByRole("button", { name: "Show First" }));
      return view;
    }

    it("when a second toast is shown 3 seconds later", async () => {
      const { user } = await showFirst();
      await vi.advanceTimersByTimeAsync(3000);
      await user.click(screen.getByRole("button", { name: "Show Second" }));

      await vi.advanceTimersByTimeAsync(2100);

      await waitFor(() =>
        expect(shownToasts().map((toast) => toast.textContent)).toEqual([
          expect.stringContaining("Second"),
        ]),
      );
    });

    it("when the pointer rests on the toasts for a while and then leaves", async () => {
      const { user } = await showFirst();
      await user.hover(within(toastArea()).getByRole("listitem"));
      await vi.advanceTimersByTimeAsync(1000);
      await user.unhover(within(toastArea()).getByRole("listitem"));

      await vi.advanceTimersByTimeAsync(4100);

      await waitFor(() => expect(shownToasts()).toHaveLength(0));
    });

    it("when the window loses focus and gets it back", async () => {
      await showFirst();
      act(() => void window.dispatchEvent(new Event("blur")));
      await vi.advanceTimersByTimeAsync(1000);
      act(() => void window.dispatchEvent(new Event("focus")));

      await vi.advanceTimersByTimeAsync(4100);

      await waitFor(() => expect(shownToasts()).toHaveLength(0));
    });

    it("when the user clicks somewhere in the page", async () => {
      const { user } = await showFirst();
      await vi.advanceTimersByTimeAsync(1000);
      await user.click(document.body);

      await vi.advanceTimersByTimeAsync(4100);

      await waitFor(() => expect(shownToasts()).toHaveLength(0));
    });

    it("when the pointer stays on the toasts", async () => {
      const { user } = await showFirst();
      await user.hover(within(toastArea()).getByRole("listitem"));

      await vi.advanceTimersByTimeAsync(5100);

      await waitFor(() => expect(shownToasts()).toHaveLength(0));
    });

    it("when the focus is inside the toasts", async () => {
      const { user } = await showFirst();
      await user.keyboard("[F8]");

      await vi.advanceTimersByTimeAsync(5100);

      await waitFor(() => expect(shownToasts()).toHaveLength(0));
    });

    it("when the window never gets its focus back", async () => {
      await showFirst();
      act(() => void window.dispatchEvent(new Event("blur")));

      await vi.advanceTimersByTimeAsync(5100);

      await waitFor(() => expect(shownToasts()).toHaveLength(0));
    });
  });

  // WCAG 2.2.1 (timing adjustable): an error the user has to act on must not vanish on its own.
  it("keeps an error toast open until the user closes it", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { user } = renderToasts([{ variant: "error", title: "Could not save" }]);
    await user.click(screen.getByRole("button", { name: "Show Could not save" }));

    await vi.advanceTimersByTimeAsync(60_000);
    expect(shownToasts()).toHaveLength(1);

    await user.click(within(toastArea()).getByRole("button", { name: "Close notification" }));
    await waitFor(() => expect(shownToasts()).toHaveLength(0));
  });

  it("moves focus to the toast list on F8", async () => {
    const { user } = renderToasts([{ variant: "info", title: "Heads up" }]);
    await user.click(screen.getByRole("button", { name: "Show Heads up" }));

    // Radix matches the hotkey by `event.code`; [F8] presses the key by its code.
    await user.keyboard("[F8]");

    expect(within(toastArea()).getByRole("list")).toHaveFocus();
  });
});
