import { expect, test } from "@playwright/test";

test("phase5 album folder form submits with inline feedback", async ({ page }) => {
  test.setTimeout(120000);

  await page.goto("/album");
  await expect(page.getByRole("heading", { name: "素材从记录里来", exact: true })).toBeVisible();
  await page.getByLabel("目录名称").fill(`phase5-folder-${Date.now()}`);
  await page.getByRole("button", { name: "创建目录" }).click();
  await expect(page.getByText(/目录已创建|创建失败|无法连接后端/).first()).toBeVisible();
  await expect(page.locator('a[href*="create-demo-asset"]')).toHaveCount(0);
  await expect(page.locator('a[href*="create-folder-demo"]')).toHaveCount(0);
});
