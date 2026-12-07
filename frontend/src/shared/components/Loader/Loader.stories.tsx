import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { Loader } from "./Loader";

const meta = {
  title: "Shared/Loader",
  component: Loader,
  args: { label: "Loading" },
} satisfies Meta<typeof Loader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  },
};

/** The loader as the app shows it: on the overlay of the modals. */
export const OnOverlay: Story = {
  decorators: [
    (Story) => (
      <div
        style={{
          display: "grid",
          placeItems: "center",
          padding: 48,
          background: "var(--color-overlay)",
        }}
      >
        <Story />
      </div>
    ),
  ],
};
