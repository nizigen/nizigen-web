import { expect, test } from "@playwright/test";

test("phase5 mine forms submit with inline feedback", async ({ page }) => {
  test.setTimeout(90000);

  await page.goto("/mine");
  await page.getByPlaceholder("一句话介绍").fill("Phase5 headline");
  await page.getByPlaceholder("一句话介绍").blur();
  await expect(page.getByText(/保存中|已保存|保存失败|mock/).first()).toBeVisible();

  await page.getByLabel("启用公开页").click();
  await expect(page.getByText(/保存中|已保存|保存失败|mock/).first()).toBeVisible();
});
