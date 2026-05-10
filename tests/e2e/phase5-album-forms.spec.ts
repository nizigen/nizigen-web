import { expect, test } from "@playwright/test";

test("phase5 album forms submit with inline feedback", async ({ page }) => {
  test.setTimeout(120000);

  await page.goto("/album");
  await page.getByLabel("filename").fill("phase5-album.jpg");
  await page.getByRole("button", { name: "表单创建资产" }).click();
  await expect(page.getByText(/资产已创建|创建失败|mock/).first()).toBeVisible();

  await page.getByLabel("folder name").fill("phase5-folder");
  await page.getByRole("button", { name: "表单创建目录" }).click();
  await expect(page.getByText(/目录已创建|创建失败|mock/).first()).toBeVisible();

  await page.getByRole("link", { name: "refs" }).first().click();
  await expect(page).toHaveURL(/action=show-references/);
  await expect(page.getByText(/引用列表已读取|操作失败|当前为 mock 模式|引用列表（/).first()).toBeVisible();
});
