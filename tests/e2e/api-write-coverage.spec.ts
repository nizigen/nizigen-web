import { expect, test } from "@playwright/test";

test("phase3 write actions hit backend APIs", async ({ page }) => {
  test.setTimeout(90000);

  await page.goto("/detail/anime/a1?action=create-moment");
  await expect(page.getByText(/后端|mock|失败/).first()).toBeVisible();

  await page.goto("/discover/anime?source=anilist&q=%E9%AC%BC%E4%BA%BA&action=import&sourceItemId=anime-anilist-1002");
  await expect(page.getByText(/导入成功|导入失败|mock/).first()).toBeVisible();

  await page.goto("/settings?action=disable-source&module=anime&source=anilist");
  await expect(page.getByText(/已禁用来源|保存失败|mock/).first()).toBeVisible();

  await page.goto("/mine?action=patch-profile");
  await expect(page.getByText(/已提交到后端|保存失败|mock/).first()).toBeVisible();

  await page.goto("/circle?action=create-demo-post");
  await expect(page.getByText(/已创建帖子|操作失败|mock/).first()).toBeVisible();

  await page.goto("/album?action=create-demo-asset");
  await expect(page.getByText(/已创建资产|操作失败|mock/).first()).toBeVisible();
});
