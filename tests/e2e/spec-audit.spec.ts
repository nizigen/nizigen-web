import { expect, test } from "@playwright/test";

test("spec compliance audit (key MVP requirements)", async ({ page }) => {
  test.setTimeout(120000);
  const routes = [
    "/dashboard",
    "/library",
    "/discover",
    "/calendar",
    "/circle",
    "/album",
    "/mine",
    "/settings",
    "/share/circle/share-11111111-1111-4111-8111-111111111199?reset=1",
    "/detail/anime/11111111-1111-4111-8111-111111111111",
    "/edit/anime/demo-id",
    "/create/anime"
  ];

  for (const route of routes) {
    await page.goto(route);
    await expect.soft(page.getByRole("heading").first(), `route reachable: ${route}`).toBeVisible();
  }

  await page.goto("/dashboard");
  for (const label of ["首页", "内容库", "发现", "日历", "朋友圈", "相册", "我的", "设置"]) {
    await expect.soft(page.getByRole("link", { name: label, exact: true }), `top nav: ${label}`).toBeVisible();
  }
  await expect.soft(page.locator('button[aria-label^="slide "]'), "dashboard hero indicators = 3").toHaveCount(3);
  await expect.soft(page.getByRole("button", { name: "next slide" })).toBeVisible();
  await expect.soft(page.getByText("本周观看时长")).toBeVisible();
  await expect.soft(page.getByText("本月观看时长")).toBeVisible();
  await expect.soft(page.getByRole("heading", { name: "今日更新" })).toBeVisible();

  await page.goto("/library/anime");
  await expect.soft(page.getByText("最近更新")).toBeVisible();
  await expect.soft(page.getByText("评分排序")).toBeVisible();
  await expect.soft(page.getByText(/status/i), "library has status filter").toBeVisible();
  await expect.soft(page.getByText(/tags/i), "library has tags filter").toBeVisible();
  await expect.soft(page.getByText(/score range/i), "library has score range filter").toBeVisible();
  await expect.soft(page.getByText(/year/i), "library has year filter").toBeVisible();

  await page.goto("/detail/anime/11111111-1111-4111-8111-111111111111");
  await expect.soft(page.getByText("Progress / Status 操作区")).toBeVisible();
  await expect.soft(page.getByText("Moments（私有日记）")).toBeVisible();
  await expect.soft(page.getByText(/推荐/)).toBeVisible();
  await expect.soft(page.locator('input[type="range"]'), "detail has rating slider").toHaveCount(1);
  await expect.soft(page.locator('input[type="number"]'), "detail has rating numeric input").toHaveCount(4);

  await page.goto("/discover");
  await expect.soft(page).toHaveURL(/\/discover\/anime/);

  await page.goto("/calendar");
  await expect.soft(page.getByRole("link", { name: "past" })).toBeVisible();
  await expect.soft(page.getByRole("link", { name: "future" })).toBeVisible();
  await page.getByRole("link", { name: "future" }).click();
  await expect.soft(page.getByRole("link", { name: "adjust datetime" }).first()).toBeVisible();
  await expect.soft(page.getByRole("link", { name: "reset to source time" }).first()).toBeVisible();

  await page.goto("/mine/share");
  await expect.soft(page.getByText("角色:")).toBeVisible();
  await expect.soft(page.getByText("IP:")).toBeVisible();
  await expect.soft(page.getByText("风格:")).toBeVisible();

  await page.goto("/settings");
  for (const section of [
    "General",
    "Appearance",
    "Notifications",
    "Data & Backup",
    "Discover Sources",
    "Account & Security",
    "Cloud Storage"
  ]) {
    await expect.soft(page.getByRole("heading", { name: section, exact: true }).first(), `settings section: ${section}`).toBeVisible();
  }
});
