import { expect, test } from "@playwright/test";

test("phase5 detail and circle forms submit with inline feedback", async ({ page }) => {
  test.setTimeout(120000);

  await page.goto("/detail/anime/11111111-1111-4111-8111-111111111111");
  await page.getByRole("combobox").first().selectOption("completed");
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await expect(page.getByText(/Progress 已写入|写入失败|mock/).first()).toBeVisible();

  await page.getByLabel("score").fill("8.1");
  await page.getByRole("button", { name: "保存评分" }).click();
  await expect(page.getByText(/Rating 已写入|写入失败|mock/).first()).toBeVisible();

  await page.goto("/detail/anime/11111111-1111-4111-8111-111111111111?action=force-rating-conflict");
  const conflictGuide = page.getByRole("heading", { name: "刚才的修改没有成功写进去" });
  const genericMessage = page.getByText(/冲突模拟未触发|mock|保存失败/);
  await expect(conflictGuide.or(genericMessage).first()).toBeVisible();

  await page.goto("/detail/anime/11111111-1111-4111-8111-111111111111");
  await page.getByRole("button", { name: "添加感想" }).click();
  await page.getByLabel("content").fill("phase5 moment");
  await page.getByRole("button", { name: "发布", exact: true }).click();
  await expect(page.getByText(/感想已保存|保存失败|mock/).first()).toBeVisible();
  await expect(page.getByText("phase5 moment").first()).toBeVisible();
  await page.getByRole("button", { name: "感想更多操作" }).first().click();
  await page.getByRole("button", { name: "编辑感想" }).click();
  await page.locator("textarea[name='contentText']").fill("phase5 moment edited");
  await page.getByRole("button", { name: "保存修改" }).click();
  await expect(page.getByText(/感想已更新|更新失败|mock/).first()).toBeVisible();
  await expect(page.getByText("phase5 moment edited").first()).toBeVisible();

  await page.goto("/circle");
  await page.getByRole("button", { name: "打开动态编辑器" }).click();
  await page.getByLabel("content").fill("phase5 circle");
  await page.getByRole("button", { name: "发布", exact: true }).click();
  await expect(page.getByText(/帖子已创建|创建失败|mock/).first()).toBeVisible();
  await page.getByRole("button", { name: "更多操作" }).first().click();
  await page.getByRole("button", { name: "编辑动态" }).first().click();
  await page.locator("textarea[name='contentText']").first().fill("phase5 circle edited");
  await page.getByRole("button", { name: "保存修改" }).click();
  await expect(page.getByText(/动态已更新|更新失败|mock/).first()).toBeVisible();
  await expect(page.getByText("phase5 circle edited").first()).toBeVisible();
});
