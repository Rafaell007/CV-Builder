# Toast

Short notifications in the top-right corner after an action ("Skill added", "Could not remove skills"). Built on Radix Toast; `ToastProvider` holds the list, `useToast()` shows a toast.

```tsx
const toast = useToast();
toast.success({ title: t("skillAdded"), description: t("skillAddedText") });
```

- `success`, `error`, `warning`, `info`; `title` is required, `description` optional. Texts are already translated.
- At most 3 at once: a new toast pushes out the oldest. Newest at the bottom, 8px apart, 24px from the top and right edges (the same on every page: no document asks for another place).
- `success`, `warning` and `info` close 5 s after they were shown (`DURATION_BY_VARIANT`, timed by `ToastProvider/useToastTimers`, not by Radix). Nothing pauses the count. Hover, focus, a blurred window and other toasts have no effect on it. Radix paused its own timer on hover, focus and window blur, so a toast could stay on the page for good. `error` stays until the user closes it (WCAG 2.2.1: timing adjustable). × (`closeLabel`), Escape and a swipe left close any toast.
- Screen readers: error toasts are announced at once (Radix `type="foreground"`), the others when the reader is free (`background`), so a success never cuts off an error.
- F8 moves focus to the toasts; Tab then reaches each one and its × button.
- Closing plays an exit animation before the toast leaves the list; with `prefers-reduced-motion` only a short fade.
- While a modal is open, toasts show above it and stay clickable (`pointer-events: auto`), and screen readers still hear them (Radix announces through its own live region). Like the rest of the page, the toast itself is hidden from screen readers and outside the modal's focus trap until the modal closes.
- **Because of that, close the modal when a request fails and the error is a toast.** An error toast stays until closed, and a keyboard user cannot reach it behind an open modal. `Forms/Sample CRUD flow › Delete Fails` shows the pattern for `ConfirmModal` (close it, keep the selection, focus returns to REMOVE; F8 then Tab reaches the toast). Open point for `FormModal`: it stays open after a general (non-field) error so the user can retry, which leaves the error toast unreachable by keyboard until the modal closes. Field errors are inline and are not affected. Decide per page whether a general error should close the form or show an inline message.

`ToastProvider` is rendered once by `app/[locale]/layout.tsx` with the `common.toast` texts; `renderWithProviders` and Storybook's `withAppProviders` render it too, so tests and stories can show toasts. Server Components import it from `@/shared/components/Toast`, not the `@/shared/components` barrel.

**Do not put `{children}` inside `<Toast.Provider>`** (found in the KAN-81 review, 2026-11-05). The Radix viewport updates the provider after hydration. With the page inside the provider, React rendered the page in the browser while the server HTML was still streaming in (`cacheComponents`), so for about 300 ms the DOM held two copies: a hidden `div#S:0` and the live `main`. Users do not see it, but four e2e tests (`getByText` and `getByLabel` found 2 elements) failed. `ToastProvider` therefore renders `{children}` beside `<Toast.Provider>`; the page only needs our own `useToast()` context. `e2e/smoke/render-once.spec.ts` guards this: it records, from before the page loads, how many copies of the page's streamed part the DOM ever held, and fails on 2 (checked against the old code: it fails there). Unit and Storybook tests cannot see it.

Used by: create, update and delete flows on the CRUD pages. Reference: `Toast.stories.tsx` (Storybook "Shared/Toast"). Docs: [docs/design-tokens.md](../../../../../docs/design-tokens.md) (Toast), [Radix Toast](https://www.radix-ui.com/primitives/docs/components/toast).
