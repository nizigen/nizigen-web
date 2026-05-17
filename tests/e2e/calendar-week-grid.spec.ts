import { expect, test } from "@playwright/test";

test.describe("/calendar week-grid landing", () => {
  test("renders 7 day columns on desktop with today data-attribute set", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/calendar");
    const dayColumns = page.locator('[data-testid^="day-col-"]');
    await expect(dayColumns).toHaveCount(7);
    const todayCols = page.locator('[data-testid^="day-col-"][data-is-today="true"]');
    await expect(todayCols).toHaveCount(1);
    await expect(todayCols.getByText("今天")).toBeVisible();
  });

  test("module tab switches between anime and comic via URL", async ({ page }) => {
    await page.goto("/calendar?module=anime");
    await page.getByRole("tab", { name: "漫画" }).click();
    await expect(page).toHaveURL(/[?&]module=comic/);
    await page.getByRole("tab", { name: "动画" }).click();
    await expect(page).toHaveURL(/[?&]module=anime/);
  });

  test("prev/next week navigation appends ?week= param", async ({ page }) => {
    await page.goto("/calendar?module=anime");
    const initialUrl = page.url();
    await page.getByTestId("week-nav-prev").click();
    await expect(page).toHaveURL(/[?&]week=\d{4}-W\d{2}/);
    expect(page.url()).not.toBe(initialUrl);

    await page.getByTestId("week-nav-next").click();
    await expect(page).toHaveURL(/[?&]week=\d{4}-W\d{2}/);
  });

  test("回到本周 link clears ?week= parameter", async ({ page }) => {
    await page.goto("/calendar?module=anime&week=2026-W18");
    await page.getByTestId("week-nav-today").click();
    await expect(page).toHaveURL(/\/calendar\?module=anime$/);
  });

  test("legacy ?axis= URL redirects to /calendar?module=anime", async ({ page }) => {
    await page.goto("/calendar?axis=future&date=2026-05-14");
    await expect(page).toHaveURL(/\/calendar\?module=anime$/);
  });

  test("mobile stack: today section open by default, others closed", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/calendar?module=anime");

    const sections = page.locator('details[data-testid^="day-section-"]');
    await expect(sections).toHaveCount(7);

    const todaySection = page.locator('details[data-testid^="day-section-"][data-is-today="true"]');
    await expect(todaySection).toHaveCount(1);

    const openCount = await sections.evaluateAll(
      (els) => els.filter((e) => (e as HTMLDetailsElement).open).length
    );
    expect(openCount).toBe(1);
  });
});
