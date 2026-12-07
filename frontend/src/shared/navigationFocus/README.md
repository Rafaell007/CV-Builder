# Navigation focus

Keeps the keyboard focus on the page after a client navigation.

**Why it exists.** A link that is used with Enter belongs to the page that is replaced. Next.js keeps the old page in the DOM, hidden, so the link is hidden (it stays connected) and the focus falls to `<body>`. The browser then sends the first Tab to its own toolbar, and only the second Tab reaches the page: a keyboard user seemed to lose the app. A full load is not affected. It showed on the sign-in, sign-up and forgot password pages, where each page draws its own tabs and links.

- `RestoreFocus`: place it once in a layout. When the element that had the focus is gone (removed or hidden) and the focus is on `<body>`, it focuses the page's `<main>` (it gets `tabindex="-1"`, so it is a focus target and not a tab stop). The first Tab then goes to the first control, as after a full load. It draws nothing.
- **It reacts to the focus loss, not to the path.** The first version watched the path (`usePathname`) and worked on some navigations only. A version that waited for the element to be *removed* did not work at all: Chrome keeps the old page in the DOM, hidden (checked: the link is still connected one frame later). The browser does send `focusout` with no related target, so the component listens for that, and one frame later checks that the element is gone (`!isConnected` or `checkVisibility() === false`) and that the focus is on `<body>`.
- Nothing moves when the focus goes to another element (a modal, the next field), or when the element is still shown (a click on an empty area).
- `main[tabindex="-1"]` has no focus ring (`shared/styles/global.css`): the focus is only a starting point, not a control.

Used by: `app/[locale]/(auth)/layout.tsx`. Do not put it in the `(app)` layout as it is: there the sidebar comes before `<main>` in the DOM, so a focus on `<main>` sends the next Tab into the page and skips the sidebar (found in Safari after sign in). The signed-in pages have the same gap for links inside a page (tabs, breadcrumbs). A fix needs a different target for the focus, such as the start of the document, and a check by hand in Safari.
