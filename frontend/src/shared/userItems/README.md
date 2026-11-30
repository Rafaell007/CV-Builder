# User items

What the lists of a user (skills, languages) share and that is not a component or a hook (KAN-110).

- `readUserItemFailure(error)`: why an add, update or remove failed (`UserItemFailure`); one kind per text. It reads `readFailure` plus the reasons `EMAIL_NOT_VERIFIED` and `CONCURRENT_CHANGE`.
- Used by: `features/skills`, `features/languages`.
