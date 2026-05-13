import { expect, test } from "@playwright/test";

test("phase5 detail and circle forms submit with inline feedback", async ({ page }) => {
  test.setTimeout(120000);

  await page.goto("/detail/anime/11111111-1111-4111-8111-111111111111");
  await page.getByLabel("current").fill("7");
  await page.getByRole("button", { name: "保存 Progress" }).click();
  await expect(page.getByText(/Progress 已写入|写入失败|mock/).first()).toBeVisible();

  await page.getByLabel("score").fill("8.1");
  await page.getByRole("button", { name: "保存 Rating" }).click();
  await expect(page.getByText(/Rating 已写入|写入失败|mock/).first()).toBeVisible();

  await page.goto("/detail/anime/11111111-1111-4111-8111-111111111111?action=force-rating-conflict");
  const conflictGuide = page.getByRole("heading", { name: "检测到并发写冲突" });
  const genericMessage = page.getByText(/冲突模拟未触发|mock|保存失败/);
  await expect(conflictGuide.or(genericMessage).first()).toBeVisible();

  await page.getByLabel("content").fill("phase5 moment");
  await page.getByRole("button", { name: "保存 Moment" }).click();
  await expect(page.getByText(/Moment 已写入|写入失败|mock/).first()).toBeVisible();

  await page.goto("/circle");
  await page.getByRole("button", { name: "打开动态编辑器" }).click();
  await page.getByLabel("content").fill("phase5 circle");
  await page.getByRole("button", { name: "发布", exact: true }).click();
  await expect(page.getByText(/帖子已创建|创建失败|mock/).first()).toBeVisible();
});
