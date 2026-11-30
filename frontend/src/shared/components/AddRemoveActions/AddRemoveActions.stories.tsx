import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";
import { AddRemoveActions } from "./AddRemoveActions";

const meta = {
  title: "Shared/AddRemoveActions",
  component: AddRemoveActions,
  args: {
    addLabel: "Add skill",
    removeLabel: "Remove skills",
    onAdd: fn(),
    onRemove: fn(),
    addDisabled: false,
    removeDisabled: false,
    addRef: null,
    removeRef: null,
  },
} satisfies Meta<typeof AddRemoveActions>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add skill" }));
    await expect(args.onAdd).toHaveBeenCalledOnce();
  },
};

export const NothingToRemove: Story = {
  args: { removeDisabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Remove skills" })).toBeDisabled();
  },
};
