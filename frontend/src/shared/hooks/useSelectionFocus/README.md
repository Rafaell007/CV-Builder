# useSelectionFocus

Keeps the keyboard focus when the selection mode swaps the action buttons and the toolbar: CANCEL when it starts, REMOVE (or ADD when the list is empty) when it ends. Moved from the skills list (KAN-110).

Exports: `useSelectionFocus(selecting, isEmpty)`. Put `addRef` and `removeRef` on `AddRemoveActions`, `cancelRef` on `SelectionToolbar`.

Used by: `features/skills` (`UserSkills`), `features/languages` (`UserLanguages`), `features/cvs` (`CvSkills`).
