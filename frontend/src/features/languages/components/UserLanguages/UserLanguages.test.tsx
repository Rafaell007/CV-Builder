import { describe, expect, it } from "vitest";
import {
  act,
  renderWithProviders,
  screen,
  waitFor,
  within,
  type RenderWithProvidersOptions,
} from "@/shared/testing";
import {
  addUserLanguageMock,
  addUserLanguageNetworkErrorMock,
  addUserLanguageRefusedMock,
  removeUserLanguagesMock,
  removeUserLanguagesRefusedMock,
  sampleLanguageOptions,
  sampleUserLanguages,
  languageOptionsMock,
  languageOptionsNetworkErrorMock,
  updateUserLanguageMock,
  updateUserLanguageRefusedMock,
  USER_ID,
  userLanguage,
  userLanguagesMock,
  userLanguagesNetworkErrorMock,
} from "../../userLanguages.mocks";
import { UserLanguages } from "./UserLanguages";

type Mocks = NonNullable<RenderWithProvidersOptions["mocks"]>;

function setup(mocks: Mocks = [userLanguagesMock()], canEdit = true, locale?: "pl") {
  return renderWithProviders(<UserLanguages userId={USER_ID} canEdit={canEdit} />, {
    mocks,
    ...(locale && { locale }),
  });
}

type User = ReturnType<typeof setup>["user"];
type Dialog = ReturnType<typeof within>;

const languagesLoaded = () => screen.findByRole("region", { name: "Current languages" });
const button = (name: string | RegExp) => screen.getByRole("button", { name });

