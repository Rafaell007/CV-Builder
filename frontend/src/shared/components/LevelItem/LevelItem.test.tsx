import { describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen } from "@/shared/testing";
import { LevelItem, type LevelItemProps } from "./LevelItem";

function setup(props: Partial<LevelItemProps> = {}) {
  const onPress = vi.fn();
  const view = renderWithProviders(
    <LevelItem
      percent={60}
      tone="success"
      selecting={false}
      selected={false}
      onPress={onPress}
      {...props}
    >
      English — B2
    </LevelItem>,
  );
  return { ...view, onPress };
}

const item = () => screen.getByRole("button", { name: "English — B2" });
const bar = () => screen.getByText("English — B2").previousElementSibling;

describe("LevelItem", () => {
  it("fills the bar and hides it from screen readers", () => {
    setup();

    expect(bar()).toHaveAttribute("aria-hidden", "true");
    expect(bar()?.className).toMatch(/success/);
    expect(bar()?.firstElementChild).toHaveStyle({ width: "60%" });
  });

  it("is a button that works with the mouse and the keyboard", async () => {
    const { user, onPress } = setup();

    await user.click(item());
    await user.keyboard("{Enter}");

    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it("is not a toggle button outside the selection mode", () => {
    setup();

    expect(item()).not.toHaveAttribute("aria-pressed");
  });

  it.each([true, false])("exposes the chosen state in the selection mode: %s", (selected) => {
    setup({ selecting: true, selected });

    expect(item()).toHaveAttribute("aria-pressed", String(selected));
  });

  it("marks the button and the bar of a chosen item", () => {
    setup({ selecting: true, selected: true });

    expect(item().className).toMatch(/selected/);
    expect(bar()?.className).toMatch(/selected/);
  });

  it("is plain text without onPress", () => {
    setup({ onPress: undefined });

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("English — B2")).toBeInTheDocument();
  });
});
