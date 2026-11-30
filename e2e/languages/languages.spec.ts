import { expect, test, type Page } from "@playwright/test";
import { createCvs } from "../support/cvs";
import { waitForHydration } from "../support/hydration";
import { ADMIN_EMAIL, signIn } from "../support/signIn";
import { signUp } from "../support/signUp";
import {
  addButton,
  addDialog,
  addUserLanguagesByName,
  chooseLanguage,
  languageButton,
  languageField,
  languageText,
  openAddModal,
  proficiencyField,
  recordUserLanguagesRequests,
  removeButton,
  removeDialog,
  removeSelectedButton,
  submitAdd,
  submitUpdate,
  updateDialog,
} from "../support/userLanguages";
import { createUser, deleteUsersByName, testUserEmail, type TestUser } from "../support/users";

// The Languages page of the signed-in user (/languages, KAN-110). The tests make their own employee (the languages of
// the seeded users stay unchanged for other specs) with this last name, so `afterEach` can remove it, with its
// languages and CVs. One word, not part of another spec's prefix.
const PREFIX = "E2EOwnLanguages";

const alpha: TestUser = { firstName: "Alpha", lastName: PREFIX };

const cancelButton = (page: Page) => page.getByRole("button", { name: "Cancel", exact: true });

const mainLink = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name });

async function open(page: Page) {
  await page.goto("/en/languages");
  await expect(addButton(page)).toBeEnabled();
  // The list comes with the server HTML (PLAN D6); wait for React before the test clicks.
  await waitForHydration(addButton(page));
}