describe("UserLanguages", () => {
  describe("loading the languages", () => {
    it("shows the loading state and keeps the actions disabled until the languages arrive", async () => {
      setup();

      expect(screen.getByRole("status", { name: "Loading languages" })).toBeInTheDocument();
      expect(button("ADD LANGUAGE")).toBeDisabled();
      expect(button("REMOVE LANGUAGES")).toBeDisabled();
      await languagesLoaded();
      expect(button("ADD LANGUAGE")).toBeEnabled();
      expect(button("REMOVE LANGUAGES")).toBeEnabled();
    });

    it("shows the languages with their levels under one heading, in the order of the backend", async () => {
      setup();

      await languagesLoaded();
      expect(screen.getAllByRole("heading", { level: 2 }).map((item) => item.textContent)).toEqual([
        "Current languages",
      ]);
      expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
        "English — B2",
        "German — C1",
        "Polish — Native",
      ]);
    });

    it("shows the empty state, not an error, and keeps ADD LANGUAGE available", async () => {
      setup([userLanguagesMock([])]);

      expect(await screen.findByText("No languages here")).toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(button("ADD LANGUAGE")).toBeEnabled();
      expect(button("REMOVE LANGUAGES")).toBeDisabled();
    });

    it("shows the error state with Retry that repeats the request", async () => {
      const { user } = setup([userLanguagesNetworkErrorMock(), userLanguagesMock()]);

      expect(await screen.findByRole("alert")).toHaveTextContent("Failed to load languages");
      await user.click(button("Retry"));

      await languagesLoaded();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("shows the texts in Polish", async () => {
      setup([userLanguagesMock()], true, "pl");

      expect(await screen.findByRole("region", { name: "Obecne języki" })).toBeInTheDocument();
      expect(button("DODAJ JĘZYK")).toBeEnabled();
      expect(button("USUŃ JĘZYKI")).toBeEnabled();
      expect(button("Polish — Ojczysty")).toBeInTheDocument();
    });
  });

  describe("read-only", () => {
    it("shows the languages without any button", async () => {
      setup([userLanguagesMock()], false);

      await languagesLoaded();
      expect(screen.getByText("German — C1")).toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("shows the empty state without any button", async () => {
      setup([userLanguagesMock([])], false);

      expect(await screen.findByText("No languages here")).toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });
  });

  describe("Add language", () => {
    const french = sampleLanguageOptions[0]!;

    async function openAddModal(...mocks: Mocks) {
      const view = setup([userLanguagesMock(), ...mocks]);
      await languagesLoaded();
      await view.user.click(button("ADD LANGUAGE"));
      const dialog = within(await screen.findByRole("dialog", { name: "Add language" }));
      return { ...view, dialog };
    }

    const languageField = (dialog: Dialog) => dialog.getByRole("combobox", { name: "Language" });

    async function chooseFrench(user: User, dialog: Dialog) {
      const field = languageField(dialog);
      await waitFor(() => expect(field).toBeEnabled());
      await user.click(field);
      await user.click(screen.getByRole("option", { name: "French" }));
    }

    async function chooseC1(user: User, dialog: Dialog) {
      await user.click(dialog.getByRole("combobox", { name: "Language proficiency" }));
      await user.click(screen.getByRole("option", { name: "C1" }));
    }

    it("offers the catalog without the languages the user has", async () => {
      const { user, dialog } = await openAddModal(languageOptionsMock());
      await waitFor(() => expect(languageField(dialog)).toBeEnabled());

      await user.click(languageField(dialog));

      // The catalog also holds German, which the user has.
      expect(screen.getAllByRole("option").map((item) => item.textContent)).toEqual([
        "French",
        "Spanish",
      ]);
    });

    it("offers the seven levels, from the lowest to the highest", async () => {
      const { user, dialog } = await openAddModal(languageOptionsMock());

      await user.click(dialog.getByRole("combobox", { name: "Language proficiency" }));

      expect(screen.getAllByRole("option").map((item) => item.textContent)).toEqual([
        "A1",
        "A2",
        "B1",
        "B2",
        "C1",
        "C2",
        "Native",
      ]);
    });

    it("keeps ADD disabled until both the language and the proficiency are chosen", async () => {
      const { user, dialog } = await openAddModal(languageOptionsMock());
      expect(dialog.getByRole("button", { name: "Add" })).toBeDisabled();

      await chooseFrench(user, dialog);
      expect(dialog.getByRole("button", { name: "Add" })).toBeDisabled();

      await chooseC1(user, dialog);
      expect(dialog.getByRole("button", { name: "Add" })).toBeEnabled();
    });

    it("says under a field that it is required when the user leaves it empty", async () => {
      const { user, dialog } = await openAddModal(languageOptionsMock());
      await waitFor(() => expect(languageField(dialog)).toBeEnabled());
      expect(dialog.queryByText(/is required/)).not.toBeInTheDocument();

      act(() => languageField(dialog).focus());
      await user.tab();
      expect(dialog.getByText("Language is required")).toBeInTheDocument();
      expect(dialog.queryByText("Language proficiency is required")).not.toBeInTheDocument();

      await user.tab();
      expect(dialog.getByText("Language proficiency is required")).toBeInTheDocument();

      await chooseFrench(user, dialog);
      await chooseC1(user, dialog);
      expect(dialog.queryByText(/is required/)).not.toBeInTheDocument();
    });

    it("adds the language, closes the modal and shows the language in the list", async () => {
      const added = userLanguage({
        id: "link-new",
        languageId: french.id,
        name: french.name,
        proficiency: "C1",
      });
      const { user, dialog } = await openAddModal(
        languageOptionsMock(),
        addUserLanguageMock(french, "C1"),
        userLanguagesMock([...sampleUserLanguages, added]),
      );
      await chooseFrench(user, dialog);
      await chooseC1(user, dialog);

      await user.click(dialog.getByRole("button", { name: "Add" }));

      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      expect(await screen.findByRole("button", { name: "French — C1" })).toBeInTheDocument();
      expect(screen.getByText("Language added")).toBeInTheDocument();
    });

    it("says why there is nothing to choose when the user has every language", async () => {
      const { dialog } = await openAddModal(languageOptionsMock([sampleLanguageOptions[1]!]));

      expect(await dialog.findByText("There are no more languages to add.")).toBeInTheDocument();
      expect(languageField(dialog)).toBeDisabled();
    });

    it("shows a failed options request with Retry", async () => {
      const { user, dialog } = await openAddModal(
        languageOptionsNetworkErrorMock(),
        languageOptionsMock(),
      );

      expect(await dialog.findByRole("alert")).toHaveTextContent(
        "Failed to load the languages you can add.",
      );
      await user.click(dialog.getByRole("button", { name: "Retry" }));

      await waitFor(() => expect(languageField(dialog)).toBeEnabled());
    });

    it("shows CONFLICT under the Language field and keeps the values", async () => {
      const { user, dialog } = await openAddModal(
        languageOptionsMock(),
        addUserLanguageRefusedMock(french.id, "C1", "CONFLICT"),
        // After CONFLICT the list loads again.
        userLanguagesMock(),
      );
      await chooseFrench(user, dialog);
      await chooseC1(user, dialog);

      await user.click(dialog.getByRole("button", { name: "Add" }));

      expect(await dialog.findByText("This language is already in the list")).toBeInTheDocument();
      expect(languageField(dialog)).toHaveTextContent("French");
    });

    it.each([
      [
        "the user has it already",
        "CONFLICT",
        "This language is already in the list",
        userLanguagesMock([
          ...sampleUserLanguages,
          userLanguage({
            id: "link-new",
            languageId: french.id,
            name: french.name,
            proficiency: "C1",
          }),
        ]),
      ],
      [
        "it left the catalog",
        "BAD_USER_INPUT",
        "This language is not in the catalog any more",
        languageOptionsMock(sampleLanguageOptions.slice(1)),
      ],
    ])(
      "keeps the name of a refused language in the field, but not as a choice: %s",
      async (_reason, code, message, reload) => {
        const { user, dialog } = await openAddModal(
          languageOptionsMock(),
          addUserLanguageRefusedMock(french.id, "C1", code),
          reload,
        );
        await chooseFrench(user, dialog);
        await chooseC1(user, dialog);

        await user.click(dialog.getByRole("button", { name: "Add" }));

        // Add is disabled while the request runs too, so wait for the refusal before the reload.
        expect(await dialog.findByText(message)).toBeInTheDocument();
        await waitFor(() => expect(dialog.getByRole("button", { name: "Add" })).toBeDisabled());
        await waitFor(() => expect(languageField(dialog)).toBeEnabled());
        expect(languageField(dialog)).toHaveTextContent("French");
        await user.click(languageField(dialog));
        expect(screen.getByRole("option", { name: "French" })).toHaveAttribute(
          "aria-disabled",
          "true",
        );

        await user.click(screen.getByRole("option", { name: "Spanish" }));
        expect(languageField(dialog)).toHaveTextContent("Spanish");
        expect(dialog.getByRole("button", { name: "Add" })).toBeEnabled();
      },
    );

    it("says that the email is not verified", async () => {
      const { user, dialog } = await openAddModal(
        languageOptionsMock(),
        addUserLanguageRefusedMock(french.id, "C1", "FORBIDDEN", "EMAIL_NOT_VERIFIED"),
      );
      await chooseFrench(user, dialog);
      await chooseC1(user, dialog);

      await user.click(dialog.getByRole("button", { name: "Add" }));

      expect(await dialog.findByRole("alert")).toHaveTextContent(
        "Verify your email to change languages.",
      );
    });

    it("shows a failed request in the modal and keeps the values", async () => {
      const { user, dialog } = await openAddModal(
        languageOptionsMock(),
        addUserLanguageNetworkErrorMock(french.id, "C1"),
      );
      await chooseFrench(user, dialog);
      await chooseC1(user, dialog);

      await user.click(dialog.getByRole("button", { name: "Add" }));

      expect(await dialog.findByRole("alert")).toHaveTextContent("Something went wrong");
      expect(languageField(dialog)).toHaveTextContent("French");
      expect(dialog.getByRole("combobox", { name: "Language proficiency" })).toHaveTextContent(
        "C1",
      );
    });

    it("starts empty again after CANCEL", async () => {
      const { user, dialog } = await openAddModal(languageOptionsMock(), languageOptionsMock());
      await chooseFrench(user, dialog);

      await user.click(dialog.getByRole("button", { name: "Cancel" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await user.click(button("ADD LANGUAGE"));

      const reopened = within(await screen.findByRole("dialog", { name: "Add language" }));
      await waitFor(() => expect(languageField(reopened)).toBeEnabled());
      expect(languageField(reopened)).not.toHaveTextContent("French");
    });
  });

  describe("Update language", () => {
    const german = sampleUserLanguages[1]!;

    async function openUpdateModal(...mocks: Mocks) {
      const view = setup([userLanguagesMock(), ...mocks]);
      await languagesLoaded();
      await view.user.click(button(/German/));
      const dialog = within(await screen.findByRole("dialog", { name: "Update language" }));
      return {
        ...view,
        dialog,
        proficiency: dialog.getByRole("combobox", { name: "Language proficiency" }),
      };
    }

    it("shows the current values, with the Language field and UPDATE disabled", async () => {
      const { dialog, proficiency } = await openUpdateModal();

      const language = dialog.getByRole("combobox", { name: "Language" });
      expect(language).toBeDisabled();
      expect(language).toHaveTextContent("German");
      expect(proficiency).toHaveTextContent("C1");
      expect(dialog.getByRole("button", { name: "Update" })).toBeDisabled();
    });

    it("enables UPDATE only for another proficiency", async () => {
      const { user, dialog, proficiency } = await openUpdateModal();

      await user.click(proficiency);
      await user.click(screen.getByRole("option", { name: "C2" }));
      expect(dialog.getByRole("button", { name: "Update" })).toBeEnabled();

      await user.click(proficiency);
      await user.click(screen.getByRole("option", { name: "C1" }));
      expect(dialog.getByRole("button", { name: "Update" })).toBeDisabled();
    });

    it("updates the proficiency and shows it in the list", async () => {
      const { user, dialog, proficiency } = await openUpdateModal(
        updateUserLanguageMock(german, "C2"),
      );
      await user.click(proficiency);
      await user.click(screen.getByRole("option", { name: "C2" }));

      await user.click(dialog.getByRole("button", { name: "Update" }));

      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      expect(await screen.findByRole("button", { name: "German — C2" })).toBeInTheDocument();
    });

    it("disables UPDATE when the language is not in the list any more", async () => {
      const { user, dialog, proficiency } = await openUpdateModal(
        updateUserLanguageRefusedMock(german.id, "C2", "NOT_FOUND"),
        userLanguagesMock(sampleUserLanguages.filter((language) => language.id !== german.id)),
      );
      await user.click(proficiency);
      await user.click(screen.getByRole("option", { name: "C2" }));

      await user.click(dialog.getByRole("button", { name: "Update" }));

      expect(await dialog.findByRole("alert")).toHaveTextContent("not in the list any more");
      await waitFor(() => expect(dialog.getByRole("button", { name: "Update" })).toBeDisabled());
    });

    it("keeps the chosen proficiency and the old list when the backend refuses", async () => {
      const { user, dialog, proficiency } = await openUpdateModal(
        updateUserLanguageRefusedMock(german.id, "C2", "FORBIDDEN"),
        // FORBIDDEN loads the list again.
        userLanguagesMock(),
      );
      await user.click(proficiency);
      await user.click(screen.getByRole("option", { name: "C2" }));

      await user.click(dialog.getByRole("button", { name: "Update" }));

      expect(await dialog.findByRole("alert")).toHaveTextContent(
        "You cannot change this language. It may have been removed from the list.",
      );
      expect(proficiency).toHaveTextContent("C2");
      // The open modal hides the page from the accessibility tree, so the list is read with `hidden`.
      expect(screen.getByRole("button", { name: "German — C1", hidden: true })).toBeInTheDocument();
    });
  });

  describe("Remove languages", () => {
    const ids = ["link-1", "link-3"];

    async function enterSelectionMode(...mocks: Mocks) {
      const view = setup([userLanguagesMock(), ...mocks]);
      await languagesLoaded();
      await view.user.click(button("REMOVE LANGUAGES"));
      return view;
    }

    async function chooseTwo(user: User) {
      await user.click(button(/English/));
      await user.click(button(/Polish/));
    }

    async function askToRemove(user: User) {
      await chooseTwo(user);
      await user.click(button("Remove 2"));
      return within(await screen.findByRole("alertdialog", { name: "Remove languages" }));
    }

    it("starts with REMOVE disabled and replaces the actions", async () => {
      await enterSelectionMode();

      expect(button("Remove")).toBeDisabled();
      expect(button("Cancel")).toHaveFocus();
      expect(screen.queryByRole("button", { name: "ADD LANGUAGE" })).not.toBeInTheDocument();
    });

    it("chooses a language instead of opening the Update modal, and counts the choice", async () => {
      const { user } = await enterSelectionMode();

      await chooseTwo(user);
      expect(button("Remove 2")).toBeEnabled();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

      await user.click(button(/Polish/));
      expect(button("Remove 1")).toBeEnabled();
    });

    it.each([
      ["CANCEL", (user: User) => user.click(button("Cancel"))],
      ["Escape", (user: User) => user.keyboard("{Escape}")],
    ])("leaves the mode with %s and clears the choice", async (_name, leave) => {
      const { user } = await enterSelectionMode();
      await chooseTwo(user);

      await leave(user);
      expect(button("REMOVE LANGUAGES")).toHaveFocus();
      await user.click(button("REMOVE LANGUAGES"));

      expect(button("Remove")).toBeDisabled();
    });

    it("keeps the choice when the confirmation is cancelled", async () => {
      const { user } = await enterSelectionMode();
      const dialog = await askToRemove(user);
      expect(screen.getByRole("alertdialog")).toHaveTextContent(
        "Are you sure you want to remove 2 languages?",
      );
      // Only the count is bold.
      expect(dialog.getByText("2 languages").tagName).toBe("STRONG");

      await user.click(dialog.getByRole("button", { name: "Cancel" }));

      await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
      expect(button("Remove 2")).toBeInTheDocument();
    });

    it("removes the chosen languages, then leaves the mode", async () => {
      const { user } = await enterSelectionMode(
        removeUserLanguagesMock(ids),
        userLanguagesMock(sampleUserLanguages.slice(1, 2)),
      );
      const dialog = await askToRemove(user);

      await user.click(dialog.getByRole("button", { name: "Confirm" }));

      await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
      expect(await screen.findByRole("button", { name: "ADD LANGUAGE" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /English/ })).not.toBeInTheDocument();
      expect(button(/German/)).toBeInTheDocument();
      await waitFor(() => expect(button("REMOVE LANGUAGES")).toHaveFocus());
    });

    it("moves the focus to ADD LANGUAGE when the last languages are removed", async () => {
      // The ids go out in the order they were chosen.
      const all = [...ids, "link-2"];
      const { user } = await enterSelectionMode(
        removeUserLanguagesMock(all),
        userLanguagesMock([]),
      );
      await chooseTwo(user);
      await user.click(button(/German/));
      await user.click(button("Remove 3"));
      const dialog = within(await screen.findByRole("alertdialog", { name: "Remove languages" }));

      await user.click(dialog.getByRole("button", { name: "Confirm" }));

      expect(await screen.findByText("No languages here")).toBeInTheDocument();
      await waitFor(() => expect(button("ADD LANGUAGE")).toHaveFocus());
    });

    it("keeps the languages and the choice when the backend refuses", async () => {
      const { user } = await enterSelectionMode(removeUserLanguagesRefusedMock(ids, "FORBIDDEN"));
      const dialog = await askToRemove(user);

      await user.click(dialog.getByRole("button", { name: "Confirm" }));

      expect(await screen.findByText("Could not remove the languages")).toBeInTheDocument();
      await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
      expect(button(/English/)).toBeInTheDocument();
      expect(button("Remove 2")).toBeInTheDocument();
    });
  });
});
