# User languages

The languages of a user (PLAN.md S6.5, D16): the Languages tab of User Details and the own Languages page. A user language links a catalog language to a user with a proficiency level (`UserLanguage`, unique `userId + languageId`). The CV preview and the PDF read these rows of the CV owner, so a change shows there at once.

- **GraphQL:**
  - `userLanguages(userId)` returns `[UserLanguage]`: `id` (the link), `userId`, `languageId` (the catalog language), `name`, `proficiency`, `createdAt`, `updatedAt`, sorted by name, then id. A user has few languages, so there is no paging.
  - `addUserLanguage(input: { userId, languageId, proficiency })` and `updateUserLanguage(input: { id, proficiency })` return the `UserLanguage`. The language of a link cannot change, only the proficiency (page doc: the Language field is disabled).
  - `removeUserLanguages(input: { userId, ids })` returns `true`. 1 to 100 different link ids (`MAX_REMOVED_USER_LANGUAGES`).
- **Options of the Add modal:** `languageOptions` (languages module, open to every signed-in user; `languages` is admin only). The page hides the languages the user already has; the backend still refuses a duplicate.
- **Proficiency:** `A1` to `C2` and `NATIVE`, the whole Prisma enum. GraphQL refuses any other value before the code runs.
- **Who:**
  - Reading: every signed-in user, for any user (an employee may view other profiles). No verified email needed.
  - Add, update, remove: the owner or an admin, with a verified email (D16, `@Verified()`, `FORBIDDEN` with `reason: "EMAIL_NOT_VERIFIED"`).
- **Checks, in this order** (the writes lock the actor and the user with `lockActorAndTarget(..., { ownerMayAct: true })` from `../user-lock.ts`, like user skills):
  1. `FORBIDDEN`: neither the owner nor an admin. Also for an unknown user, so a user cannot probe which ids exist.
  2. `NOT_FOUND` "User not found": an admin sends an unknown user.
  3. The input: an unknown catalog language → `BAD_USER_INPUT` with a field error on `languageId` ("Language not found"), also when the language is deleted between the check and the write (`P2003`).
- **Update:** the user is read from the link, so a link of another user cannot be changed by sending its id. Unknown link → `FORBIDDEN` for a user and `NOT_FOUND` "User language not found" for an admin, the same order as add and remove.
- **Remove:** one transaction. It lowercases the ids and drops repeats (the input check compares them as text), then deletes with `id in ids AND userId`; when one id is missing or belongs to another user, it answers `NOT_FOUND` and the delete is rolled back. Other users and the catalog language stay.
- **Errors:**
  - The user already has the language (unique index, `P2002`) → `CONFLICT` "The user already has this language". It also covers two parallel adds.
  - The transaction was stopped (`P2034`) or timed out (`P2028`) → `CONFLICT` with `reason: "CONCURRENT_CHANGE"` (`toTransactionConflict` in `common/errors`). Nothing was saved, so the client can try again.
- **Tests:** `*.spec.ts` next to the code; `backend/test/users/user-languages.int-spec.ts` runs every operation over HTTP against the test database (owner, other user, admin, unverified user, duplicates in parallel, bulk remove).
- **Docs:** [User languages page](../../../../../docs/pages/13-user-languages-page.md) · [Languages page](../../../../../docs/pages/18-languages-page.md) · [PLAN.md S6.5, D16](../../../../../PLAN.md)
