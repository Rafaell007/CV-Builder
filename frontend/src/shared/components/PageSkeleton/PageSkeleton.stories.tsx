import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { PageSkeleton } from "./PageSkeleton";

const meta = {
  title: "Shared/PageSkeleton",
  component: PageSkeleton,
  args: { label: "Loading" },
  // The page has 24 left and 26 right padding next to the sidebar (AppShell).
  decorators: [
    (Story) => (
      <div style={{ padding: "0 26px 0 24px" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PageSkeleton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  },
};

export const FewRows: Story = { args: { rows: 4 } };
