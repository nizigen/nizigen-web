import { expect, test } from "@playwright/test";

test("phase4 write failure paths are surfaced (404 / 409)", async ({ page }) => {
  test.setTimeout(90000);

  await page.goto("/circle?action=delete-post&id=00000000-0000-4000-8000-000000000000");
  await expect(page.getByText(/NOT_FOUND|操作失败|mock/).first()).toBeVisible();

  await page.goto("/detail/anime/11111111-1111-4111-8111-111111111111?action=force-rating-conflict");
  await expect(page.getByText(/OPTIMISTIC_LOCK_CONFLICT|保存失败|mock/).first()).toBeVisible();
});
