# Loader

The loader of Figma: a ring with an arc in the primary colour that turns.

- **Props:** `label` (the accessible name, translated by the caller).
- **Size:** 80 × 80, stroke 8, the arc is a quarter of the ring with round ends. The track is white at 35 %, so it reads light on the overlay in both themes. The values come from the Figma frame of the Employees list with the loader (no styles in Figma, raw values).
- **Track colour:** a caller that places it without the dark overlay sets the CSS variable `--loader-track` on a parent (the avatar loader of the Profile tab uses `--color-border`). Without it, the track is the white above.
- **Motion:** one turn in 1 s. With reduced motion it turns in 3 s: a loader that stands still looks like a frozen page.
- **Placement:** the caller places it. `NavigationLoader` of `@/shared/navigationStatus` draws it in the middle of the screen over `--color-overlay`.
- **Not the button spinner:** the 16 px spinner inside `Button` is a different part (Button README).
