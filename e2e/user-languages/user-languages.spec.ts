import { expect, test, type Page } from "@playwright/test";
import { waitForHydration } from "../support/hydration";
import { ADMIN_EMAIL, signIn } from "../support/signIn";
import {
  addButton,
  addDialog,
  addUserLanguagesByName,
  chooseLanguage,
  languageButton,
  languageText,
  openAddModal,
  proficiencyField,
  recordUserLanguagesRequests,
  removeButton,
  removeDialog,
  removeSelectedButton,
  submitAdd,
  submitUpdate,
} from "../support/userLanguages";
import { createUser, deleteUsersByName, testUserEmail, type TestUser } from "../support/users";

// The Languages tab of User Details (/users/{id}/languages, KAN-110). The list itself is covered by
// languages/languages.spec.ts; here: who may change it. The tests make their own employees (the languages of the seeded
// users stay unchanged for other specs) with this last name, so `afterEach` can remove them. One word, not part of
// another spec's prefix (the user search ignores case).
const PREFIX = "E2ETabLanguages";

const alpha: TestUser = { firstName: "Alpha", lastName: PREFIX };
const beta: TestUser = { firstName: "Beta", lastName: PREFIX };

const tabs = (page: Page) => page.getByRole("navigation", { name: "Employee sections" });
const languagesUrl = (id: string) => `/en/users/${id}/languages`;

async function openEditable(page: Page, id: string) {
  await page.goto(languagesUrl(id));
  await expect(addButton(page)).toBeEnabled();
  // The list comes with the server HTML (PLAN D6); wait for React before the test clicks.
  await waitForHydration(addButton(page));
}

let alphaId: string;
let betaId: string;

test.beforeEach(async ({ context }) => {
  await signIn(context, ADMIN_EMAIL);
  alphaId = await createUser(context, alpha);
  betaId = await createUser(context, beta);
  await addUserLanguagesByName(context, betaId, [["English", "C1"]]);
});

test.afterEach(async ({ context }) => {
  await signIn(context, ADMIN_EMAIL);
  await deleteUsersByName(context, PREFIX);
});

test("the server HTML already holds the languages, and the browser does not ask again (PLAN D6)", async ({
  context,
  page,
}) => {
  // The rendered text, not the data for the Apollo cache: only the list writes the name and the level together.
  const html = await (await context.request.get(languagesUrl(betaId))).text();
  expect(html).toContain(languageText("English", "C1"));

  const requests = recordUserLanguagesRequests(page);
  await openEditable(page, betaId);
  await expect(languageButton(page, "English", "C1")).toBeVisible();
  expect(requests).toEqual([]);
});

test("marks the Languages tab and shows the employee in the breadcrumbs", async ({ page }) => {
  await openEditable(page, betaId);

  await expect(tabs(page).getByRole("link", { name: "Languages" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(page.getByRole("navigation", { name: "Breadcrumbs" })).toContainText(
    `Beta ${PREFIX}`,
  );
});

test("an employee opens their own tab and adds a language, which is also on the Languages page", async ({
  context,
  page,
}) => {
  await signIn(context, testUserEmail(alpha));
  await page.goto(`/en/users/${alphaId}/profile`);
  const languagesTab = tabs(page).getByRole("link", { name: "Languages" });
  await waitForHydration(languagesTab);
  await languagesTab.click();
  await expect(page).toHaveURL(new RegExp(`${languagesUrl(alphaId)}$`));
  await expect(page.getByText("No languages here")).toBeVisible();
  await waitForHydration(addButton(page));

  await openAddModal(page);
  await chooseLanguage(page, "Spanish", "B1");
  await submitAdd(page).click();
  await expect(addDialog(page)).toBeHidden();
  await expect(languageButton(page, "Spanish", "B1")).toBeVisible();

  // A client navigation: the Languages page reads the same cached list.
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Languages" })
    .click();
  await expect(page).toHaveURL(/\/en\/languages$/);
  await expect(languageButton(page, "Spanish", "B1")).toBeVisible();
});

test("an employee may change their own languages when the id in the address is upper case", async ({
  context,
  page,
}) => {
  await signIn(context, testUserEmail(alpha));
  const requests = recordUserLanguagesRequests(page);

  await openEditable(page, alphaId.toUpperCase());

  // The page and the preload use the same id, so the browser finds the list in the cache.
  expect(requests).toEqual([]);
});

test("an employee sees the languages of another employee read-only, with the levels", async ({
  context,
  page,
}) => {
  await signIn(context, testUserEmail(alpha));
  await page.goto(languagesUrl(betaId));

  const languages = page.getByRole("region", { name: "Current languages" });
  await expect(languages.getByRole("listitem")).toHaveText([languageText("English", "C1")]);
  await waitForHydration(tabs(page).getByRole("link", { name: "Languages" }));
  await expect(languages.getByRole("button")).toHaveCount(0);
  await expect(addButton(page)).toBeHidden();
  await expect(removeButton(page)).toBeHidden();
});

test("an Admin adds, changes and removes the languages of an employee", async ({ page }) => {
  await openEditable(page, betaId);

  await openAddModal(page);
  await chooseLanguage(page, "German", "A1");
  await submitAdd(page).click();
  await expect(addDialog(page)).toBeHidden();

  await languageButton(page, "German", "A1").click();
  await proficiencyField(page).click();
  await page.getByRole("option", { name: "A2", exact: true }).click();
  await submitUpdate(page).click();
  await expect(languageButton(page, "German", "A2")).toBeVisible();

  await removeButton(page).click();
  await languageButton(page, "English", "C1").click();
  await removeSelectedButton(page, 1).click();
  await expect(removeDialog(page)).toContainText("Are you sure you want to remove 1 language?");
  await removeDialog(page).getByRole("button", { name: "Confirm" }).click();
  await expect(removeDialog(page)).toBeHidden();
  await expect(languageButton(page, "English", "C1")).toBeHidden();

  await page.reload();
  await expect(languageButton(page, "German", "A2")).toBeVisible();
  await expect(languageButton(page, "English", "C1")).toBeHidden();
});

test("an unknown employee shows the 404 page", async ({ page }) => {
  await page.goto(languagesUrl("00000000-0000-4000-8000-000000000000"));

  await expect(page.getByRole("heading", { level: 1, name: "Hmm..." })).toBeVisible();
});
