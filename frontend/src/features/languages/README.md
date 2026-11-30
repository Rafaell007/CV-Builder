# Languages

The languages of a user: the Languages page (`/languages`, own) and the Languages tab of a user (`/users/{id}/languages`). PLAN §5 (placement) and §9 S6.5, KAN-110. Same pattern as [`features/skills`](../skills/README.md). The catalog of languages (`/admin/languages`) is in `features/catalogs`.

Docs: [13-user-languages-page.md](../../../../docs/pages/13-user-languages-page.md), [18-languages-page.md](../../../../docs/pages/18-languages-page.md). Backend: [users/languages](../../../../backend/src/modules/users/languages/README.md).

## Public API (`index.ts`)

- `OwnLanguages`: content of the Languages page (`app/[locale]/(app)/languages/page.tsx`): `UserLanguages` of the signed-in user, always editable; the id comes from `me`.
- `UserLanguages({ userId, canEdit })`: the languages of one user. Used by `OwnLanguages` and by `UserLanguagesTab` of `features/user-details`.
- The hooks (`useUserLanguages`, `useLanguageOptions`, `useAddUserLanguage`, `useUpdateUserLanguage`, `useRemoveUserLanguages`) and `PROFICIENCY_LEVELS` stay inside the feature; nothing outside uses them.
- Types: `UserLanguageItem`, `LanguageOptionItem`, `LanguageProficiency`.

## How it works

- `UserLanguages`: the list under "Current languages", ADD LANGUAGE, REMOVE LANGUAGES and a click on a language to change its proficiency. `canEdit` false: a read-only list without buttons. States: loading (skeleton), empty ("No languages here", ADD LANGUAGE stays available), error (Retry). An unverified user sees the buttons; the backend answers `FORBIDDEN` with the reason `EMAIL_NOT_VERIFIED` (D16) and the modal (a toast for a removal) says so.
- A language shows its level as visible text (`English — C1`), because a read-only viewer cannot open the modal and two levels can have the same colour. `NATIVE` is translated; A1 to C2 are the same in every language (`useProficiencyLabel`).
- Data (PLAN D6, SSR): both routes preload `userLanguages` with `PrefetchQuery`, and `useUserLanguages` reads it with `useQuery`, so the first HTML has the list, the browser sends no request of its own, and a failure stays inside the page with Retry. `/languages` asks `me` first, because the languages are read by user id.
- The options of the Add modal are the catalog (`languageOptions`, asked again each time the modal opens) without the assigned languages. Both fields are required: ADD stays disabled until both are chosen, and a field left empty says so.
- After a refused add the chosen language keeps its name in the field, but it is disabled in the list and ADD stays disabled. UPDATE is disabled when the language is not in the reloaded list any more.
- The page changes only after the backend answered. The CV preview shows the languages too; it needs no update from here, because `useCvPreview` asks the backend each time the page opens.
- An update refused with `NOT_FOUND` or `FORBIDDEN` loads the list again: the language may be gone, and the backend tells the owner `FORBIDDEN` then. `readUserItemFailure` (`shared/userItems`) turns an error into the text to show.
- **No limit on the number of chosen languages in the UI.** The backend limits the ids in one remove, as for skills; more are refused as `BAD_USER_INPUT` (general text).

## Design

- Shared parts: `LevelGroup`, `LevelItem`, `AddRemoveActions`, `SelectionToolbar` (`shared/components`), `useSelectionMode`, `useSelectionFocus` (`shared/hooks`).
- Values and choices: `docs/design-tokens.md` › "Languages" and "Decisions where Figma is unclear" › Languages of a user.

## Texts, mocks, tests

- `messages/` (namespace `languages`, `en` and `pl`).
- Mocks: `userLanguages.mocks.ts` (tests and stories only). Stories: `UserLanguages.stories.tsx`. E2E: `e2e/languages/languages.spec.ts` and `e2e/user-languages/user-languages.spec.ts`.
