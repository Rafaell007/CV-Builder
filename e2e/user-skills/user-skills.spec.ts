import { expect, test, type Page } from "@playwright/test";
import { waitForHydration } from "../support/hydration";
import { ADMIN_EMAIL, signIn } from "../support/signIn";
import {
  addButton,
  addDialog,
  addUserSkillsByName,
  chooseSkill,
  deleteButton,
  masteryField,
  openAddModal,
  recordUserSkillsRequests,
  removeButton,
  removeDialog,
  skillButton,
  submitAdd,
  submitUpdate,
} from "../support/userSkills";
import { createUser, deleteUsersByName, testUserEmail, type TestUser } from "../support/users";

// The Skills tab of User Details (/users/{id}/skills, KAN-108). The list itself is covered by skills/skills.spec.ts;
// here: who may change it. The tests make their own employees (the skills of the seeded users stay unchanged for other
// specs) with this last name, so `afterEach` can remove them. One word, not part of another spec's prefix, also not
// "E2EUserSkills": the user search ignores case, so it would match a prefix "E2EUsers".
const PREFIX = "E2ETabSkills";

const alpha: TestUser = { firstName: "Alpha", lastName: PREFIX };
const beta: TestUser = { firstName: "Beta", lastName: PREFIX };

const tabs = (page: Page) => page.getByRole("navigation", { name: "Employee sections" });
const skillsUrl = (id: string) => `/en/users/${id}/skills`;

async function openEditable(page: Page, id: string) {
  await page.goto(skillsUrl(id));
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
  await addUserSkillsByName(context, betaId, [["TypeScript", "ADVANCED"]]);
});

test.afterEach(async ({ context }) => {
  await signIn(context, ADMIN_EMAIL);
  await deleteUsersByName(context, PREFIX);
});

test("the server HTML already holds the skills, and the browser does not ask again (PLAN D6)", async ({
  context,
  page,
}) => {
  // The rendered text, not the data for the Apollo cache: only the list writes the level in words.
  const html = await (await context.request.get(skillsUrl(betaId))).text();
  expect(html).toContain("Mastery: Advanced");

  const requests = recordUserSkillsRequests(page);
  await openEditable(page, betaId);
  await expect(skillButton(page, "TypeScript", "Advanced")).toBeVisible();
  expect(requests).toEqual([]);
});

test("marks the Skills tab and shows the employee in the breadcrumbs", async ({ page }) => {
  await openEditable(page, betaId);

  await expect(tabs(page).getByRole("link", { name: "Skills" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(page.getByRole("navigation", { name: "Breadcrumbs" })).toContainText(
    `Beta ${PREFIX}`,
  );
});

test("an employee opens their own tab and adds a skill, which is also on the Skills page", async ({
  context,
  page,
}) => {
  await signIn(context, testUserEmail(alpha));
  await page.goto(`/en/users/${alphaId}/profile`);
  const skillsTab = tabs(page).getByRole("link", { name: "Skills" });
  await waitForHydration(skillsTab);
  await skillsTab.click();
  await expect(page).toHaveURL(new RegExp(`${skillsUrl(alphaId)}$`));
  await expect(page.getByText("No skills added yet")).toBeVisible();
  await waitForHydration(addButton(page));

  await openAddModal(page);
  await chooseSkill(page, "Python", "Intermediate");
  await submitAdd(page).click();
  await expect(addDialog(page)).toBeHidden();
  await expect(skillButton(page, "Python", "Intermediate")).toBeVisible();

  // A client navigation: the Skills page reads the same cached list.
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Skills" })
    .click();
  await expect(page).toHaveURL(/\/en\/skills$/);
  await expect(skillButton(page, "Python", "Intermediate")).toBeVisible();
});

test("an employee may change their own skills when the id in the address is upper case", async ({
  context,
  page,
}) => {
  await signIn(context, testUserEmail(alpha));
  const requests = recordUserSkillsRequests(page);

  await openEditable(page, alphaId.toUpperCase());

  // The page and the preload use the same id, so the browser finds the list in the cache.
  expect(requests).toEqual([]);
});

test("an employee sees the skills of another employee read-only", async ({ context, page }) => {
  await signIn(context, testUserEmail(alpha));
  await page.goto(skillsUrl(betaId));

  const languages = page.getByRole("region", { name: "Programming Languages" });
  await expect(languages).toContainText("TypeScript Mastery: Advanced");
  await waitForHydration(tabs(page).getByRole("link", { name: "Skills" }));
  await expect(languages.getByRole("button")).toHaveCount(0);
  await expect(addButton(page)).toBeHidden();
  await expect(removeButton(page)).toBeHidden();
});

test("an Admin adds, changes and removes the skills of an employee", async ({ page }) => {
  await openEditable(page, betaId);

  await openAddModal(page);
  await chooseSkill(page, "React", "Beginner");
  await submitAdd(page).click();
  await expect(addDialog(page)).toBeHidden();

  await skillButton(page, "React", "Beginner").click();
  await masteryField(page).click();
  await page.getByRole("option", { name: "Elementary", exact: true }).click();
  await submitUpdate(page).click();
  await expect(skillButton(page, "React", "Elementary")).toBeVisible();

  await removeButton(page).click();
  await skillButton(page, "TypeScript", "Advanced").click();
  await deleteButton(page, 1).click();
  await expect(removeDialog(page)).toContainText("Are you sure you want to remove 1 skill?");
  await removeDialog(page).getByRole("button", { name: "Confirm" }).click();
  await expect(removeDialog(page)).toBeHidden();
  await expect(skillButton(page, "TypeScript", "Advanced")).toBeHidden();

  await page.reload();
  await expect(skillButton(page, "React", "Elementary")).toBeVisible();
  await expect(skillButton(page, "TypeScript", "Advanced")).toBeHidden();
});

test("an unknown employee shows the 404 page", async ({ page }) => {
  await page.goto(skillsUrl("00000000-0000-4000-8000-000000000000"));

  await expect(page.getByRole("heading", { level: 1, name: "Hmm..." })).toBeVisible();
});
