import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen } from "@/shared/testing";
import { AddRemoveActions, type AddRemoveActionsProps } from "./AddRemoveActions";

function setup(props: Partial<AddRemoveActionsProps> = {}) {
  const onAdd = vi.fn();
  const onRemove = vi.fn();
  const addRef = createRef<HTMLButtonElement>();
  const removeRef = createRef<HTMLButtonElement>();
  const view = renderWithProviders(
    <AddRemoveActions
      addLabel="Add skill"
      removeLabel="Remove skills"
      onAdd={onAdd}
      onRemove={onRemove}
      addDisabled={false}
      removeDisabled={false}
      addRef={addRef}
      removeRef={removeRef}
      {...props}
    />,
  );
  return { ...view, onAdd, onRemove, addRef, removeRef };
}

const button = (name: string) => screen.getByRole("button", { name });

describe("AddRemoveActions", () => {
  it("calls onAdd and onRemove", async () => {
    const { user, onAdd, onRemove } = setup();

    await user.click(button("Add skill"));
    expect(onAdd).toHaveBeenCalledOnce();
    expect(onRemove).not.toHaveBeenCalled();

    await user.click(button("Remove skills"));
    expect(onRemove).toHaveBeenCalledOnce();
  });

  it("disables ADD and REMOVE separately", () => {
    setup({ removeDisabled: true });

    expect(button("Add skill")).toBeEnabled();
    expect(button("Remove skills")).toBeDisabled();
  });

  it("gives each ref its own button", () => {
    const { addRef, removeRef } = setup();

    expect(addRef.current).toBe(button("Add skill"));
    expect(removeRef.current).toBe(button("Remove skills"));
  });

  it.each([true, false])("is a sticky bar on tablet only when asked: %s", (stickyOnTablet) => {
    setup({ stickyOnTablet });

    expect(/sticky/.test(button("Add skill").parentElement?.className ?? "")).toBe(stickyOnTablet);
  });
});
