import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, screen } from "storybook/test";
import { paletteColour } from "../../testing";
import { Select, type SelectProps } from "./Select";

// Colours as Chromium reports them (docs/design-tokens.md › Select)
const RED = paletteColour("--palette-red");
const GREY_400 = paletteColour("--palette-grey-400");
const GREY_500 = paletteColour("--palette-grey-500");
const GREY_300 = paletteColour("--palette-grey-300");
const GREY_600 = paletteColour("--palette-grey-600");
const GREY_100 = paletteColour("--palette-grey-100");

const POSITIONS = [
  { value: "frontend", label: "Frontend developer" },
  { value: "backend", label: "Backend developer" },
  { value: "qa", label: "QA engineer" },
  { value: "designer", label: "Designer" },
  { value: "pm", label: "Project manager" },
  { value: "ba", label: "Business analyst" },
  { value: "devops", label: "DevOps engineer" },
];

// While the list is open, Radix hides the rest of the page from screen readers (modal list), and the story's
// accessibility check would flag the hidden trigger. Stories that open the list close it again at the end.
async function closeList(userEvent: { keyboard: (text: string) => Promise<void> }) {
  await userEvent.keyboard("{Escape}");
}

// Select is controlled: the story holds the value, as a form does.
function StatefulSelect(args: SelectProps) {
  const [value, setValue] = useState(args.value);
  return (
    <Select
      {...args}
      value={value}
      onValueChange={(next) => {
        setValue(next);
        args.onValueChange(next);
      }}
    />
  );
}

const meta = {
  title: "Form controls/Select",
  component: Select,
  args: { label: "Position", options: POSITIONS, value: "", onValueChange: fn(), onBlur: fn() },
  render: (args) => <StatefulSelect {...args} />,
  // Figma's sample width; the top padding leaves room for the floated label.
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 400, paddingTop: "var(--space-4)" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Select>;

export default meta;

type Story = StoryObj<typeof meta>;

// The label rests inside until a value is chosen.
export const Default: Story = {
  play: async ({ canvas }) => {
    const select = canvas.getByRole("combobox", { name: "Position" });
    await expect(canvas.getByText("Position")).toHaveStyle({ fontSize: "16px" });
    // The border is on Field's box, the trigger's parent.
    await expect(select.parentElement).toHaveStyle({ borderTopColor: GREY_400 });
  },
};

export const DefaultDark: Story = {
  globals: { theme: "dark" },
  play: async ({ canvas }) => {
    const select = canvas.getByRole("combobox", { name: "Position" });
    await expect(select.parentElement).toHaveStyle({ borderTopColor: GREY_500 });
  },
};

// The list opens under the field, at the field's width; 5 options show, the rest scroll.
export const Open: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const select = canvas.getByRole("combobox", { name: "Position" });
    await userEvent.click(select);

    const list = await screen.findByRole("listbox");
    const field = select.parentElement!.getBoundingClientRect();
    const listBox = list.parentElement!.getBoundingClientRect();
    await expect(Math.round(listBox.width)).toBe(Math.round(field.width));
    await expect(Math.round(listBox.top)).toBe(Math.round(field.bottom));
    await expect(Math.round(listBox.height)).toBe(5 * 47 + 1);
    await expect(screen.getByRole("option", { name: "Designer" })).toHaveStyle({ height: "47px" });
    await expect(canvas.getByText("Position")).toHaveStyle({ fontSize: "12px" });

    await userEvent.click(screen.getByRole("option", { name: "QA engineer" }));
    await expect(args.onValueChange).toHaveBeenCalledWith("qa");
  },
};

export const OpenDark: Story = {
  globals: { theme: "dark" },
  play: async ({ canvas, userEvent }) => {
    const select = canvas.getByRole("combobox", { name: "Position" });
    await userEvent.click(select);
    await screen.findByRole("listbox");
    // Open without a value: no fill (Figma, Dark-select.png). The fill #454545 comes with a value.
    await expect(select.parentElement).toHaveStyle({ backgroundColor: "rgba(0, 0, 0, 0)" });
    await closeList(userEvent);
  },
};

// The selected option is drawn dark (light theme) when the list opens again.
export const Filled: Story = {
  args: { value: "backend" },
  play: async ({ canvas, userEvent }) => {
    const select = canvas.getByRole("combobox", { name: "Position" });
    await expect(canvas.getByText("Position")).toHaveStyle({ fontSize: "12px", color: GREY_500 });
    // Closed with a value it keeps the Default border (Figma draws the darker border only for hover and open)
    await expect(select.parentElement).toHaveStyle({ borderTopColor: GREY_400 });

    await userEvent.click(select);
    const selected = await screen.findByRole("option", { name: "Backend developer" });
    await expect(selected).toHaveStyle({ backgroundColor: GREY_500, color: GREY_100 });
    await closeList(userEvent);
  },
};