test.describe("Languages page", () => {
  let alphaId: string;

  test.beforeEach(async ({ context }) => {
    await signIn(context, ADMIN_EMAIL);
    alphaId = await createUser(context, alpha);
    await signIn(context, testUserEmail(alpha));
  });

  test.afterEach(async ({ context }) => {
    await signIn(context, ADMIN_EMAIL);
    await deleteUsersByName(context, PREFIX);
  });

  test("shows the title, the empty state and REMOVE LANGUAGES disabled", async ({ page }) => {
    await open(page);

    await expect(page.getByRole("navigation", { name: "Breadcrumbs" })).toContainText("Languages");
    await expect(page.getByText("No languages here")).toBeVisible();
    await expect(removeButton(page)).toBeDisabled();
  });

  test("the server HTML already holds the languages, and the browser does not ask again (PLAN D6)", async ({
    context,
    page,
  }) => {
    await addUserLanguagesByName(context, alphaId, [["English", "C1"]]);

    // The rendered text, not the data for the Apollo cache: only the list writes the name and the level together.
    const html = await (await context.request.get("/en/languages")).text();
    expect(html).toContain(languageText("English", "C1"));

    const requests = recordUserLanguagesRequests(page);
    await open(page);
    await expect(languageButton(page, "English", "C1")).toBeVisible();
    expect(requests).toEqual([]);
  });

  test("ADD waits for both fields, adds languages and keeps them after a reload", async ({
    page,
  }) => {
    await open(page);
    await openAddModal(page);
    await expect(submitAdd(page)).toBeDisabled();

    await languageField(page).click();
    await page.getByRole("option", { name: "Polish", exact: true }).click();
    await expect(submitAdd(page)).toBeDisabled();
    await proficiencyField(page).click();
    await expect(page.getByRole("option")).toHaveText([
      "A1",
      "A2",
      "B1",
      "B2",
      "C1",
      "C2",
      "Native",
    ]);
    await page.getByRole("option", { name: "Native", exact: true }).click();
    await submitAdd(page).click();

    await expect(page.getByText("Language added", { exact: true })).toBeVisible();
    await expect(addDialog(page)).toBeHidden();
    await openAddModal(page);
    await chooseLanguage(page, "English", "B2");
    await submitAdd(page).click();
    await expect(addDialog(page)).toBeHidden();

    await page.reload();
    // The order of the backend: by name.
    await expect(
      page.getByRole("region", { name: "Current languages" }).getByRole("button"),
    ).toHaveText([languageText("English", "B2"), languageText("Polish", "Native")]);
    // A language that the user has is not offered again.
    await waitForHydration(addButton(page));
    await openAddModal(page);
    await languageField(page).click();
    await expect(page.getByRole("option", { name: "German", exact: true })).toBeVisible();
    await expect(page.getByRole("option", { name: "English", exact: true })).toBeHidden();
  });

  test("changes the proficiency of a language, and keeps the change after a reload", async ({
    context,
    page,
  }) => {
    await addUserLanguagesByName(context, alphaId, [["English", "C1"]]);
    await open(page);

    await languageButton(page, "English", "C1").click();
    await expect(
      updateDialog(page).getByRole("combobox", { name: "Language", exact: true }),
    ).toBeDisabled();
    await expect(submitUpdate(page)).toBeDisabled();
    await proficiencyField(page).click();
    await page.getByRole("option", { name: "C2", exact: true }).click();
    await submitUpdate(page).click();

    await expect(page.getByText("Language updated", { exact: true })).toBeVisible();
    await expect(languageButton(page, "English", "C2")).toBeVisible();
    await page.reload();
    await expect(languageButton(page, "English", "C2")).toBeVisible();
  });

  test("removes the chosen languages after a confirmation, and a cancel removes nothing", async ({
    context,
    page,
  }) => {
    await addUserLanguagesByName(context, alphaId, [
      ["English", "C1"],
      ["German", "A2"],
      ["Polish", "NATIVE"],
    ]);
    await open(page);

    await removeButton(page).click();
    await expect(removeSelectedButton(page)).toBeDisabled();
    await languageButton(page, "English", "C1").click();
    await languageButton(page, "German", "A2").click();
    await expect(languageButton(page, "English", "C1")).toHaveAttribute("aria-pressed", "true");
    await removeSelectedButton(page, 2).click();
    await expect(removeDialog(page)).toContainText("Are you sure you want to remove 2 languages?");
    await removeDialog(page).getByRole("button", { name: "Cancel" }).click();
    await expect(removeDialog(page)).toBeHidden();
    await expect(languageButton(page, "English", "C1")).toBeVisible();

    await removeSelectedButton(page, 2).click();
    await removeDialog(page).getByRole("button", { name: "Confirm" }).click();

    await expect(removeDialog(page)).toBeHidden();
    await expect(languageButton(page, "English", "C1")).toBeHidden();
    await expect(languageButton(page, "German", "A2")).toBeHidden();
    // The mode ended with the removal.
    await expect(addButton(page)).toBeVisible();
    await page.reload();
    await expect(languageButton(page, "Polish", "Native")).toBeVisible();
    await expect(languageButton(page, "English", "C1")).toBeHidden();
    await expect(languageButton(page, "German", "A2")).toBeHidden();
  });

  test("the selection mode keeps the keyboard focus, also when a removal empties the list", async ({
    context,
    page,
  }) => {
    await addUserLanguagesByName(context, alphaId, [
      ["English", "C1"],
      ["German", "A2"],
    ]);
    await open(page);

    await removeButton(page).focus();
    await page.keyboard.press("Enter");
    await expect(cancelButton(page)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(removeButton(page)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(cancelButton(page)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(removeButton(page)).toBeFocused();

    // A removal that leaves a language: the focus is on REMOVE LANGUAGES.
    await page.keyboard.press("Enter");
    await languageButton(page, "English", "C1").click();
    await removeSelectedButton(page, 1).click();
    await removeDialog(page).getByRole("button", { name: "Confirm" }).click();
    await expect(removeDialog(page)).toBeHidden();
    await expect(languageButton(page, "English", "C1")).toBeHidden();
    await expect(removeButton(page)).toBeFocused();

    // A removal of the last language disables REMOVE LANGUAGES: the focus is on ADD LANGUAGE.
    await page.keyboard.press("Enter");
    await languageButton(page, "German", "A2").click();
    await removeSelectedButton(page, 1).click();
    await removeDialog(page).getByRole("button", { name: "Confirm" }).click();
    await expect(removeDialog(page)).toBeHidden();
    await expect(page.getByText("No languages here")).toBeVisible();
    await expect(removeButton(page)).toBeDisabled();
    await expect(addButton(page)).toBeFocused();
  });

  test("a changed language also changes in a CV preview that was open before", async ({
    context,
    page,
  }) => {
    await addUserLanguagesByName(context, alphaId, [["English", "C1"]]);
    const [cvId = ""] = await createCvs(context, `${PREFIX} cv`, 1);
    const preview = page.getByRole("article", { name: "CV preview" });
    await page.goto(`/en/cvs/${cvId}/preview`);
    await expect(preview).toContainText(languageText("English", "C1"));

    // Client navigations only, so the Apollo cache stays: the preview must ask the backend again when it opens.
    await waitForHydration(mainLink(page, "Languages"));
    await mainLink(page, "Languages").click();
    await languageButton(page, "English", "C1").click();
    await proficiencyField(page).click();
    await page.getByRole("option", { name: "C2", exact: true }).click();
    await submitUpdate(page).click();
    await expect(updateDialog(page)).toBeHidden();

    await mainLink(page, "CVs").click();
    await page.getByRole("cell", { name: `${PREFIX} cv 1`, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/en/cvs/${cvId}/preview$`));
    await expect(preview).toContainText(languageText("English", "C2"));
    await expect(preview).not.toContainText(languageText("English", "C1"));
  });

  test("the page in Polish", async ({ context, page }) => {
    await addUserLanguagesByName(context, alphaId, [["Polish", "NATIVE"]]);
    await page.goto("/pl/languages");

    await expect(
      page.getByRole("button", { name: languageText("Polish", "Ojczysty"), exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "DODAJ JĘZYK" })).toBeVisible();
    await expect(page.getByRole("button", { name: "USUŃ JĘZYKI" })).toBeEnabled();
  });
});

test("a user who has not verified the email sees why a language cannot be added (PLAN D16)", async ({
  context,
  page,
}) => {
  // A fresh sign-up is not verified. It is not removed: it has no name to search by, like the users of the sign-up and
  // verify-email specs.
  await signUp(context);
  await open(page);
  await openAddModal(page);
  await chooseLanguage(page, "English", "C1");
  await submitAdd(page).click();

  await expect(addDialog(page).getByRole("alert")).toHaveText(
    "Verify your email to change languages.",
  );
  // The modal stays open with the chosen values.
  await expect(languageField(page)).toHaveText("English");
  await expect(proficiencyField(page)).toHaveText("C1");
});

test("a signed-out visitor is sent to the sign-in page", async ({ page }) => {
  await page.goto("/en/languages");

  await expect(page).toHaveURL(/\/en\/sign-in/);
});
