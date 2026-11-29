import { expect, test, type Page } from "@playwright/test";
import { createCvs } from "../support/cvs";
import { addCvSkillsByName } from "../support/cvSkills";
import { waitForHydration } from "../support/hydration";
import { ADMIN_EMAIL, signIn } from "../support/signIn";
import { signUp } from "../support/signUp";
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
  skillField,
  submitAdd,
  submitUpdate,
  updateDialog,
} from "../support/userSkills";
import { createUser, deleteUsersByName, testUserEmail, type TestUser } from "../support/users";

// The Skills page of the signed-in user (/skills, KAN-108). The tests make their own employee (the skills of the seeded
// users stay unchanged for other specs) with this last name, so `afterEach` can remove it, with its skills and CVs.
// One word, not part of another spec's prefix.
const PREFIX = "E2EOwnSkills";

const alpha: TestUser = { firstName: "Alpha", lastName: PREFIX };

const cancelButton = (page: Page) => page.getByRole("button", { name: "Cancel", exact: true });

async function open(page: Page) {
  await page.goto("/en/skills");
  await expect(addButton(page)).toBeEnabled();
  // The list comes with the server HTML (PLAN D6); wait for React before the test clicks.
  await waitForHydration(addButton(page));
}

test.describe("Skills page", () => {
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

  test("shows the title, the empty state and REMOVE SKILLS disabled", async ({ page }) => {
    await open(page);

    await expect(page.getByRole("navigation", { name: "Breadcrumbs" })).toContainText("Skills");
    await expect(page.getByText("No skills added yet")).toBeVisible();
    await expect(removeButton(page)).toBeDisabled();
  });

  test("the server HTML already holds the skills, and the browser does not ask again (PLAN D6)", async ({
    context,
    page,
  }) => {
    await addUserSkillsByName(context, alphaId, [["TypeScript", "ADVANCED"]]);

    // The rendered text, not the data for the Apollo cache: only the list writes the level in words.
    const html = await (await context.request.get("/en/skills")).text();
    expect(html).toContain("Mastery: Advanced");

    const requests = recordUserSkillsRequests(page);
    await open(page);
    await expect(skillButton(page, "TypeScript", "Advanced")).toBeVisible();
    expect(requests).toEqual([]);
  });

  test("ADD waits for both fields, adds skills in their categories and keeps them after a reload", async ({
    page,
  }) => {
    await open(page);
    await openAddModal(page);
    await expect(submitAdd(page)).toBeDisabled();

    await skillField(page).click();
    await page.getByRole("option", { name: "TypeScript", exact: true }).click();
    await expect(submitAdd(page)).toBeDisabled();
    await masteryField(page).click();
    // The backend refuses "No mastery" for the skills of a user, so the list does not offer it.
    await expect(page.getByRole("option")).toHaveText([
      "Beginner",
      "Elementary",
      "Intermediate",
      "Advanced",
      "Expert",
    ]);
    await page.getByRole("option", { name: "Advanced", exact: true }).click();
    await submitAdd(page).click();

    await expect(page.getByText("Skill added", { exact: true })).toBeVisible();
    await expect(addDialog(page)).toBeHidden();
    await openAddModal(page);
    await chooseSkill(page, "React", "Expert");
    await submitAdd(page).click();
    await expect(addDialog(page)).toBeHidden();

    await page.reload();
    const languages = page.getByRole("region", { name: "Programming Languages" });
    await expect(languages.getByRole("button")).toHaveText([/TypeScript/]);
    await expect(
      page.getByRole("region", { name: "Frontend" }).getByRole("button", { name: /^React/ }),
    ).toBeVisible();
    // A skill that the user has is not offered again.
    await waitForHydration(addButton(page));
    await openAddModal(page);
    await skillField(page).click();
    await expect(page.getByRole("option", { name: "JavaScript", exact: true })).toBeVisible();
    await expect(page.getByRole("option", { name: "TypeScript", exact: true })).toBeHidden();
  });

  test("changes the mastery of a skill, and keeps the change after a reload", async ({
    context,
    page,
  }) => {
    await addUserSkillsByName(context, alphaId, [["TypeScript", "ADVANCED"]]);
    await open(page);

    await skillButton(page, "TypeScript", "Advanced").click();
    await expect(
      updateDialog(page).getByRole("combobox", { name: "Skill", exact: true }),
    ).toBeDisabled();
    await expect(submitUpdate(page)).toBeDisabled();
    await masteryField(page).click();
    await page.getByRole("option", { name: "Expert", exact: true }).click();
    await submitUpdate(page).click();

    await expect(page.getByText("Skill updated", { exact: true })).toBeVisible();
    await expect(skillButton(page, "TypeScript", "Expert")).toBeVisible();
    await page.reload();
    await expect(skillButton(page, "TypeScript", "Expert")).toBeVisible();
  });

  test("removes the chosen skills after a confirmation, and a cancel removes nothing", async ({
    context,
    page,
  }) => {
    await addUserSkillsByName(context, alphaId, [
      ["TypeScript", "ADVANCED"],
      ["JavaScript", "EXPERT"],
      ["React", "BEGINNER"],
    ]);
    await open(page);

    await removeButton(page).click();
    await expect(deleteButton(page)).toBeDisabled();
    await skillButton(page, "TypeScript", "Advanced").click();
    await skillButton(page, "JavaScript", "Expert").click();
    await expect(skillButton(page, "TypeScript", "Advanced")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await deleteButton(page, 2).click();
    await expect(removeDialog(page)).toContainText("Are you sure you want to remove 2 skills?");
    await removeDialog(page).getByRole("button", { name: "Cancel" }).click();
    await expect(removeDialog(page)).toBeHidden();
    await expect(skillButton(page, "TypeScript", "Advanced")).toBeVisible();

    await deleteButton(page, 2).click();
    await removeDialog(page).getByRole("button", { name: "Confirm" }).click();

    await expect(removeDialog(page)).toBeHidden();
    await expect(skillButton(page, "TypeScript", "Advanced")).toBeHidden();
    await expect(skillButton(page, "JavaScript", "Expert")).toBeHidden();
    // The mode ended with the removal.
    await expect(addButton(page)).toBeVisible();
    await page.reload();
    await expect(skillButton(page, "React", "Beginner")).toBeVisible();
    await expect(skillButton(page, "TypeScript", "Advanced")).toBeHidden();
    await expect(skillButton(page, "JavaScript", "Expert")).toBeHidden();
  });

  test("the selection mode keeps the keyboard focus, also when a removal empties the list", async ({
    context,
    page,
  }) => {
    await addUserSkillsByName(context, alphaId, [
      ["TypeScript", "ADVANCED"],
      ["React", "BEGINNER"],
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

    // A removal that leaves a skill: the focus is on REMOVE SKILLS.
    await page.keyboard.press("Enter");
    await skillButton(page, "TypeScript", "Advanced").click();
    await deleteButton(page, 1).click();
    await removeDialog(page).getByRole("button", { name: "Confirm" }).click();
    await expect(removeDialog(page)).toBeHidden();
    await expect(skillButton(page, "TypeScript", "Advanced")).toBeHidden();
    await expect(removeButton(page)).toBeFocused();

    // A removal of the last skill disables REMOVE SKILLS: the focus is on ADD SKILL.
    await page.keyboard.press("Enter");
    await skillButton(page, "React", "Beginner").click();
    await deleteButton(page, 1).click();
    await removeDialog(page).getByRole("button", { name: "Confirm" }).click();
    await expect(removeDialog(page)).toBeHidden();
    await expect(page.getByText("No skills added yet")).toBeVisible();
    await expect(removeButton(page)).toBeDisabled();
    await expect(addButton(page)).toBeFocused();
  });

  test("a removed skill also leaves the CVs of the user (PLAN D13)", async ({ context, page }) => {
    await addUserSkillsByName(context, alphaId, [
      ["TypeScript", "ADVANCED"],
      ["React", "BEGINNER"],
    ]);
    const [cvId = ""] = await createCvs(context, `${PREFIX} cv`, 1);
    await addCvSkillsByName(context, cvId, ["TypeScript", "React"]);
    await open(page);

    await removeButton(page).click();
    await skillButton(page, "TypeScript", "Advanced").click();
    await deleteButton(page, 1).click();
    await removeDialog(page).getByRole("button", { name: "Confirm" }).click();
    await expect(removeDialog(page)).toBeHidden();
    await expect(skillButton(page, "TypeScript", "Advanced")).toBeHidden();

    await page.goto(`/en/cvs/${cvId}/skills`);
    await expect(page.getByRole("button", { name: /^React/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /^TypeScript/ })).toBeHidden();
  });

  test("the page in Polish", async ({ context, page }) => {
    await addUserSkillsByName(context, alphaId, [["TypeScript", "EXPERT"]]);
    await page.goto("/pl/skills");

    await expect(
      page.getByRole("button", { name: "TypeScript Poziom: Ekspert", exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "DODAJ UMIEJĘTNOŚĆ" })).toBeVisible();
    await expect(page.getByRole("button", { name: "USUŃ UMIEJĘTNOŚCI" })).toBeEnabled();
  });
});

test("a user who has not verified the email sees why a skill cannot be added (PLAN D16)", async ({
  context,
  page,
}) => {
  // A fresh sign-up is not verified. It is not removed: it has no name to search by, like the users of the sign-up and
  // verify-email specs.
  await signUp(context);
  await open(page);
  await openAddModal(page);
  await chooseSkill(page, "TypeScript", "Advanced");
  await submitAdd(page).click();

  await expect(addDialog(page).getByRole("alert")).toHaveText(
    "Verify your email to change skills.",
  );
  // The modal stays open with the chosen values.
  await expect(skillField(page)).toHaveText("TypeScript");
});

test("a signed-out visitor is sent to the sign-in page", async ({ page }) => {
  await page.goto("/en/skills");

  await expect(page).toHaveURL(/\/en\/sign-in/);
});
