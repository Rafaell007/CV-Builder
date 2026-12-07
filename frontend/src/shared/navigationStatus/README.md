# Navigation status

Tells the app that a navigation waits for its page, so the app can show the loader.

**Why it exists.** On a client navigation Next.js keeps the old page on screen until the new one is ready (see the comment in `app/[locale]/(app)/layout.tsx`). The `Suspense` fallback does not show, so a click on a link looked like nothing happened. This module is the signal for the loader.

- `NavigationPendingReporter`: place it inside a `Link`. It uses `useLinkStatus` and reports while that link is pending. The `Link` of `@/shared/i18n` already contains it, so every app link reports.
- `useTrackedNavigation()`: for a navigation that is not a link (a click on a table row). `navigate(() => router.push(path))` runs it in a transition that counts as pending. It returns React's `startTransition`.
- `useReportNavigationPending(pending)`: the base of the two above, for any other wait that ends in a page change. `useSignOut` uses it: Logout is a request followed by a full page load, and the old page stays on screen until the sign-in page arrives.
- `useNavigationPending()`: `true` while any of them is pending. `NavigationLoader` reads it.
- `store/`: the state for `useSyncExternalStore`. Each reporter has an id, so two navigations at once keep the loader until the last one ends. The server value is `false`.

- `NavigationLoader` (prop `label`, translated by the caller): the Figma loader ([`Loader`](../components/Loader/README.md)) in the middle of the screen over the dimmed page (`--color-overlay`, the layer of the modals). `app/[locale]/layout.tsx` renders it once with `common.loading`, so the signed-in pages and the sign-in pages both have it. It shows only after 150 ms (`NAVIGATION_LOADER_DELAY_MS`, `useShowAfterDelay`), so a normal navigation, about 50 ms, never flashes it. The layer takes the clicks, so a second click cannot start a second navigation. The size and the dim layer come from a Figma frame that is not in `docs/images/figma`; the values were read from a screenshot of it.

Pattern: [Next.js, `useLinkStatus`](https://nextjs.org/docs/app/api-reference/functions/use-link-status).
