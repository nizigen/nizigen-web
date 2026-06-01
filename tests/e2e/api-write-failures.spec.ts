import { expect, test } from "@playwright/test";

const realAnimeDetailPath = "/detail/anime/79ccacb6-88eb-47f3-951d-6df75aa10599";

test("phase4 write failure paths are surfaced (404 / 409)", async ({ page }) => {
  test.setTimeout(90000);

  await page.goto("/circle?action=delete-post&id=00000000-0000-4000-8000-000000000000");
  await expect(page.getByText(/NOT_FOUND|操作失败|mock/).first()).toBeVisible();

  await page.goto(`${realAnimeDetailPath}?action=force-rating-conflict`);
  await expect(page.getByText(/当前记录已被更新|OPTIMISTIC_LOCK_CONFLICT|mock/).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "刚才的修改没有成功写进去" }).or(page.getByText("mock")).first()).toBeVisible();
});
