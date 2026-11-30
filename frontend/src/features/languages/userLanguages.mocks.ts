import type { MockLink } from "@apollo/client/testing";
import {
  AddUserLanguageDocument,
  LanguageOptionsDocument,
  RemoveUserLanguagesDocument,
  UpdateUserLanguageDocument,
  UserLanguagesDocument,
} from "@/shared/graphql";
import type { LanguageOptionItem, LanguageProficiency, UserLanguageItem } from "./languages.types";

// Mock data for tests and stories of the user languages. The pages never use it: all languages come from the backend.

export const USER_ID = "user-1";

/** One language of the user; pass the fields that matter for the test. */
export function userLanguage(overrides: Partial<UserLanguageItem> = {}): UserLanguageItem {
  return {
    __typename: "UserLanguage",
    id: "link-1",
    userId: USER_ID,
    languageId: "language-1",
    name: "English",
    proficiency: "B2",
    ...overrides,
  };
}

/** One language of the catalog, an option of the Add language modal. */
export function languageOption(overrides: Partial<LanguageOptionItem> = {}): LanguageOptionItem {
  return { __typename: "Language", id: "language-9", name: "French", ...overrides };
}

/** A user with three languages, in the order the backend sends them (by name). */
export const sampleUserLanguages: UserLanguageItem[] = [
  userLanguage({ id: "link-1", languageId: "language-1", name: "English", proficiency: "B2" }),
  userLanguage({ id: "link-2", languageId: "language-2", name: "German", proficiency: "C1" }),
  userLanguage({ id: "link-3", languageId: "language-3", name: "Polish", proficiency: "NATIVE" }),
];

/** The catalog: one language the sample user has (German) and two they do not. */
export const sampleLanguageOptions: LanguageOptionItem[] = [
  languageOption({ id: "language-9", name: "French" }),
  languageOption({ id: "language-2", name: "German" }),
  languageOption({ id: "language-8", name: "Spanish" }),
];

/** A GraphQL error answer with a code and an optional backend `reason`. */
const refused = (code: string, reason?: string) => ({
  errors: [{ message: code, extensions: { code, ...(reason && { reason }) } }],
});

/** MockedProvider response of the `UserLanguages` query. */
export const userLanguagesMock = (
  languages: UserLanguageItem[] = sampleUserLanguages,
  userId = USER_ID,
): MockLink.MockedResponse => ({
  request: { query: UserLanguagesDocument, variables: { userId } },
  result: { data: { userLanguages: languages } },
});

/** The `UserLanguages` query fails like a network error. */
export const userLanguagesNetworkErrorMock = (userId = USER_ID): MockLink.MockedResponse => ({
  request: { query: UserLanguagesDocument, variables: { userId } },
  error: new Error("Failed to fetch"),
});

/** MockedProvider response of the `LanguageOptions` query. */
export const languageOptionsMock = (
  options: LanguageOptionItem[] = sampleLanguageOptions,
): MockLink.MockedResponse => ({
  request: { query: LanguageOptionsDocument },
  result: { data: { languageOptions: options } },
});

/** The `LanguageOptions` query fails like a network error. */
export const languageOptionsNetworkErrorMock = (): MockLink.MockedResponse => ({
  request: { query: LanguageOptionsDocument },
  error: new Error("Failed to fetch"),
});

const addInput = (languageId: string, proficiency: LanguageProficiency, userId: string) => ({
  input: { userId, languageId, proficiency },
});

/** MockedProvider response of `addUserLanguage`: the new link of the user. */
export const addUserLanguageMock = (
  option: LanguageOptionItem,
  proficiency: LanguageProficiency,
  userId = USER_ID,
): MockLink.MockedResponse => ({
  request: { query: AddUserLanguageDocument, variables: addInput(option.id, proficiency, userId) },
  result: {
    data: {
      addUserLanguage: userLanguage({
        id: "link-new",
        userId,
        languageId: option.id,
        name: option.name,
        proficiency,
      }),
    },
  },
});

/** `addUserLanguage` refused with a GraphQL error code and an optional `reason`. */
export const addUserLanguageRefusedMock = (
  languageId: string,
  proficiency: LanguageProficiency,
  code: string,
  reason?: string,
  userId = USER_ID,
): MockLink.MockedResponse => ({
  request: { query: AddUserLanguageDocument, variables: addInput(languageId, proficiency, userId) },
  result: refused(code, reason),
});

/** `addUserLanguage` that fails before the backend answers. */
export const addUserLanguageNetworkErrorMock = (
  languageId: string,
  proficiency: LanguageProficiency,
  userId = USER_ID,
): MockLink.MockedResponse => ({
  request: { query: AddUserLanguageDocument, variables: addInput(languageId, proficiency, userId) },
  error: new Error("Failed to fetch"),
});

/** MockedProvider response of `updateUserLanguage`: the language with its new proficiency. */
export const updateUserLanguageMock = (
  language: UserLanguageItem,
  proficiency: LanguageProficiency,
): MockLink.MockedResponse => ({
  request: {
    query: UpdateUserLanguageDocument,
    variables: { input: { id: language.id, proficiency } },
  },
  result: { data: { updateUserLanguage: { ...language, proficiency } } },
});

/** `updateUserLanguage` refused with a GraphQL error code and an optional `reason`. */
export const updateUserLanguageRefusedMock = (
  id: string,
  proficiency: LanguageProficiency,
  code: string,
  reason?: string,
): MockLink.MockedResponse => ({
  request: { query: UpdateUserLanguageDocument, variables: { input: { id, proficiency } } },
  result: refused(code, reason),
});

/** MockedProvider response of `removeUserLanguages` for these link ids. */
export const removeUserLanguagesMock = (
  ids: string[],
  userId = USER_ID,
): MockLink.MockedResponse => ({
  request: { query: RemoveUserLanguagesDocument, variables: { input: { userId, ids } } },
  result: { data: { removeUserLanguages: true } },
});

/** `removeUserLanguages` refused with a GraphQL error code and an optional `reason`. */
export const removeUserLanguagesRefusedMock = (
  ids: string[],
  code: string,
  reason?: string,
  userId = USER_ID,
): MockLink.MockedResponse => ({
  request: { query: RemoveUserLanguagesDocument, variables: { input: { userId, ids } } },
  result: refused(code, reason),
});
