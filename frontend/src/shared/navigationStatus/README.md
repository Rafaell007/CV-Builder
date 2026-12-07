# Navigation status

Tells the app that a navigation waits for its page, so the app can show the loader.

**Why it exists.** On a client navigation Next.js keeps the old page on screen until the new one is ready (see the comment in `app/[locale]/(app)/layout.tsx`). The `Suspense` fallback does not show, so a click on a link looked like nothing happened. This module is the signal for the loader.

- `NavigationPendingReporter`: place it inside a `Link`. It uses `useLinkStatus` and reports while that link is pending. The `Link` of `@/shared/i18n` already contains it, so every app link reports.
- `useTrackedNavigation()`: for a navigation that is not a link (a click on a table row). `navigate(() => router.push(path))` runs it in a transition that counts as pending. It returns React's `startTransition`.
- `useNavigationPending()`: `true` while any of them is pending. `NavigationLoader` of the app shell reads it.
- `store/`: the state for `useSyncExternalStore`. Each reporter has an id, so two navigations at once keep the loader until the last one ends. The server value is `false`.

Not in this module: the loader itself ([`Loader`](../components/Loader/README.md)) and the delay and overlay (`NavigationLoader`, [app shell](../../features/app-shell/README.md)).

Pattern: [Next.js, `useLinkStatus`](https://nextjs.org/docs/app/api-reference/functions/use-link-status).
