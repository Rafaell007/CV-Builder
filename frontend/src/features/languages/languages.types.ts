import type { LanguageOptionsQuery, Proficiency, UserLanguagesQuery } from "@/shared/graphql";

/** The proficiency levels of the backend (`Proficiency` enum). */
export type LanguageProficiency = Proficiency;

/** One language of a user, as the `UserLanguages` query returns it. `id` is the user-language link, `languageId` the catalog language. */
export type UserLanguageItem = UserLanguagesQuery["userLanguages"][number];

/** One language of the catalog, as the `LanguageOptions` query returns it: an option of the Add language modal. */
export type LanguageOptionItem = LanguageOptionsQuery["languageOptions"][number];
