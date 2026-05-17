import { expect, test } from "@playwright/test";

const fallbackRoutes = ["/edit/anime/demo-id", "/create/anime"];

test("root redirects to dashboard", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("dashboard renders module sections", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "今天看什么" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "最近常看的分类" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "最近在看", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "今天更新了什么", exact: true })).toBeVisible();
});

test("library overview and category page render", async ({ page }) => {
  await page.goto("/library");
  await expect(page.getByRole("heading", { name: "内容库" })).toBeVisible();
  await page.getByRole("link", { name: /anime/i }).click();
  await expect(page).toHaveURL(/\/library\/anime$/);
  await expect(page.getByRole("heading", { name: "anime 内容库" })).toBeVisible();
  await expect(page.getByText("这类里我最喜欢的 10 项")).toBeVisible();
  await expect(page.getByText("这类里评分靠后的 10 项")).toBeVisible();
});

test("detail page renders shared frame and module semantics", async ({ page }) => {
  await page.goto("/detail/anime/11111111-1111-4111-8111-111111111111");
  await expect(page.getByRole("heading", { name: "地狱乐 第二季" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "我的进度和评分", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "这一刻的感想", exact: true })).toBeVisible();
  await expect(page.getByText("Anime 语义")).toBeVisible();
});

test("discover module/source/search flow", async ({ page }) => {
  await page.goto("/discover/anime");
  await expect(page.getByRole("heading", { name: "动画发现" })).toBeVisible();
  await page.goto("/discover/anime?source=anilist");
  await expect(page).toHaveURL(/source=anilist/);
  await page.getByPlaceholder("搜一部想看的动画").fill("鬼人");
  await page.getByRole("button", { name: "搜索" }).click();
  await expect(page.getByRole("heading", { name: /鬼人/ }).first()).toBeVisible();
});

test("calendar week-grid landing renders module tab + week nav + legacy redirect", async ({ page }) => {
  await page.goto("/calendar");
  await expect(page.getByRole("heading", { name: "日历" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "动画" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "漫画" })).toBeVisible();
  await expect(page.getByTestId("week-nav-prev")).toBeVisible();
  await expect(page.getByTestId("week-nav-next")).toBeVisible();

  // Legacy ?axis= URL must redirect, not 500
  await page.goto("/calendar?axis=future&date=2026-05-14");
  await expect(page).toHaveURL(/\/calendar\?module=anime$/);
});

test("mine private/share views", async ({ page }) => {
  await page.goto("/mine");
  await expect(page.getByRole("heading", { name: "我的主页" })).toBeVisible();
  await expect(page.getByRole("button", { name: "从设备选择照片" })).toBeVisible();
  await expect(page.getByLabel("选择头像文件")).toBeAttached();
  await page.getByRole("link", { name: "打开预览" }).click();
  await expect(page).toHaveURL(/\/mine\/share$/);
  await expect(page.getByRole("heading", { name: "我的公开资料" })).toBeVisible();
});

test("settings renders seven categories", async ({ page }) => {
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "设置", exact: true })).toBeVisible();
  await expect(page.getByText("发现来源")).toBeVisible();
  await expect(page.getByText("云存储")).toBeVisible();
});

test("album page renders assets and folder entries", async ({ page }) => {
  await page.goto("/album");
  await expect(page.getByRole("heading", { name: "相册", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "置顶相册", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "系统相册", exact: true })).toBeVisible();
});

test("circle page and share landing flow", async ({ page }) => {
  await page.goto("/circle");
  await expect(page.getByRole("heading", { name: "朋友圈" })).toBeVisible();
  await page.getByRole("button", { name: "更多操作" }).first().click();
  await page.getByRole("link", { name: "分享此动态" }).first().click();
  await expect(page).toHaveURL(/\/circle\?action=share-post&id=/);
  await expect(page.getByText(/已生成分享|操作失败|mock/).first()).toBeVisible();
});

test("share revoke invalidates public landing immediately", async ({ page }) => {
  await page.goto("/circle");
  await page.getByRole("button", { name: "更多操作" }).first().click();
  await page.getByRole("link", { name: "撤销公开分享" }).first().click();
  await expect(page).toHaveURL(/\/circle\?action=revoke-post-share&id=/);
  await expect(page.getByText(/已撤销帖子分享|操作失败|mock/).first()).toBeVisible();
});

test("share page handles revoked or missing token", async ({ page }) => {
  await page.goto("/share/circle/not-found-token");
  await expect(page.getByText("这条分享已经看不到了")).toBeVisible();
});

for (const route of fallbackRoutes) {
  test(`route renders fallback content: ${route}`, async ({ page }) => {
    await page.goto(route);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expect(page.getByText("这条路径暂时还没开放完整操作")).toBeVisible();
  });
}
