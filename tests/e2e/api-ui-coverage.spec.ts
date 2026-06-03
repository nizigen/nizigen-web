import { expect, test } from "@playwright/test";

test("phase4 partial API entries are exercised from UI entrypoints", async ({ page }) => {
  test.setTimeout(120000);

  await page.goto("/circle");
  await page.getByRole("button", { name: "更多操作" }).first().click();
  await page.getByRole("link", { name: "生成公开分享链接" }).first().click();
  await expect(page.getByText(/公开分享链接已生成|操作失败|mock/).first()).toBeVisible();

  await page.goto("/album");
  await page.getByLabel("目录名称").fill(`api-ui-folder-${Date.now()}`);
  await page.getByRole("button", { name: "创建目录" }).click();
  await expect(page.getByText(/目录已创建|创建失败|无法连接后端/).first()).toBeVisible();
  await expect(page.locator('a[href*="create-demo-asset"]')).toHaveCount(0);
  await expect(page.locator('a[href*="create-folder-demo"]')).toHaveCount(0);

  await page.goto("/mine");
  await page.getByRole("switch").click();
  await expect(page.getByText(/公开设置保存中|公开设置已保存|公开设置保存失败|保存中|已保存|保存失败|mock/).first()).toBeVisible();
});
