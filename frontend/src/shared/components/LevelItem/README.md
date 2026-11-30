# LevelItem

One item of a list with levels: a bar (fill and colour) and a text. Moved from the skills list (KAN-110).

- `LevelItem({ percent, tone, selecting, selected, onPress?, children })`: a button, or plain text without `onPress`. `children` is the name and the level in words (the bar is hidden from screen readers).
- `LevelTone`: the colour of the bar.
- Chosen item: Figma turns the bar one grey and the text dark; we add a 1px primary border, a cue that is not colour alone (WCAG 1.4.1, accessibility wins over Figma).
- Used by: `features/skills` (`SkillItem`), `features/languages` (`LanguageItem`). Lay the items out with `LevelGroup`.
- Values: [docs/design-tokens.md](../../../../../docs/design-tokens.md) › CV Skills, Skills, Languages.
