import { expect, test } from "@playwright/test";

test("settings exposes real source and cloud storage controls", async ({ page }) => {
  test.setTimeout(90000);

  await page.goto("/settings?tab=discoverSources");
  await expect(page.getByRole("heading", { name: "发现来源", exact: true })).toBeVisible();
  await expect(page.getByText("决定发现页先从哪里拿结果，也可以临时关掉不想用的来源。")).toBeVisible();
  await expect(page.getByText("漫画来源配置", { exact: true })).toBeVisible();
  await expect(page.getByText("导入从 Venera 导出的来源设置，只保存来源地址和登录信息，不复制源脚本。", { exact: true })).toBeVisible();
  await expect(page.getByText("动画", { exact: true })).toBeVisible();
  await expect(page.getByText(/当前启用顺序：.*AniList \/ Bangumi/)).toBeVisible();
  await expect(page.getByText("来源顺序由源目录决定：")).toHaveCount(0);
  await expect(page.getByText("漫画来源配置 · 版本 1.1.0", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("RSS 更新来源", { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/Venera:|animeko:|manual:/)).toHaveCount(0);
  await expect(page.getByText("mangadex", { exact: true })).toHaveCount(0);
  await expect(page.getByText("image_search", { exact: true })).toHaveCount(0);
  await expect(page.getByLabel("来源能力：搜索、简介、章节、图片、图片质量").first()).toBeVisible();
  await expect(page.getByText("搜索简介章节图片图片质量", { exact: true })).toHaveCount(0);
  await expect(page.getByText("可搜索", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("RSS 可搜索", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("使用内置配置", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("已可搜", { exact: true })).toHaveCount(0);
  await expect(page.getByText("RSS 已可搜", { exact: true })).toHaveCount(0);
  await expect(page.getByText("内置源配置", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "导出漫画源配置" })).toBeVisible();
  await expect(page.locator('input[placeholder="Base URL / API 域名"]')).toHaveCount(0);
  await expect(page.locator('input[placeholder*="https://demo.example.org"]')).toHaveCount(0);
  const discoverSourcesText = await page.locator("body").innerText();
  expect(discoverSourcesText).not.toContain("apiapiKey");
  expect(discoverSourcesText).not.toContain("refreshDomains");
  expect(discoverSourcesText).not.toContain("preferred_domain");
  expect(discoverSourcesText).not.toContain("image_quality");
  await expect(page.getByText("访问密钥").first()).toBeVisible();
  await expect(page.getByText("图片质量").first()).toBeVisible();

  await page.goto("/settings?tab=cloudStorage");
  await expect(page.getByRole("heading", { name: "云存储", exact: true })).toBeVisible();
  await expect(page.getByText("上传位置", { exact: true })).toBeVisible();
  await expect(page.getByText("普通内容默认保存到哪里：", { exact: true })).toBeVisible();
  await expect(page.getByText("支持网页登录授权", { exact: false })).toBeVisible();
  await expect(page.getByText("当前浏览器授权状态", { exact: false })).toBeVisible();
  await expect(page.getByText("夸克网盘", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "保存上传位置" })).toBeVisible();
  await expect(page.getByText("敏感内容单独去向：", { exact: true })).toBeVisible();
  await expect(page.getByText("quarkbaidu", { exact: true })).toHaveCount(0);
  await expect(page.getByText("夸克网盘百度网盘", { exact: true })).toHaveCount(0);
  await expect(page.getByText("nsfw-dedicated", { exact: true })).toHaveCount(0);
  await expect(page.getByText("已接 OAuth", { exact: true })).toHaveCount(0);
  await expect(page.getByText(/Client ID 配好后|当前浏览器 token|Microsoft Graph 文件 API 完整|官方 Web API|API 成熟/)).toHaveCount(0);
  await expect(page.locator('input[placeholder="Google OAuth Client ID"]')).toHaveCount(0);

  await expect(page.getByText("写入表单（Phase 5.1）")).toHaveCount(0);
  await expect(page.getByText("保存 Cloud Provider")).toHaveCount(0);
  await expect(page.getByText("保存 Discover Source")).toHaveCount(0);
});
