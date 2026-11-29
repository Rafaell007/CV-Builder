import type { MockLink } from "@apollo/client/testing";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { PROFICIENCY_LEVELS } from "../../languages.constants";
import {
  languageOptionsMock,
  USER_ID,
  userLanguage,
  userLanguagesMock,
  userLanguagesNetworkErrorMock,
} from "../../userLanguages.mocks";
import { UserLanguages } from "./UserLanguages";

const desktop = { viewport: { value: "desktop", isRotated: false } };
const tablet = { viewport: { value: "tablet", isRotated: false } };

// A request that never answers, so the story stays in the loading state.
const NEVER = 2 ** 31 - 1;

/** A mock that answers every request, so a story can be replayed and a play function can open a modal twice. */
const always = (mock: MockLink.MockedResponse): MockLink.MockedResponse => ({
  ...mock,
  maxUsageCount: Number.POSITIVE_INFINITY,
});

const listAndOptions = [always(userLanguagesMock()), always(languageOptionsMock())];

// One language per level, from A1 to Native: every fill and colour of the bar.
const levelNames = ["Czech", "Danish", "Dutch", "English", "German", "Italian", "Polish"];
const everyLevel = [
  always(
    userLanguagesMock(
      PROFICIENCY_LEVELS.map(({ level }, index) =>
        userLanguage({
          id: `link-${index}`,
          languageId: `language-${index}`,
          name: levelNames[index] ?? level,
          proficiency: level,
        }),
      ),
    ),
  ),
  always(languageOptionsMock()),
];

const body = within(document.body);

// The actions are disabled until the languages arrive, so a story waits for the list before it presses anything.
const listShown = (canvas: ReturnType<typeof within>) =>
  canvas.findByRole("region", { name: "Current languages" });

const meta = {
  title: "Features/Languages/UserLanguages",
  component: UserLanguages,
  args: { userId: USER_ID, canEdit: true },
  // Full width, as the block fills the main area of the Languages page and of the Languages tab.
  parameters: { layout: "fullscreen" },
  globals: desktop,
} satisfies Meta<typeof UserLanguages>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The languages on a 1440px desktop screen, one for each level. */
export const Desktop: Story = {
  parameters: { apollo: { mocks: everyLevel } },
  play: async ({ canvas }) => {
    await expect(await listShown(canvas)).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Czech — A1" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Polish — Native" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "ADD LANGUAGE" })).toBeEnabled();
  },
};

/** The same list on a 768px tablet screen: two columns of languages and 48px high buttons. */
export const Tablet: Story = {
  globals: tablet,
  parameters: { apollo: { mocks: everyLevel } },
  play: async ({ canvas }) => {
    await expect(await listShown(canvas)).toBeVisible();
  },
};

/** The languages of another user, seen by an employee: plain items with their levels and no buttons. */
export const ReadOnly: Story = {
  args: { canEdit: false },
  parameters: { apollo: { mocks: listAndOptions } },
  play: async ({ canvas }) => {
    await listShown(canvas);
    await expect(canvas.getByText("German — C1")).toBeVisible();
    await expect(canvas.queryByRole("button")).not.toBeInTheDocument();
  },
};

/** The languages load: the skeleton shows, and the actions are disabled. */
export const Loading: Story = {
  parameters: { apollo: { mocks: [{ ...userLanguagesMock(), delay: NEVER }] } },
  play: async ({ canvas }) => {
    const skeleton = await canvas.findByRole("status", { name: "Loading languages" });
    // The skeleton fades in, so it is not visible until the fade ends.
    await waitFor(() => expect(skeleton).toBeVisible());
    await expect(canvas.getByRole("button", { name: "ADD LANGUAGE" })).toBeDisabled();
  },
};

