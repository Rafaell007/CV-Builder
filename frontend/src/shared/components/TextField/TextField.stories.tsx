import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { paletteColour } from "../../testing";
import { TextField } from "./TextField";

// Colours as Chromium reports them (docs/design-tokens.md)
const RED = paletteColour("--palette-red");
const LIGHT_TEXT = paletteColour("--palette-grey-700");
// A closed field with a value is dimmer than a focused or open one (Dark-select.png)
const DARK_RESTING_VALUE = paletteColour("--palette-grey-500");
const GREY_300 = paletteColour("--palette-grey-300");
const GREY_400 = paletteColour("--palette-grey-400");
const GREY_500 = paletteColour("--palette-grey-500");

const meta = {
  title: "Form controls/TextField",
  component: TextField,
  args: { label: "Email" },
  // Figma's sample width; the top padding leaves room for the floated label.
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 400, paddingTop: "var(--space-4)" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TextField>;

export default meta;

type Story = StoryObj<typeof meta>;

// The label sits inside until the field gets focus, then moves above the border.
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const label = canvas.getByText("Email");
    await expect(label).toHaveStyle({ fontSize: "16px" });

    await userEvent.click(canvas.getByRole("textbox", { name: "Email" }));

    await expect(label).toHaveStyle({ fontSize: "12px" });
  },
};

// A value keeps the label above the border without focus.
export const Filled: Story = {
  args: { defaultValue: "ann@example.com" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Email")).toHaveStyle({ fontSize: "12px" });
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveStyle({ color: LIGHT_TEXT });
  },
};

export const FilledDark: Story = {
  // The resting value is #626262 on #2E2E2E, 2.2:1, below WCAG 4.5:1; kept by the user's choice (2026-12-01). Warning only.
  parameters: { a11y: { test: "todo" } },
  args: { defaultValue: "ann@example.com" },
  globals: { theme: "dark" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveStyle({
      color: DARK_RESTING_VALUE,
    });
  },
};

export const WithHelperText: Story = {
  args: { helperText: "We use it to sign you in" },
};

export const Invalid: Story = {
  args: { defaultValue: "ann@", error: "Enter a valid email" },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Email" });
    // The border is on Field's box, the input's parent.
    await expect(input.parentElement).toHaveStyle({ borderTopColor: RED });
    await expect(canvas.getByText("Enter a valid email")).toHaveStyle({ color: RED });
  },
};

export const InvalidEmpty: Story = {
  args: { error: "Email is required" },
};

export const Disabled: Story = {
  args: { defaultValue: "John", disabled: true },
};

// Another employee's profile (Figma frame 20): drawn as disabled, but focusable with the focus border.
export const ReadOnly: Story = {
  args: { label: "First name", defaultValue: "John", readOnly: true },
  // Figma's grey (about 1.2:1) is below WCAG 4.5:1; kept by the user's choice (docs/design-tokens.md). Warning only.
  parameters: { a11y: { test: "todo" } },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("textbox", { name: "First name" });
    await expect(input).toHaveStyle({ color: GREY_400 });
    await expect(input.parentElement).toHaveStyle({ backgroundColor: GREY_300 });
    await expect(canvas.getByText("First name")).toHaveStyle({ color: GREY_500 });

    await userEvent.tab();

    await expect(input).toHaveFocus();
    await expect(input.parentElement).toHaveStyle({ borderTopColor: GREY_500 });
  },
};

export const ReadOnlyDark: Story = {
  args: { label: "First name", defaultValue: "John", readOnly: true },
  parameters: { a11y: { test: "todo" } },
  globals: { theme: "dark" },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "First name" });
    await expect(input).toHaveStyle({ color: GREY_400 });
    await expect(input.parentElement).toHaveStyle({ backgroundColor: GREY_500 });
  },
};
