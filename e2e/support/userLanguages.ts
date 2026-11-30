import type { BrowserContext } from "@playwright/test";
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
