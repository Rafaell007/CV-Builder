# Demo return key

Demo only (branch `demo`). Press Ctrl+Alt+Space (Option+Command+Space on a Mac) anywhere, or click on an empty part of the page, where nothing gets focus, and press Space: the browser goes back to the slide show on the logo slide (second to last) (`http://localhost:5000/#3`, see `/demo` in the repository root).

- Exports: `DemoReturnKey` (renders nothing; `onReturn` prop is for tests).
- A click on a link, button, field or other interactive part does not arm the key. A focus change disarms it. Modifier keys are ignored.
- Used by: `app/[locale]/layout.tsx`.
