import { expect, type BrowserContext, type Page } from "@playwright/test";
import { graphql } from "./graphql";

export type UserSkillMastery = "BEGINNER" | "ELEMENTARY" | "INTERMEDIATE" | "ADVANCED" | "EXPERT";

const OPTIONS = "query Options { skillOptions { id name } }";
const ADD =
  "mutation AddUserSkill($input: AddUserSkillInput!) { addUserSkill(input: $input) { id } }";

/**
 * Adds catalog skills to a user through the API, so a spec does not click through the Add skill modal for its set-up.
 * The session must be of that user (verified) or of an admin. The skills go away with the user (`deleteUsersByName`),
 * so use it only for users that a spec made itself, never for a seeded user.
 */
export async function addUserSkillsByName(
  context: BrowserContext,
  userId: string,
  skills: [name: string, mastery: UserSkillMastery][],
): Promise<void> {
  const { skillOptions } = await graphql<{ skillOptions: { id: string; name: string }[] }>(
    context,
    OPTIONS,
    {},
  );
  for (const [name, mastery] of skills) {
    const skill = skillOptions.find((candidate) => candidate.name === name);
    if (!skill) throw new Error(`No catalog skill named ${name}`);
    await graphql(context, ADD, { input: { userId, skillId: skill.id, mastery } });
  }
}

// The skills list of a user, the same on the Skills page and on the Skills tab of a user.

/** One skill that can be changed: a button. Its name holds the level too, e.g. "TypeScript Mastery: Advanced". */
export const skillButton = (page: Page, name: string, level: string) =>
  page.getByRole("button", { name: `${name} Mastery: ${level}`, exact: true });

export const addButton = (page: Page) => page.getByRole("button", { name: "ADD SKILL" });
export const removeButton = (page: Page) => page.getByRole("button", { name: "REMOVE SKILLS" });
/** DELETE of the selection mode; with chosen skills their number is part of its name. */
export const deleteButton = (page: Page, count?: number) =>
  page.getByRole("button", { name: count ? `Delete ${count}` : "Delete", exact: true });
export const addDialog = (page: Page) => page.getByRole("dialog", { name: "Add skill" });
export const updateDialog = (page: Page) => page.getByRole("dialog", { name: "Update skill" });
export const removeDialog = (page: Page) =>
  page.getByRole("alertdialog", { name: "Remove skills" });

// Exact: "Skill" also matches "Skill mastery".
export const skillField = (page: Page) =>
  addDialog(page).getByRole("combobox", { name: "Skill", exact: true });
export const masteryField = (page: Page) => page.getByRole("combobox", { name: "Skill mastery" });

/** Opens the Add skill modal and waits for its options: the Skill field is disabled until they are here. */
export async function openAddModal(page: Page): Promise<void> {
  await addButton(page).click();
  await expect(addDialog(page)).toBeVisible();
  await expect(skillField(page)).toBeEnabled();
}

/** Chooses a skill and a level in the open Add skill modal. */
export async function chooseSkill(page: Page, name: string, level: string): Promise<void> {
  await skillField(page).click();
  await page.getByRole("option", { name, exact: true }).click();
  await masteryField(page).click();
  await page.getByRole("option", { name: level, exact: true }).click();
}

export const submitAdd = (page: Page) =>
  addDialog(page).getByRole("button", { name: "Add", exact: true });
export const submitUpdate = (page: Page) =>
  updateDialog(page).getByRole("button", { name: "Update", exact: true });

/**
 * Collects the requests of the page for the skills of a user. Call it before `goto`. The list comes with the server
 * HTML (PLAN D6), so a page load sends none.
 */
export function recordUserSkillsRequests(page: Page): string[] {
  const requests: string[] = [];
  page.on("request", (request) => {
    const body = request.postData();
    if (request.url().endsWith("/graphql") && body?.includes("userSkills(")) requests.push(body);
  });
  return requests;
}
