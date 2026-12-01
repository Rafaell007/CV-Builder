import { createRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen, within } from "@/shared/testing";
import { MultiSelect, type MultiSelectProps } from "./MultiSelect";

const SKILLS = [
  { value: "react", label: "React" },
  { value: "nest", label: "NestJS" },
  { value: "pg", label: "PostgreSQL" },
  { value: "cobol", label: "COBOL", disabled: true },
];

type TestMultiSelectProps = Partial<Omit<MultiSelectProps, "value">> & {
  initialValue?: string[];
};

// MultiSelect is controlled; this holds the value the way a form (React Hook Form's Controller) does.
function TestMultiSelect({ initialValue = [], onValueChange, ...props }: TestMultiSelectProps) {
  const [value, setValue] = useState(initialValue);
  return (
    <MultiSelect
      label="Skills"
      options={SKILLS}
      value={value}
      onValueChange={(next) => {
        setValue(next);
        onValueChange?.(next);
      }}
      getRemoveLabel={(option) => `Remove ${option}`}
      {...props}
    />
  );
}

describe("MultiSelect", () => {
  it("moves focus to the field when the label is clicked", async () => {
    const { user } = renderWithProviders(<TestMultiSelect />);

    await user.click(screen.getByText("Skills", { selector: "label" }));

    expect(screen.getByRole("combobox", { name: "Skills" })).toHaveFocus();
  });

  it("is a combobox named by its label, with no chips until something is chosen", () => {
    renderWithProviders(<TestMultiSelect />);

    expect(screen.getByRole("combobox", { name: "Skills" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.queryByRole("button", { name: /Remove/ })).not.toBeInTheDocument();
  });

  it("shows each chosen option as a chip, in the order chosen", () => {
    renderWithProviders(<TestMultiSelect initialValue={["pg", "react"]} />);

    const chips = screen.getByRole("group", { name: "Skills" });
    expect(
      within(chips)
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label")),
    ).toEqual(["Remove PostgreSQL", "Remove React"]);
  });

  it("toggles options on click and keeps the list open", async () => {
    const onValueChange = vi.fn();
    const { user } = renderWithProviders(<TestMultiSelect onValueChange={onValueChange} />);

    await user.click(screen.getByRole("combobox", { name: "Skills" }));
    const list = screen.getByRole("listbox", { name: "Skills" });
    await user.click(within(list).getByRole("option", { name: "NestJS" }));
    await user.click(within(list).getByRole("option", { name: "React" }));

    expect(onValueChange).toHaveBeenLastCalledWith(["nest", "react"]);
    expect(within(list).getByRole("option", { name: "NestJS" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("combobox", { name: "Skills" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    await user.click(within(list).getByRole("option", { name: "NestJS" }));

    expect(onValueChange).toHaveBeenLastCalledWith(["react"]);
  });

  it("can be used with the keyboard", async () => {
    const onValueChange = vi.fn();
    const { user } = renderWithProviders(<TestMultiSelect onValueChange={onValueChange} />);

    await user.tab();
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{ArrowDown}{Enter}");
    await user.keyboard("{ArrowDown}{Enter}{Escape}");

    expect(onValueChange).toHaveBeenLastCalledWith(["nest", "pg"]);
    expect(screen.getByRole("combobox", { name: "Skills" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  // useSelect alone would choose the highlighted row on Tab, like a native <select>.
  it("does not choose anything when focus leaves the open list", async () => {
    const onValueChange = vi.fn();
    const { user } = renderWithProviders(<TestMultiSelect onValueChange={onValueChange} />);

    await user.tab();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    await user.tab();

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("does not let a disabled option be chosen", async () => {
    const onValueChange = vi.fn();
    const { user } = renderWithProviders(<TestMultiSelect onValueChange={onValueChange} />);

    await user.click(screen.getByRole("combobox", { name: "Skills" }));
    await user.click(screen.getByRole("option", { name: "COBOL" }));

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("removes a chip with its × button", async () => {
    const onValueChange = vi.fn();
    const { user } = renderWithProviders(
      <TestMultiSelect initialValue={["react", "pg"]} onValueChange={onValueChange} />,
    );

    await user.click(screen.getByRole("button", { name: "Remove React" }));

    expect(onValueChange).toHaveBeenLastCalledWith(["pg"]);
    expect(screen.queryByRole("button", { name: "Remove React" })).not.toBeInTheDocument();
    // The × is gone; focus goes back to the field, not the page body
    expect(screen.getByRole("combobox", { name: "Skills" })).toHaveFocus();
  });

  it("removes the last chip with Backspace on the closed field", async () => {
    const onValueChange = vi.fn();
    const { user } = renderWithProviders(
      <TestMultiSelect initialValue={["react", "pg"]} onValueChange={onValueChange} />,
    );

    await user.tab();
    await user.keyboard("{Backspace}");

    expect(onValueChange).toHaveBeenLastCalledWith(["react"]);
  });

  // React Hook Form's onTouched mode validates on blur: moving inside the field is not leaving it.
  it("reports blur only when focus leaves the whole field", async () => {
    const onBlur = vi.fn();
    const { user } = renderWithProviders(
      <>
        <TestMultiSelect initialValue={["react"]} onBlur={onBlur} />
        <button type="button">Next</button>
      </>,
    );

    await user.tab();
    await user.click(screen.getByRole("combobox", { name: "Skills" }));
    await user.click(screen.getByRole("option", { name: "NestJS" }));
    // Toggle → "Remove React" → "Remove NestJS": all inside the field
    await user.tab();
    await user.tab();
    expect(onBlur).not.toHaveBeenCalled();

    await user.tab();

    expect(screen.getByRole("button", { name: "Next" })).toHaveFocus();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("passes the ref to the combobox", () => {
    const ref = createRef<HTMLElement>();
    renderWithProviders(<TestMultiSelect ref={ref} />);

    expect(ref.current).toBe(screen.getByRole("combobox", { name: "Skills" }));
  });

  it("marks the field invalid and describes it with the error", () => {
    renderWithProviders(<TestMultiSelect error="Choose at least one skill" />);

    const combobox = screen.getByRole("combobox", { name: "Skills" });
    expect(combobox).toHaveAttribute("aria-invalid", "true");
    expect(combobox).toHaveAccessibleDescription("Choose at least one skill");
  });

  it("can be disabled: no list, no remove buttons, out of the tab order", async () => {
    const { user } = renderWithProviders(<TestMultiSelect initialValue={["react"]} disabled />);
    const combobox = screen.getByRole("combobox", { name: "Skills" });

    await user.click(combobox);

    expect(combobox).toHaveAttribute("aria-disabled", "true");
    expect(combobox).toHaveAttribute("tabindex", "-1");
    expect(combobox).toHaveAttribute("aria-expanded", "false");
    expect(
      within(screen.getByRole("group", { name: "Skills" })).getByText("React"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove React" })).not.toBeInTheDocument();
  });

  it("starts on a row when it opens with the keyboard, so Enter toggles it and the user sees where they are", async () => {
    const { user } = renderWithProviders(<TestMultiSelect initialValue={["nest"]} />);

    await user.tab();
    await user.keyboard("{Enter}");

    // The first chosen row, not nothing
    expect(screen.getByRole("option", { name: "NestJS" })).toHaveAttribute("data-highlighted");
    await user.keyboard("{Enter}");
    expect(screen.getByRole("option", { name: "NestJS", selected: false })).toBeInTheDocument();
  });

  it("rings the row that has the keyboard focus and moves the ring with the arrow keys", async () => {
    const { user } = renderWithProviders(<TestMultiSelect initialValue={["nest"]} />);

    await user.tab();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("option", { name: "NestJS" })).toHaveAttribute("data-keyboard-focus");

    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("option", { name: "PostgreSQL" })).toHaveAttribute(
      "data-keyboard-focus",
    );
    expect(screen.getByRole("option", { name: "NestJS" })).not.toHaveAttribute(
      "data-keyboard-focus",
    );
  });

  it("does not ring a row that only has the mouse over it", async () => {
    const { user } = renderWithProviders(<TestMultiSelect />);

    await user.click(screen.getByRole("combobox", { name: "Skills" }));
    await user.hover(screen.getByRole("option", { name: "React" }));

    const row = screen.getByRole("option", { name: "React" });
    expect(row).toHaveAttribute("data-highlighted");
    expect(row).not.toHaveAttribute("data-keyboard-focus");
  });

  it("lets Tab leave the open list for the next control, and keeps its rows in the page while closed", async () => {
    const { user } = renderWithProviders(
      <>
        <TestMultiSelect initialValue={["react"]} />
        <button type="button">Next</button>
      </>,
    );

    await user.tab();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("option", { name: "React" })).toBeInTheDocument();
    await user.tab();

    // The × of the chip comes first, then the next control; the closed list has no visible rows
    expect(screen.getByRole("button", { name: "Remove React" })).toHaveFocus();
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });

  it("scrolls the open list into view again when a chosen option changes the field's height", async () => {
    // A chip that wraps to a new row makes the field taller and moves the list down, below a modal's visible part.
    // Without the scroll the keyboard user cannot reach the rows below the edge.
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const { user } = renderWithProviders(<TestMultiSelect />);

    await user.click(screen.getByRole("combobox", { name: "Skills" }));
    const onOpen = scrollIntoView.mock.calls.length;
    expect(onOpen).toBeGreaterThan(0);

    await user.keyboard("{ArrowDown}{Enter}");
    expect(scrollIntoView.mock.calls.length).toBeGreaterThan(onOpen);
    expect(scrollIntoView).toHaveBeenLastCalledWith(expect.objectContaining({ block: "nearest" }));
  });
});
