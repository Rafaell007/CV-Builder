import { expect, type BrowserContext, type Page } from "@playwright/test";
import { graphql } from "./graphql";

export type UserLanguageProficiency = "A1" | "A2" | "B1" | "B2" | "C1" | "C2" | "NATIVE";

const OPTIONS = "query Options { languageOptions { id name } }";
const ADD =
  "mutation AddUserLanguage($input: AddUserLanguageInput!) { addUserLanguage(input: $input) { id } }";

/**
 * Adds catalog languages to a user through the API. The session must be of that user (verified) or of an admin. The
 * languages go away with the user (`deleteUsersByName`), so use it only for users that a spec made itself, never for
 * a seeded user.
 */
export async function addUserLanguagesByName(
  context: BrowserContext,
  userId: string,
  languages: [name: string, proficiency: UserLanguageProficiency][],
): Promise<void> {
  const { languageOptions } = await graphql<{ languageOptions: { id: string; name: string }[] }>(
    context,
    OPTIONS,
    {},
  );
  for (const [name, proficiency] of languages) {
    const language = languageOptions.find((candidate) => candidate.name === name);
    if (!language) throw new Error(`No catalog language named ${name}`);
    await graphql(context, ADD, { input: { userId, languageId: language.id, proficiency } });
  }
}

// The languages list of a user, the same on the Languages page and on the Languages tab of a user.

/** The text of one language, e.g. "English — C1". The level of a native speaker is the word "Native". */
export const languageText = (name: string, level: string) => `${name} — ${level}`;

/** One language that can be changed: a button. */
export const languageButton = (page: Page, name: string, level: string) =>
  page.getByRole("button", { name: languageText(name, level), exact: true });

export const addButton = (page: Page) => page.getByRole("button", { name: "ADD LANGUAGE" });
export const removeButton = (page: Page) => page.getByRole("button", { name: "REMOVE LANGUAGES" });
/** REMOVE of the selection mode; with chosen languages their number is part of its name. */
export const removeSelectedButton = (page: Page, count?: number) =>
  page.getByRole("button", { name: count ? `Remove ${count}` : "Remove", exact: true });
export const addDialog = (page: Page) => page.getByRole("dialog", { name: "Add language" });
export const updateDialog = (page: Page) => page.getByRole("dialog", { name: "Update language" });
export const removeDialog = (page: Page) =>
  page.getByRole("alertdialog", { name: "Remove languages" });

// Exact: "Language" also matches "Language proficiency".
export const languageField = (page: Page) =>
  addDialog(page).getByRole("combobox", { name: "Language", exact: true });
export const proficiencyField = (page: Page) =>
  page.getByRole("combobox", { name: "Language proficiency" });

/** Opens the Add language modal and waits for its options: the Language field is disabled until they are here. */
export async function openAddModal(page: Page): Promise<void> {
  await addButton(page).click();
  await expect(addDialog(page)).toBeVisible();
  await expect(languageField(page)).toBeEnabled();
}

/** Chooses a language and a level in the open Add language modal. */
export async function chooseLanguage(page: Page, name: string, level: string): Promise<void> {
  await languageField(page).click();
  await page.getByRole("option", { name, exact: true }).click();
  await proficiencyField(page).click();
  await page.getByRole("option", { name: level, exact: true }).click();
}

export const submitAdd = (page: Page) =>
  addDialog(page).getByRole("button", { name: "Add", exact: true });
export const submitUpdate = (page: Page) =>
  updateDialog(page).getByRole("button", { name: "Update", exact: true });

/**
 * Collects the requests of the page for the languages of a user. Call it before `goto`. The list comes with the server
 * HTML (PLAN D6), so a page load sends none.
 */
export function recordUserLanguagesRequests(page: Page): string[] {
  const requests: string[] = [];
  page.on("request", (request) => {
    const body = request.postData();
    if (request.url().endsWith("/graphql") && body?.includes("userLanguages(")) requests.push(body);
  });
  return requests;
}
