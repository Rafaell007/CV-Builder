import type { MockLink } from "@apollo/client/testing";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import {
  skillOptionsMock,
  USER_ID,
  userSkillsMock,
  userSkillsNetworkErrorMock,
} from "../../userSkills.mocks";
import { UserSkills } from "./UserSkills";

const desktop = { viewport: { value: "desktop", isRotated: false } };
const tablet = { viewport: { value: "tablet", isRotated: false } };

// A request that never answers, so the story stays in the loading state.
const NEVER = 2 ** 31 - 1;

/** A mock that answers every request, so a story can be replayed and a play function can open a modal twice. */
const always = (mock: MockLink.MockedResponse): MockLink.MockedResponse => ({
  ...mock,
  maxUsageCount: Number.POSITIVE_INFINITY,
});

const listAndOptions = [always(userSkillsMock()), always(skillOptionsMock())];

const body = within(document.body);

// The actions are disabled until the skills arrive, so a story waits for the list before it presses anything.
const listShown = (canvas: ReturnType<typeof within>) =>
  canvas.findByRole("region", { name: "Programming languages" });

const meta = {
  title: "Features/Skills/UserSkills",
  component: UserSkills,
  args: { userId: USER_ID, canEdit: true },
  // Full width, as the block fills the main area of the Skills page and of the Skills tab.
  parameters: { layout: "fullscreen" },
  globals: desktop,
} satisfies Meta<typeof UserSkills>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The skills grouped by category on a 1440px desktop screen, with the mastery bars. */
export const Desktop: Story = {
  parameters: { apollo: { mocks: listAndOptions } },
  play: async ({ canvas }) => {
    await expect(await listShown(canvas)).toBeVisible();
    await expect(canvas.getByRole("region", { name: "Frontend" })).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "JavaScript Mastery: Expert" }),
    ).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "ADD SKILL" })).toBeEnabled();
  },
};

/** The same list on a 768px tablet screen: two columns of skills and 48px high buttons. */
export const Tablet: Story = {
  globals: tablet,
  parameters: { apollo: { mocks: listAndOptions } },
  play: async ({ canvas }) => {
    await expect(await listShown(canvas)).toBeVisible();
  },
};

/** The skills of another user, seen by an employee: plain items and no buttons. */
export const ReadOnly: Story = {
  args: { canEdit: false },
  parameters: { apollo: { mocks: listAndOptions } },
  play: async ({ canvas }) => {
    await listShown(canvas);
    await expect(canvas.getByText("TypeScript")).toBeVisible();
    await expect(canvas.queryByRole("button")).not.toBeInTheDocument();
  },
};

/** The skills load: the skeleton shows, and the actions are disabled. */
export const Loading: Story = {
  parameters: { apollo: { mocks: [{ ...userSkillsMock(), delay: NEVER }] } },
  play: async ({ canvas }) => {
    const skeleton = await canvas.findByRole("status", { name: "Loading skills" });
    // The skeleton fades in, so it is not visible until the fade ends.
    await waitFor(() => expect(skeleton).toBeVisible());
    await expect(canvas.getByRole("button", { name: "ADD SKILL" })).toBeDisabled();
  },
};

/** A user without skills: not an error, and ADD SKILL stays available. */
export const Empty: Story = {
  parameters: { apollo: { mocks: [always(userSkillsMock([])), always(skillOptionsMock())] } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("No skills added yet")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "ADD SKILL" })).toBeEnabled();
    await expect(canvas.getByRole("button", { name: "REMOVE SKILLS" })).toBeDisabled();
  },
};

/** A network or server error: the message with Retry. */
export const LoadFailed: Story = {
  parameters: { apollo: { mocks: [always(userSkillsNetworkErrorMock())] } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Failed to load skills")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Retry" })).toBeVisible();
  },
};

/** REMOVE SKILLS starts the selection mode: two skills are chosen, DELETE shows the count. */
export const SelectionMode: Story = {
  parameters: { apollo: { mocks: listAndOptions } },
  play: async ({ canvas }) => {
    await listShown(canvas);
    await userEvent.click(canvas.getByRole("button", { name: "REMOVE SKILLS" }));
    await userEvent.click(canvas.getByRole("button", { name: /JavaScript/ }));
    await userEvent.click(canvas.getByRole("button", { name: /React/ }));

    await expect(canvas.getByRole("button", { name: "Delete 2" })).toBeEnabled();
    await expect(canvas.getByRole("button", { name: /JavaScript/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  },
};

/** The Add skill modal: the catalog without the skills the user has; ADD waits for the skill and the mastery. */
export const AddSkillModal: Story = {
  parameters: { apollo: { mocks: listAndOptions } },
  play: async ({ canvas }) => {
    await listShown(canvas);
    await userEvent.click(canvas.getByRole("button", { name: "ADD SKILL" }));

    const dialog = within(await body.findByRole("dialog", { name: "Add skill" }));
    const field = dialog.getByRole("combobox", { name: "Skill" });
    await waitFor(() => expect(field).toBeEnabled());
    await userEvent.click(field);
    await userEvent.click(await body.findByRole("option", { name: "Docker" }));
    await expect(dialog.getByRole("button", { name: "Add" })).toBeDisabled();
    await userEvent.click(dialog.getByRole("combobox", { name: "Skill mastery" }));
    await userEvent.click(await body.findByRole("option", { name: "Expert" }));
    await expect(dialog.getByRole("button", { name: "Add" })).toBeEnabled();
  },
};

/** The Update skill modal: the Skill field is disabled, and UPDATE waits for another mastery. */
export const UpdateSkillModal: Story = {
  parameters: { apollo: { mocks: listAndOptions } },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: /TypeScript/ }));

    const dialog = within(await body.findByRole("dialog", { name: "Update skill" }));
    await expect(dialog.getByRole("combobox", { name: "Skill" })).toBeDisabled();
    await expect(dialog.getByRole("combobox", { name: "Skill mastery" })).toHaveTextContent(
      "Advanced",
    );
    await expect(dialog.getByRole("button", { name: "Update" })).toBeDisabled();
  },
};

/** The confirmation with the number of chosen skills. */
export const RemoveSkillsModal: Story = {
  parameters: { apollo: { mocks: listAndOptions } },
  play: async ({ canvas }) => {
    await listShown(canvas);
    await userEvent.click(canvas.getByRole("button", { name: "REMOVE SKILLS" }));
    await userEvent.click(canvas.getByRole("button", { name: /JavaScript/ }));
    await userEvent.click(canvas.getByRole("button", { name: /TypeScript/ }));
    await userEvent.click(canvas.getByRole("button", { name: "Delete 2" }));

    const dialog = await body.findByRole("alertdialog", { name: "Remove skills" });
    await expect(dialog).toHaveTextContent("Are you sure you want to remove 2 skills?");
  },
};

export const Polish: Story = {
  globals: { ...desktop, locale: "pl" },
  parameters: { apollo: { mocks: listAndOptions } },
  play: async ({ canvas }) => {
    await listShown(canvas);
    await expect(canvas.getByRole("button", { name: "DODAJ UMIEJĘTNOŚĆ" })).toBeEnabled();
    await expect(canvas.getByRole("button", { name: "USUŃ UMIEJĘTNOŚCI" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "JavaScript Poziom: Ekspert" })).toBeVisible();
  },
};
