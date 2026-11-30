import { describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen, within } from "@/shared/testing";
import { sampleSkillItems } from "../../skills.mocks";
import { groupSkillsByCategory } from "../../utils";
import { SkillGroups, type SkillGroupsProps } from "./SkillGroups";
import type { SkillListItem } from "../../skills.types";

function setup(props: Partial<SkillGroupsProps<SkillListItem>> = {}, locale?: "pl") {
  const onOpen = vi.fn();
  const onToggle = vi.fn();
  const view = renderWithProviders(
    <SkillGroups
      groups={groupSkillsByCategory(sampleSkillItems)}
      selecting={false}
      selectedIds={[]}
      onOpen={onOpen}
      onToggle={onToggle}
      {...props}
    />,
    locale === undefined ? {} : { locale },
  );
  return { ...view, onOpen, onToggle };
}

function setupReadOnly() {
  return renderWithProviders(
    <SkillGroups
      groups={groupSkillsByCategory(sampleSkillItems)}
      selecting={false}
      selectedIds={[]}
    />,
  );
}

describe("SkillGroups", () => {
  it("shows each category as a heading above its own skills", () => {
    setup();

    const languages = screen.getByRole("region", { name: "Programming languages" });
    expect(within(languages).getAllByRole("button")).toHaveLength(2);
    expect(within(languages).getByRole("button", { name: /JavaScript/ })).toBeInTheDocument();
    const frontend = screen.getByRole("region", { name: "Frontend" });
    expect(within(frontend).getAllByRole("button")).toHaveLength(1);
    expect(within(frontend).getByRole("button", { name: /React/ })).toBeInTheDocument();
  });

  it("shows no category for no skills", () => {
    setup({ groups: [] });

    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });

  it("writes the mastery level in the name of the skill for screen readers", () => {
    setup();

    expect(screen.getByRole("button", { name: "JavaScript Mastery: Expert" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "React Mastery: Intermediate" })).toBeInTheDocument();
  });

  it("fills the bar by level and hides it from screen readers", () => {
    setup();

    const bar = (name: RegExp) =>
      screen.getByRole("button", { name }).querySelector<HTMLElement>("[aria-hidden] > span");
    expect(bar(/JavaScript/)).toHaveStyle({ width: "100%" });
    expect(bar(/TypeScript/)).toHaveStyle({ width: "80%" });
    expect(bar(/React/)).toHaveStyle({ width: "60%" });
  });

  it("opens the skill on a press, outside the selection mode", async () => {
    const { user, onOpen, onToggle } = setup();

    await user.click(screen.getByRole("button", { name: /TypeScript/ }));

    expect(onOpen).toHaveBeenCalledWith(sampleSkillItems[1]);
    expect(onToggle).not.toHaveBeenCalled();
  });

  it("is not a toggle button outside the selection mode", () => {
    setup();

    expect(screen.getByRole("button", { name: /TypeScript/ })).not.toHaveAttribute("aria-pressed");
  });

  it("chooses the skill by the id of its link in the selection mode", async () => {
    const { user, onOpen, onToggle } = setup({ selecting: true });

    await user.click(screen.getByRole("button", { name: /TypeScript/ }));

    expect(onToggle).toHaveBeenCalledWith("link-2");
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("exposes the chosen state to assistive technology", () => {
    setup({ selecting: true, selectedIds: ["link-2"] });

    expect(screen.getByRole("button", { name: /TypeScript/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: /JavaScript/ })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("marks the bar of a chosen skill, and only of a chosen skill", () => {
    setup({ selecting: true, selectedIds: ["link-2"] });

    const bar = (name: RegExp) =>
      screen.getByRole("button", { name }).querySelector<HTMLElement>("[aria-hidden]");
    expect(bar(/TypeScript/)?.className).toMatch(/selected/);
    expect(bar(/JavaScript/)?.className).not.toMatch(/selected/);
  });

  it("works with the keyboard", async () => {
    const { user, onOpen } = setup();

    await user.tab();
    await user.keyboard("{Enter}");

    expect(onOpen).toHaveBeenCalledWith(sampleSkillItems[0]);
  });

  it("shows a read-only list without buttons when nothing can be changed", () => {
    setupReadOnly();

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    const languages = screen.getByRole("region", { name: "Programming languages" });
    expect(within(languages).getByText("JavaScript")).toBeInTheDocument();
    expect(within(languages).getByText("Mastery: Expert")).toBeInTheDocument();
  });

  it("shows the levels in Polish", () => {
    setup({}, "pl");

    expect(screen.getByRole("button", { name: "JavaScript Poziom: Ekspert" })).toBeInTheDocument();
  });
});
