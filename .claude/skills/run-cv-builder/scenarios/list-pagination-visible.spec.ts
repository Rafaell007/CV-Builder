import { mkdirSync, appendFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { ADMIN_EMAIL, signIn } from "../support/signIn";
import { createUser, deleteUsersByName } from "../support/users";

// The page buttons of a list page must be fully visible, with room below, when the page is scrolled to the bottom.
// The seed holds fewer than 11 employees, so the scenario adds 12 to get a second page. Copied into e2e/zz-run-skill/ by run.sh.
const OUT = process.env["RUN_OUT"] ?? "test-results/run-skill";
mkdirSync(OUT, { recursive: true });

test.use({ viewport: { width: 1708, height: 900 } });

test("the page buttons of the Employees list are not cut off at the bottom", async ({
  page,
  context,
}) => {
  await signIn(context, ADMIN_EMAIL);
  try {
    for (let i = 1; i <= 12; i += 1) {
      await createUser(context, { firstName: `Pager${i}`, lastName: "E2ePagination" });
    }
    await page.goto("/en/users");
    await expect(page.getByRole("navigation", { name: /pagination/i })).toBeVisible();
    await checkBottom(page);
  } finally {
    await deleteUsersByName(context, "E2ePagination");
  }
});

async function checkBottom(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.screenshot({ path: `${OUT}/pagination-1-scrolled-to-bottom.png` });

  const metrics = await page.evaluate(() => {
    const nav = document.querySelector("nav[aria-label]:has(button[aria-current='page'])");
    const rect = nav?.getBoundingClientRect();
    const scroller = document.scrollingElement;
    return {
      viewportHeight: window.innerHeight,
      navTop: rect?.top ?? null,
      navBottom: rect?.bottom ?? null,
      scrollTop: scroller?.scrollTop ?? null,
      scrollHeight: scroller?.scrollHeight ?? null,
      clientHeight: scroller?.clientHeight ?? null,
      htmlOverflow: getComputedStyle(document.documentElement).overflowY,
      bodyOverflow: getComputedStyle(document.body).overflowY,
      bodyHeight: document.body.getBoundingClientRect().height,
    };
  });
  appendFileSync(`${OUT}/observations.jsonl`, `${JSON.stringify({ pagination: metrics })}\n`);

  expect(metrics.navBottom).not.toBeNull();
  // Fully inside the viewport, with the 24px of the page padding under it.
  expect(metrics.navBottom!).toBeLessThanOrEqual(metrics.viewportHeight - 24);
}
