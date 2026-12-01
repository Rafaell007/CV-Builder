import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { paletteColour } from "../../testing";
import { Button } from "../Button";
import type { ToastVariant } from "./Toast.types";
import { ToastPlacement } from "./ToastPlacement";
import { useToast } from "./useToast";

const VARIANTS: readonly ToastVariant[] = ["success", "error", "warning", "info"];

// Placeholder texts; callers pass translated ones. withAppProviders (like the app layout) renders the ToastProvider.
function ToastDemo() {
  const toast = useToast();
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-4)" }}>
      {VARIANTS.map((variant) => (
        <Button
          key={variant}
          variant="secondary"
          onClick={() =>
            toast[variant]({ title: `Title ${variant}`, description: `Text ${variant}` })
          }
        >
          Show {variant}
        </Button>
      ))}
    </div>
  );
}

const meta = {
  title: "Shared/Toast",
  component: ToastDemo,
} satisfies Meta<typeof ToastDemo>;

export default meta;

type Story = StoryObj<typeof meta>;

const body = within(document.body);

// The list inside the region is the fixed element that holds the position
function toastList() {
  return toastArea().querySelector("ol")!;
}

function toastArea() {
  return body.getByRole("region", { name: "Notifications (F8)" });
}

async function show(variant: ToastVariant) {
  await userEvent.click(body.getByRole("button", { name: `Show ${variant}` }));
  return within(toastArea()).findByText(`Title ${variant}`);
}

// Colours: docs/design-tokens.md › Notification; text from "Toast text contrast" (both themes alike)
async function expectColours(variant: ToastVariant, background: string, color: string) {
  const title = await show(variant);
  const toast = title.closest("li");
  await expect(toast).toHaveStyle({ backgroundColor: background, color });
}

// Default: bottom-right, 24px from the edges
export const BottomRight: Story = {
  play: async () => {
    await show("success");
    const area = toastList().getBoundingClientRect();
    await expect(Math.round(document.documentElement.clientWidth - area.right)).toBe(24);
    await expect(Math.round(document.documentElement.clientHeight - area.bottom)).toBe(24);
  },
};

// A page with ToastPlacement (the employee Profile tab, Figma USER PROFILE): top-right, 20px from the edges
export const TopRight: Story = {
  render: () => (
    <>
      <ToastPlacement placement="top-right" />
      <ToastDemo />
    </>
  ),
  play: async () => {
    await show("success");
    const area = toastList().getBoundingClientRect();
    await expect(Math.round(document.documentElement.clientWidth - area.right)).toBe(20);
    await expect(Math.round(area.top)).toBe(20);
  },
};

export const Variants: Story = {
  play: async () => {
    await expectColours(
      "success",
      paletteColour("--palette-green"),
      paletteColour("--palette-grey-700"),
    );
    await expectColours(
      "error",
      paletteColour("--palette-red"),
      paletteColour("--palette-grey-100"),
    );
    await expectColours(
      "warning",
      paletteColour("--palette-yellow"),
      paletteColour("--palette-grey-700"),
    );
  },
};

export const Dark: Story = {
  globals: { theme: "dark" },
  play: async () => {
    await expectColours(
      "info",
      paletteColour("--palette-blue"),
      paletteColour("--palette-grey-700"),
    );
    await expectColours(
      "error",
      paletteColour("--palette-red"),
      paletteColour("--palette-grey-100"),
    );
  },
};

export const AtMostThree: Story = {
  play: async () => {
    for (const variant of VARIANTS) await show(variant);

    await waitFor(() => expect(within(toastArea()).getAllByRole("listitem")).toHaveLength(3));
    await expect(within(toastArea()).queryByText("Title success")).not.toBeInTheDocument();
  },
};

export const ClosesWithButton: Story = {
  play: async () => {
    const title = await show("info");
    const toast = title.closest("li");
    if (!toast) throw new Error("toast not found");

    await userEvent.click(within(toast).getByRole("button", { name: "Close notification" }));

    // Removed after the exit animation
    await waitFor(() => expect(toast).not.toBeInTheDocument());
  },
};
