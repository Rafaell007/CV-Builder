# PageSkeleton

The placeholder of a whole list page while it loads: the header, the toolbar with the search field, the table header and the rows, in the places and sizes of the real page, so nothing moves when the page arrives.

- **Props:** `label` (accessible name, translated by the caller), `rows` (default 10).
- **Sizes:** header 56 with the breadcrumb at left 20, toolbar 56 with a 320 × 40 search field, table header 59 (58 and its line), rows 73 apart. The columns are the Employees columns in their real widths (avatar, First Name, Last Name, Email, Department, Position, actions 74 wide). On tablet Department and Position are left out and the actions column is 56 wide, as in the table. Measured on the Employees list in the running app at 1440 and 768; the other list pages have the same frame but other columns.
- **Motion:** it fades in over 400 ms and the bars pulse like the rows of [PageState](../PageState/README.md). Without motion (reduced motion) it does neither.
- **Not the same as `PageState`:** `PageState kind="loading"` is the skeleton of the rows inside a table that is already on screen. `PageSkeleton` stands in for the whole page.
- **Detail pages:** it is a list frame. A profile, settings or CV page that loads on its own shows this frame until it arrives; give such a page its own placeholder if that looks wrong.

Used by: `app/[locale]/(app)/layout.tsx`, as the `Suspense` fallback of every signed-in page.
