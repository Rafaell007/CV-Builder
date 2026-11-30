import { describe, expect, it } from "vitest";
import { renderWithProviders, screen } from "@/shared/testing";
import { useSelectionFocus } from "./useSelectionFocus";

function Sample({ selecting, empty = false }: { selecting: boolean; empty?: boolean }) {
  const { addRef, removeRef, cancelRef } = useSelectionFocus(selecting, empty);
  if (selecting) return <button ref={cancelRef}>Cancel</button>;
  return (
    <>
      <button ref={addRef}>Add</button>
      <button ref={removeRef} disabled={empty}>
        Remove
      </button>
    </>
  );
}

const button = (name: string) => screen.getByRole("button", { name });

describe("useSelectionFocus", () => {
  it("does not move the focus when the page opens", () => {
    renderWithProviders(<Sample selecting={false} />);

    expect(document.body).toHaveFocus();
  });

  it("focuses CANCEL when the mode starts and REMOVE when it ends", () => {
    const { rerender } = renderWithProviders(<Sample selecting={false} />);

    rerender(<Sample selecting />);
    expect(button("Cancel")).toHaveFocus();

    rerender(<Sample selecting={false} />);
    expect(button("Remove")).toHaveFocus();
  });

  it("focuses ADD when nothing is left to remove", () => {
    const { rerender } = renderWithProviders(<Sample selecting />);

    rerender(<Sample selecting={false} empty />);

    expect(button("Add")).toHaveFocus();
  });

  it("moves the focus from REMOVE to ADD when the list becomes empty after the mode ended", () => {
    const { rerender } = renderWithProviders(<Sample selecting />);
    rerender(<Sample selecting={false} />);
    expect(button("Remove")).toHaveFocus();

    rerender(<Sample selecting={false} empty />);

    expect(button("Add")).toHaveFocus();
  });

  it("does not take the focus from another element when the list becomes empty", () => {
    const { rerender } = renderWithProviders(<Sample selecting={false} />);

    rerender(<Sample selecting={false} empty />);

    expect(document.body).toHaveFocus();
  });
});
