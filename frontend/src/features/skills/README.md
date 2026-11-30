# Skills

The skills list shared by the Skills page (`/skills`, own), the Skills tab of a user (`/users/{id}/skills`) and the Skills tab of a CV (`features/cvs`, CV Skills). PLAN §5 (placement) and §9 S6.4 / S7.3. KAN-108 moved the shared parts here from CV Skills (KAN-114).

Docs: [12-user-skills-page.md](../../../../docs/pages/12-user-skills-page.md), [16-skills-page.md](../../../../docs/pages/16-skills-page.md), [22-cv-skills-page.md](../../../../docs/pages/22-cv-skills-page.md).

## Public API (`index.ts`)

- `OwnSkills`: content of the Skills page (`app/[locale]/(app)/skills/page.tsx`): `UserSkills` of the signed-in user, always editable; the id comes from `me`.
- `UserSkills({ userId, canEdit })`: the skills of one user. Used by `OwnSkills` and by `UserSkillsTab` of `features/user-details`. See "User skills" below.
- `SkillGroups({ groups, selecting, selectedIds, onOpen?, onToggle? })`: the categories as headings with their skills below. Each skill is a `SkillItem`: the bar (`MasteryBar`), the name and the level in words for screen readers (`TypeScript Mastery: Advanced`). With `onOpen` and `onToggle` a skill is a button (opens Update, or in the selection mode toggles with `aria-pressed`); without them the list is read-only, plain text with no buttons.
- `groupSkillsByCategory(skills)`: groups a flat list sorted by the backend; keeps its order, so no empty category.
- `useSkillSelection()`: the selection mode (REMOVE SKILLS) and its confirmation step, no request. Skills are chosen by the id of their link. CANCEL and Escape leave the mode and send nothing.
- `useSelectionFocus(selecting, isEmpty)`: refs that keep the keyboard focus when the mode swaps the buttons: CANCEL when it starts, REMOVE SKILLS (or ADD SKILL when the list is empty) when it ends.
- `RemoveSkillsModal`: "Are you sure you want to remove {count} skills?" (the count is bold) with CONFIRM and CANCEL.
- `MASTERY_LEVELS` (5 levels, fill and colour of the bar) and `useMasteryLabel()` (translated level name).
- Types: `SkillListItem` (what a list item needs: `id`, `name`, `mastery`, `category`), `SkillGroup`, `SkillMastery`.

## User skills (S6.4, KAN-108)

Backend: [users/skills](../../../../backend/src/modules/users/skills/README.md).

- `UserSkills`: the list, ADD SKILL, REMOVE SKILLS and a click on a skill to change its mastery. `canEdit` false: a read-only list without buttons. States: loading (skeleton), empty ("No skills here", Figma, ADD SKILL stays available), error (Retry). An unverified user sees the buttons; the backend answers `FORBIDDEN` with the reason `EMAIL_NOT_VERIFIED` (D16) and the modal (a toast for a removal) says so.
- Data (PLAN D6, SSR): both routes preload `userSkills` with `PrefetchQuery`, and `useUserSkills` reads it with `useQuery`, so the first HTML has the list, the browser sends no request of its own, and a failure stays inside the page with Retry. `/skills` asks `me` first, because the skills are read by user id.
- Hooks: `useUserSkills`, `useSkillOptions` (`skillOptions`, the catalog for every signed-in user, asked again each time the Add modal opens), `useAddUserSkill` (the options are the catalog without the assigned skills), `useUpdateUserSkill`, `useRemoveUserSkills`. The page changes only after the backend answered. A removal also takes the skills out of the CVs of the user (D13), so the cached CV skills and previews are dropped. `readUserSkillFailure` turns an error into the text to show.
- Skill and mastery are required: ADD stays disabled until both are chosen, and a field left empty says so (`Skill is required`, `Skill mastery is required`).
- After a refused add the chosen skill keeps its name in the field, but it is disabled in the list and ADD stays disabled. UPDATE is disabled when the skill is not in the reloaded list any more.
- Mastery is empty at open; "No mastery" is not offered (the backend refuses it for user skills).
- **No limit on the number of chosen skills in the UI.** The backend accepts at most 100 ids in one remove; more are refused as `BAD_USER_INPUT` (general text). The same limit is in CV Skills.
- Not in Figma, and other choices: `docs/design-tokens.md` › "Decisions where Figma is unclear" › Skills.
- Mocks: `userSkills.mocks.ts`. Stories: `UserSkills.stories.tsx`. E2E: `e2e/skills/skills.spec.ts` and `e2e/user-skills/user-skills.spec.ts`.

## Design

- Bar: 80 × 4 (78 on tablet), fill 20 to 100% and colour by level (`--color-mastery-*`), values in `docs/design-tokens.md` (CV Skills).
- Selection mode, chosen skill: Figma turns the bar one grey and the name dark; we add a 1px primary border, a cue that is not colour alone (WCAG 1.4.1, accessibility wins over Figma).
- The selection toolbar button is DELETE (Figma), with the count.

## Texts

`messages/` (namespace `skills`, `en` and `pl`): level names (also `NONE`, "No mastery", used by CV skills only), the toolbar and the Remove skills modal; `skills.user` has the texts of the user skills (states, buttons, modals, errors).
