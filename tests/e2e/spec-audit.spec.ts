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
  await expect.soft(page.getByRole("heading", { name: "今天更新了什么", exact: true })).toBeVisible();

  await page.goto("/library/anime");
  await expect.soft(page.getByText("最近翻到这里")).toBeVisible();
  await expect.soft(page.getByText("先看高分")).toBeVisible();
  await expect.soft(page.getByText("按状态看"), "library has status filter").toBeVisible();
  await expect.soft(page.getByText("按风格看"), "library has tags filter").toBeVisible();
  await expect.soft(page.getByText("按评分看"), "library has score range filter").toBeVisible();
  await expect.soft(page.getByText("按年份看"), "library has year filter").toBeVisible();

  await page.goto("/detail/anime/11111111-1111-4111-8111-111111111111");
  await expect.soft(page.getByRole("heading", { name: "我的进度和评分", exact: true })).toBeVisible();
  await expect.soft(page.getByRole("heading", { name: "这一刻的感想", exact: true })).toBeVisible();
  await expect.soft(page.getByRole("heading", { name: "接下来可以做什么", exact: true })).toBeVisible();
  await expect.soft(page.locator('input[type="range"]'), "detail has rating slider").toHaveCount(1);
  await expect.soft(page.locator('input[type="number"]'), "detail has rating numeric input").toHaveCount(4);

  await page.goto("/discover");
  await expect.soft(page).toHaveURL(/\/discover\/anime/);

  await page.goto("/calendar");
  await expect.soft(page.getByRole("link", { name: "已经发生" })).toBeVisible();
  await expect.soft(page.getByRole("link", { name: "接下来要追" })).toBeVisible();
  await page.getByRole("link", { name: "接下来要追" }).click();
  await expect.soft(page.getByRole("link", { name: "改成我的时间" }).first()).toBeVisible();
  await expect.soft(page.getByRole("link", { name: "恢复来源时间" }).first()).toBeVisible();

  await page.goto("/mine/share");
  await expect.soft(page.getByText("角色:")).toBeVisible();
  await expect.soft(page.getByText("作品:")).toBeVisible();
  await expect.soft(page.getByText("风格:")).toBeVisible();

  await page.goto("/settings");
  for (const section of ["通用", "外观", "通知", "备份与导入", "发现来源", "账号与安全", "云存储"]) {
    await expect.soft(page.getByText(section, { exact: true }).first(), `settings section: ${section}`).toBeVisible();
  }
});
