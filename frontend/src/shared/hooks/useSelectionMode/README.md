# useSelectionMode

The selection mode of a list (REMOVE) and its confirmation step, without any request; the caller sends it. Moved from the skills list (KAN-110).

Exports: `useSelectionMode()`. Items are chosen by the id of their link. CANCEL and Escape leave the mode and send nothing; while the confirmation is open, Escape belongs to the modal.

Used by: `features/skills` (`useRemoveUserSkills`), `features/languages` (`useRemoveUserLanguages`), `features/cvs` (`useRemoveCvSkills`).