// Dark-select.png: closed with a value = Default (dim border, no fill); open with a value = bright border + #454545
export const FilledDark: Story = {
  args: { value: "backend" },
  globals: { theme: "dark" },
  play: async ({ canvas, userEvent }) => {
    const select = canvas.getByRole("combobox", { name: "Position" });
    await expect(canvas.getByText("Position")).toHaveStyle({ color: GREY_400 });
    await expect(select.parentElement).toHaveStyle({
      borderTopColor: GREY_500,
      backgroundColor: "rgba(0, 0, 0, 0)",
    });

    await userEvent.click(select);
    await screen.findByRole("listbox");
    await expect(select.parentElement).toHaveStyle({
      borderTopColor: GREY_100,
      backgroundColor: GREY_600,
    });
    await closeList(userEvent);
  },
};

// Hover changes only the border (Dark-select.png); the value stays dim
export const HoverDark: Story = {
  args: { value: "backend" },
  globals: { theme: "dark" },
  // The resting value is #626262 on #2E2E2E, 2.2:1, below WCAG 4.5:1; kept by the user's choice (2026-12-01). Warning only.
  parameters: { a11y: { test: "todo" } },
  play: async ({ canvas, userEvent }) => {
    const select = canvas.getByRole("combobox", { name: "Position" });
    await userEvent.hover(select);
    await expect(select.parentElement).toHaveStyle({ borderTopColor: GREY_100 });
    await expect(select).toHaveStyle({ color: GREY_500 });
  },
};

export const WithHelperText: Story = {
  args: { helperText: "Shown on the CV" },
};

export const Invalid: Story = {
  args: { error: "Choose a position" },
  play: async ({ canvas }) => {
    const select = canvas.getByRole("combobox", { name: "Position" });
    await expect(select.parentElement).toHaveStyle({ borderTopColor: RED });
    await expect(select.querySelector("svg")).toHaveStyle({ color: RED });
    // Empty: the label rests inside as the placeholder, in the placeholder colour. Red is for the label above a value.
    await expect(canvas.getByText("Position")).toHaveStyle({ color: GREY_300 });
  },
};

// With a value the label floats above the border, so it turns red
export const InvalidWithValue: Story = {
  args: { error: "Choose a position", value: "frontend" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Position")).toHaveStyle({ color: RED });
  },
};

export const Disabled: Story = {
  args: { value: "frontend", disabled: true },
  play: async ({ canvas }) => {
    const select = canvas.getByRole("combobox", { name: "Position" });
    await expect(select).toBeDisabled();
    await expect(select).toHaveStyle({ color: GREY_400, fontSize: "16px" });
  },
};

// Dark-select.png: the disabled border has the fill colour, not the bright border of a text input
export const DisabledDark: Story = {
  args: { value: "frontend", disabled: true },
  globals: { theme: "dark" },
  play: async ({ canvas }) => {
    const select = canvas.getByRole("combobox", { name: "Position" });
    await expect(select.parentElement).toHaveStyle({
      borderTopColor: GREY_500,
      backgroundColor: GREY_500,
    });
  },
};

// Another employee's profile (Figma frame 20): drawn as disabled, focusable, the list never opens.
export const ReadOnly: Story = {
  args: { value: "frontend", readOnly: true },
  // Figma's grey (about 1.2:1) is below WCAG 4.5:1; kept by the user's choice (docs/design-tokens.md). Warning only.
  parameters: { a11y: { test: "todo" } },
  play: async ({ canvas, userEvent, args }) => {
    const select = canvas.getByRole("combobox", { name: "Position" });
    await expect(select).toHaveStyle({ color: GREY_400 });
    await expect(select.parentElement).toHaveStyle({ backgroundColor: GREY_300 });
    await expect(canvas.getByText("Position")).toHaveStyle({ color: GREY_500 });
    await expect(select.querySelector("svg")).toHaveStyle({ color: GREY_400 });

    await userEvent.tab();
    await userEvent.keyboard("{Enter}");

    await expect(select).toHaveFocus();
    await expect(select.parentElement).toHaveStyle({ borderTopColor: GREY_500 });
    await expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    await expect(args.onValueChange).not.toHaveBeenCalled();
  },
};

export const ReadOnlyDark: Story = {
  args: { value: "frontend", readOnly: true },
  parameters: { a11y: { test: "todo" } },
  globals: { theme: "dark" },
  play: async ({ canvas }) => {
    const select = canvas.getByRole("combobox", { name: "Position" });
    await expect(select).toHaveStyle({ color: GREY_400 });
    await expect(select.parentElement).toHaveStyle({ backgroundColor: GREY_500 });
  },
};
