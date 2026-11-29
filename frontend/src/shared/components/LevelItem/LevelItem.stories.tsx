import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";
import { LevelGroup } from "../LevelGroup";
import { LevelItem, type LevelItemProps } from "./LevelItem";

const meta = {
  title: "Shared/LevelItem",
  component: LevelItem,
  args: {
    percent: 60,
    tone: "success",
    selecting: false,
    selected: false,
    onPress: fn(),
    children: "TypeScript — Intermediate",
  },
} satisfies Meta<typeof LevelItem>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "TypeScript — Intermediate" }));
    await expect(args.onPress).toHaveBeenCalledOnce();
  },
};

export const ReadOnly: Story = {
  render: (args) => <LevelItem {...args} onPress={undefined} />,
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).not.toBeInTheDocument();
  },
};

export const Chosen: Story = {
  args: { selecting: true, selected: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { pressed: true })).toBeVisible();
  },
};

const levels: Array<Pick<LevelItemProps, "percent" | "tone">> = [
  { percent: 20, tone: "neutral" },
  { percent: 40, tone: "info" },
  { percent: 60, tone: "success" },
  { percent: 80, tone: "warning" },
  { percent: 100, tone: "error" },
];

// Every colour of the bar, laid out by LevelGroup.
export const InGroup: Story = {
  render: (args) => (
    <LevelGroup title="Programming languages">
      {levels.map((level) => (
        <li key={level.tone}>
          <LevelItem {...args} {...level}>
            {level.tone}
          </LevelItem>
        </li>
      ))}
    </LevelGroup>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("region", { name: "Programming languages" })).toBeVisible();
  },
};

export const InGroupDark: Story = { ...InGroup, globals: { theme: "dark" } };
