import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@/shared/testing";
import { RestoreFocus } from "./RestoreFocus";

function Page({ withButton = true }: { withButton?: boolean }) {
  return (
    <>
      <RestoreFocus />
      <main>
        {withButton && <button type="button">Go</button>}
        <input aria-label="Name" />
      </main>
    </>
  );
}

// Waits one frame, which is when the component acts.
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

beforeEach(() => {
  (document.activeElement as HTMLElement | null)?.blur();
});

// Chrome sends `focusout` for a removed element while it is still in the page, and removes it right after. jsdom sends
// nothing, so the test sends the event itself, in the same order.
function removeFocusedButton(rerender: (ui: React.ReactElement) => void) {
  const button = screen.getByRole("button", { name: "Go" });
  button.focus();
  fireEvent.focusOut(button);
  rerender(<Page withButton={false} />);
}

describe("RestoreFocus", () => {
  it("does nothing when nothing had the focus", async () => {
    render(<Page />);

    await nextFrame();

    expect(document.body).toHaveFocus();
  });

  it("puts the focus on the main when the focused element is removed", async () => {
    const { rerender } = render(<Page />);

    removeFocusedButton(rerender);

    await waitFor(() => expect(screen.getByRole("main")).toHaveFocus());
  });

  it("puts the focus on the main when the focused element is hidden, not removed", async () => {
    render(<Page />);
    const button = screen.getByRole("button", { name: "Go" });
    button.focus();

    // Next.js keeps the old page in the DOM, hidden. jsdom has no layout, so the element says it is hidden.
    button.checkVisibility = () => false;
    fireEvent.focusOut(button);
    button.blur();

    await waitFor(() => expect(screen.getByRole("main")).toHaveFocus());
  });

  it("makes the main a focus target, not a tab stop", async () => {
    const { rerender } = render(<Page />);

    removeFocusedButton(rerender);

    await waitFor(() => expect(screen.getByRole("main")).toHaveAttribute("tabindex", "-1"));
  });

  it("leaves the focus alone when it moves to another element", async () => {
    render(<Page />);
    screen.getByRole("button", { name: "Go" }).focus();

    screen.getByRole("textbox", { name: "Name" }).focus();
    await nextFrame();

    expect(screen.getByRole("textbox", { name: "Name" })).toHaveFocus();
  });

  it("leaves the focus alone when the element is still on the page", async () => {
    render(<Page />);
    screen.getByRole("button", { name: "Go" }).focus();

    screen.getByRole("button", { name: "Go" }).blur();
    await nextFrame();

    expect(document.body).toHaveFocus();
    expect(screen.getByRole("main")).not.toHaveAttribute("tabindex");
  });

  it("stops listening when it is removed", () => {
    const remove = vi.spyOn(document, "removeEventListener");
    const { unmount } = render(<Page />);

    unmount();

    expect(remove).toHaveBeenCalledWith("focusout", expect.any(Function), true);
    remove.mockRestore();
  });
});
