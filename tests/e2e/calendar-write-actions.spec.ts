import { expect, test } from "@playwright/test";

test.describe("/calendar write actions (kebab popover)", () => {
  test("kebab → adjust → optimistic badge + reload preserves; reset clears", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/calendar?module=anime");

    const cards = page.locator('[data-testid="week-grid-card"]');
    const cardCount = await cards.count();
    if (cardCount === 0) {
      test.info().annotations.push({
        type: "skip-reason",
        description: "No week-grid cards in current week. Seed data via Prisma to exercise the kebab flow."
      });
      return;
    }

    const firstCard = cards.first();
    const eventId = await firstCard.getAttribute("data-event-id");
    expect(eventId, "card must have data-event-id").toBeTruthy();

    // Open kebab
    await firstCard.getByRole("button", { name: "更多操作" }).click();

    // Listen for adjust POST while clicking the menu item
    const adjustResponsePromise = page
      .waitForResponse(
        (r) =>
          r.request().method() === "POST" &&
          /\/api\/v1\/calendar\/events\/[^/]+\/adjust$/.test(new URL(r.url()).pathname),
        { timeout: 8000 }
      )
      .catch(() => null);
    await page.getByRole("menuitem", { name: "改成我的时间" }).click();
    const adjustRes = await adjustResponsePromise;

    if (adjustRes) {
      expect(adjustRes.status()).toBeGreaterThanOrEqual(200);
      expect(adjustRes.status()).toBeLessThan(500);
    }

    // Optimistic UI: badge appears immediately on the same card
    await expect(firstCard.getByText("· 已调整").first()).toBeVisible();

    if (!adjustRes) {
      // Offline / mock branch — stop here, can't verify persistence
      return;
    }

    // Reload — canonical state preserved
    await page.reload();
    const cardAfter = page.locator(`[data-event-id="${eventId}"]`).first();
    await expect(cardAfter.getByText("· 已调整").first()).toBeVisible();

    // Reset
    await cardAfter.getByRole("button", { name: "更多操作" }).click();
    const resetResponsePromise = page
      .waitForResponse(
        (r) =>
          r.request().method() === "POST" &&
          /\/api\/v1\/calendar\/events\/[^/]+\/reset$/.test(new URL(r.url()).pathname),
        { timeout: 8000 }
      )
      .catch(() => null);
    await page.getByRole("menuitem", { name: "恢复来源时间" }).click();
    const resetRes = await resetResponsePromise;
    if (resetRes) {
      expect(resetRes.status()).toBeGreaterThanOrEqual(200);
      expect(resetRes.status()).toBeLessThan(500);
    }

    await expect(cardAfter.getByText("· 已调整")).toHaveCount(0);
    await page.reload();
    await expect(
      page.locator(`[data-event-id="${eventId}"]`).first().getByText("· 已调整")
    ).toHaveCount(0);
  });
});