/** A user without languages: not an error, and ADD LANGUAGE stays available. */
export const Empty: Story = {
  parameters: { apollo: { mocks: [always(userLanguagesMock([])), always(languageOptionsMock())] } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("No languages here")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "ADD LANGUAGE" })).toBeEnabled();
    await expect(canvas.getByRole("button", { name: "REMOVE LANGUAGES" })).toBeDisabled();
  },
};

/** A network or server error: the message with Retry. */
export const LoadFailed: Story = {
  parameters: { apollo: { mocks: [always(userLanguagesNetworkErrorMock())] } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Failed to load languages")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Retry" })).toBeVisible();
  },
};

/** REMOVE LANGUAGES starts the selection mode: two languages are chosen, REMOVE shows the count. */
export const SelectionMode: Story = {
  parameters: { apollo: { mocks: listAndOptions } },
  play: async ({ canvas }) => {
    await listShown(canvas);
    await userEvent.click(canvas.getByRole("button", { name: "REMOVE LANGUAGES" }));
    await userEvent.click(canvas.getByRole("button", { name: /English/ }));
    await userEvent.click(canvas.getByRole("button", { name: /Polish/ }));

    await expect(canvas.getByRole("button", { name: "Remove 2" })).toBeEnabled();
    await expect(canvas.getByRole("button", { name: /English/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  },
};

/** The Add language modal: the catalog without the languages the user has; ADD waits for both fields. */
export const AddLanguageModal: Story = {
  parameters: { apollo: { mocks: listAndOptions } },
  play: async ({ canvas }) => {
    await listShown(canvas);
    await userEvent.click(canvas.getByRole("button", { name: "ADD LANGUAGE" }));

    const dialog = within(await body.findByRole("dialog", { name: "Add language" }));
    const field = dialog.getByRole("combobox", { name: "Language" });
    await waitFor(() => expect(field).toBeEnabled());
    await userEvent.click(field);
    await userEvent.click(await body.findByRole("option", { name: "French" }));
    await expect(dialog.getByRole("button", { name: "Add" })).toBeDisabled();
    await userEvent.click(dialog.getByRole("combobox", { name: "Language proficiency" }));
    await userEvent.click(await body.findByRole("option", { name: "C1" }));
    await expect(dialog.getByRole("button", { name: "Add" })).toBeEnabled();
  },
};

/** The Update language modal: the Language field is disabled, and UPDATE waits for another proficiency. */
export const UpdateLanguageModal: Story = {
  parameters: { apollo: { mocks: listAndOptions } },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: /German/ }));

    const dialog = within(await body.findByRole("dialog", { name: "Update language" }));
    await expect(dialog.getByRole("combobox", { name: "Language" })).toBeDisabled();
    await expect(dialog.getByRole("combobox", { name: "Language proficiency" })).toHaveTextContent(
      "C1",
    );
    await expect(dialog.getByRole("button", { name: "Update" })).toBeDisabled();
  },
};

/** The confirmation with the number of chosen languages. */
export const RemoveLanguagesModal: Story = {
  parameters: { apollo: { mocks: listAndOptions } },
  play: async ({ canvas }) => {
    await listShown(canvas);
    await userEvent.click(canvas.getByRole("button", { name: "REMOVE LANGUAGES" }));
    await userEvent.click(canvas.getByRole("button", { name: /English/ }));
    await userEvent.click(canvas.getByRole("button", { name: /German/ }));
    await userEvent.click(canvas.getByRole("button", { name: "Remove 2" }));

    const dialog = await body.findByRole("alertdialog", { name: "Remove languages" });
    await expect(dialog).toHaveTextContent("Are you sure you want to remove 2 languages?");
  },
};

export const Polish: Story = {
  globals: { ...desktop, locale: "pl" },
  parameters: { apollo: { mocks: listAndOptions } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("region", { name: "Obecne języki" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "DODAJ JĘZYK" })).toBeEnabled();
    await expect(canvas.getByRole("button", { name: "USUŃ JĘZYKI" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Polish — Ojczysty" })).toBeVisible();
  },
};
