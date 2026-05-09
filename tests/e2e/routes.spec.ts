import { expect, test } from "@playwright/test";

const fallbackRoutes = [
  "/circle",
  "/album",
  "/album/trash",
  "/share/circle/demo-token",
  "/edit/anime/demo-id",
  "/create/anime"
];

test("root redirects to dashboard", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("dashboard renders module sections", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "首页 Dashboard" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "收藏快照" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "最近追番" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "今日更新" })).toBeVisible();
});

test("library overview and category page render", async ({ page }) => {
  await page.goto("/library");
  await expect(page.getByRole("heading", { name: "内容库" })).toBeVisible();
  await page.getByRole("link", { name: /anime/i }).click();
  await expect(page).toHaveURL(/\/library\/anime$/);
  await expect(page.getByRole("heading", { name: "内容库 / anime" })).toBeVisible();
  await expect(page.getByText("红榜 Top 10")).toBeVisible();
  await expect(page.getByText("黑榜 Bottom 10")).toBeVisible();
});

test("detail page renders shared frame and module semantics", async ({ page }) => {
  await page.goto("/detail/anime/a1");
  await expect(page.getByRole("heading", { name: "地狱乐 第二季" })).toBeVisible();
  await expect(page.getByText("Progress / Status 操作区")).toBeVisible();
  await expect(page.getByText("Moments（私有日记）")).toBeVisible();
  await expect(page.getByText("Anime 语义")).toBeVisible();
});

test("discover module/source/search flow", async ({ page }) => {
  await page.goto("/discover/anime");
  await expect(page.getByRole("heading", { name: "发现 / anime" })).toBeVisible();
  await page.getByRole("link", { name: "anilist" }).click();
  await expect(page).toHaveURL(/source=anilist/);
  await page.getByPlaceholder("搜索标题").fill("鬼人");
  await page.getByRole("button", { name: "搜索" }).click();
  await expect(page.getByText("鬼人幻灯抄")).toBeVisible();
});

test("calendar axis/view/date and future actions", async ({ page }) => {
  await page.goto("/calendar");
  await expect(page.getByRole("heading", { name: "日历" })).toBeVisible();
  await page.getByRole("link", { name: "future" }).click();
  await expect(page).toHaveURL(/axis=future/);
  await page.getByRole("link", { name: "agenda view" }).click();
  await expect(page).toHaveURL(/view=agenda/);
  await page.getByRole("link", { name: "adjust datetime" }).first().click();
  await expect(page.getByText("当前为模拟操作提示：adjust")).toBeVisible();
});

test("mine private/share views", async ({ page }) => {
  await page.goto("/mine");
  await expect(page.getByRole("heading", { name: "我的" })).toBeVisible();
  await page.getByRole("link", { name: "预览公开视图" }).click();
  await expect(page).toHaveURL(/\/mine\/share$/);
  await expect(page.getByRole("heading", { name: "我的 / 分享视图" })).toBeVisible();
});

test("settings renders seven categories", async ({ page }) => {
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "设置" })).toBeVisible();
  await expect(page.getByText("Discover Sources Priority")).toBeVisible();
  await expect(page.getByText("Cloud Storage Lanes")).toBeVisible();
  await expect(page.getByRole("heading", { name: "General", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Appearance", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Notifications", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Data & Backup", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Discover Sources", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Account & Security", exact: true })).toBeVisible();
});

for (const route of fallbackRoutes) {
  test(`route renders fallback content: ${route}`, async ({ page }) => {
    await page.goto(route);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expect(page.getByText("内容准备中")).toBeVisible();
  });
}
