# AddRemoveActions

The ADD and REMOVE buttons under a list with levels. Moved from User skills and CV Skills (KAN-110).

- `AddRemoveActions({ addLabel, removeLabel, onAdd, onRemove, addDisabled, removeDisabled, addRef, removeRef, stickyOnTablet? })`. In the selection mode the page shows `SelectionToolbar` in its place; `useSelectionFocus` gives the refs.
- `stickyOnTablet`: the 64 high sticky bar of Figma SKILLS / USER SKILLS › 768w, also used for the languages. CV Skills does not use it.
- Used by: `features/skills` (`UserSkills`), `features/languages` (`UserLanguages`), `features/cvs` (`CvSkills`).
- Values: [docs/design-tokens.md](../../../../../docs/design-tokens.md) › CV Skills, Skills, Languages.
