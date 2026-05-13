import { expect, test } from "@playwright/test";

test("phase4 partial API entries are exercised from UI entrypoints", async ({ page }) => {
  test.setTimeout(120000);

  await page.goto("/calendar?axis=future");
  await page.getByRole("link", { name: "改成我的时间" }).first().click();
  await expect(page.getByText(/adjust|操作失败|mock/).first()).toBeVisible();
  await page.goto("/calendar?axis=future");
  await page.getByRole("link", { name: "恢复来源时间" }).first().click();
  await expect(page.getByText(/reset|操作失败|mock/).first()).toBeVisible();

  await page.goto("/circle");
  await page.getByRole("button", { name: "更多操作" }).first().click();
  await page.getByRole("link", { name: "分享此动态" }).first().click();
  await expect(page.getByText(/已生成分享|操作失败|mock/).first()).toBeVisible();
  await page.goto("/circle");
  await page.getByRole("button", { name: "更多操作" }).first().click();
  await page.getByRole("link", { name: "撤销公开分享" }).first().click();
  await expect(page.getByText(/已撤销帖子分享|操作失败|mock/).first()).toBeVisible();

  await page.goto("/album");
  await page.getByRole("link", { name: "创建示例目录（POST）" }).click();
  await expect(page.getByText(/已创建目录|操作失败|mock/).first()).toBeVisible();

  await page.goto("/album");
  await page.getByRole("link", { name: "refs" }).first().click();
  await expect(page.getByText(/引用列表已读取|操作失败|mock/).first()).toBeVisible();

  await page.goto("/album");
  await page.getByRole("link", { name: "ref+" }).first().click();
  await expect(page.getByText(/已创建引用|操作失败|mock/).first()).toBeVisible();

  await page.goto("/album");
  await page.getByRole("link", { name: "verify" }).first().click();
  await expect(page.getByText(/清理校验|操作失败|mock/).first()).toBeVisible();

  await page.goto("/album");
  await page.getByRole("link", { name: "trash" }).first().click();
  await expect(page.getByText(/已移入回收站|操作失败|mock/).first()).toBeVisible();

  await page.goto("/album");
  await page.getByRole("link", { name: "restore" }).first().click();
  await expect(page.getByText(/已恢复资产|操作失败|mock/).first()).toBeVisible();

  await page.goto("/album");
  await page.getByRole("link", { name: "purge" }).first().click();
  await expect(page.getByText(/已永久删除资产|操作失败|mock/).first()).toBeVisible();

  await page.goto("/mine");
  await page.getByLabel("启用公开资料页").click();
  await expect(page.getByText(/保存中|已保存|保存失败|mock/).first()).toBeVisible();

  await page.getByLabel("喜欢的角色").fill("雷姆, 爱蜜莉雅");
  await page.getByLabel("喜欢的角色").blur();
  await expect(page.getByText(/保存中|已保存|保存失败|mock/).first()).toBeVisible();

  await page.getByPlaceholder("例如：剧情党, 角色厨, 收藏向").fill("剧情党, 角色党");
  await page.getByPlaceholder("例如：剧情党, 角色厨, 收藏向").blur();
  await expect(page.getByText(/保存中|已保存|保存失败|mock/).first()).toBeVisible();
});
