# Skills

The skills list shared by the Skills page (`/skills`, own), the Skills tab of a user (`/users/{id}/skills`) and the Skills tab of a CV (`features/cvs`, CV Skills). PLAN §5 (placement) and §9 S6.4 / S7.3. KAN-108 moved the shared parts here from CV Skills (KAN-114).

Docs: [12-user-skills-page.md](../../../../docs/pages/12-user-skills-page.md), [16-skills-page.md](../../../../docs/pages/16-skills-page.md), [22-cv-skills-page.md](../../../../docs/pages/22-cv-skills-page.md).

## Public API (`index.ts`)

- `SkillGroups({ groups, selecting, selectedIds, onOpen?, onToggle? })`: the categories as headings with their skills below. Each skill is a `SkillItem`: the bar (`MasteryBar`), the name and the level in words for screen readers (`TypeScript Mastery: Advanced`). With `onOpen` and `onToggle` a skill is a button (opens Update, or in the selection mode toggles with `aria-pressed`); without them the list is read-only, plain text with no buttons.
- `groupSkillsByCategory(skills)`: groups a flat list sorted by the backend; keeps its order, so no empty category.
- `useSkillSelection()`: the selection mode (REMOVE SKILLS) and its confirmation step, no request. Skills are chosen by the id of their link. CANCEL and Escape leave the mode and send nothing.
- `useSelectionFocus(selecting, isEmpty)`: refs that keep the keyboard focus when the mode swaps the buttons: CANCEL when it starts, REMOVE SKILLS (or ADD SKILL when the list is empty) when it ends.
- `RemoveSkillsModal`: "Are you sure you want to remove {count} skills?" with CONFIRM and CANCEL.
- `MASTERY_LEVELS` (5 levels, fill and colour of the bar) and `useMasteryLabel()` (translated level name).
- Types: `SkillListItem` (what a list item needs: `id`, `name`, `mastery`, `category`), `SkillGroup`, `SkillMastery`.

## Design

- Bar: 80 × 4, fill 20 to 100% and colour by level (`--color-mastery-*`), values in `docs/design-tokens.md` (CV Skills).
- Selection mode, chosen skill: Figma turns the bar one grey and the name dark; we add a 1px primary border, a cue that is not colour alone (WCAG 1.4.1, accessibility wins over Figma).
- The selection toolbar button is DELETE (Figma), with the count.

## Texts

`messages/` (namespace `skills`, `en` and `pl`): level names (also `NONE`, "No mastery", used by CV skills only), the toolbar and the Remove skills modal.
