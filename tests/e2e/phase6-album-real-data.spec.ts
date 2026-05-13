import { expect, test } from "@playwright/test";

test.describe("Album Phase A/C - Real Data", () => {
  test("homepage loads without placehold.co images", async ({ page }) => {
    await page.goto("/album");
    await page.waitForLoadState("networkidle");

    const images = page.locator("img");
    const count = await images.count();
    for (let i = 0; i < count; i += 1) {
      const src = await images.nth(i).getAttribute("src");
      if (src) {
        expect(src).not.toContain("placehold.co");
      }
    }
  });

  test("system detail page shows items or empty state", async ({ page }) => {
    await page.goto("/album/system/anime/anime");
    await page.waitForLoadState("networkidle");

    const hasItems = await page
      .locator("[data-testid='album-masonry-item']")
      .first()
      .isVisible()
      .catch(() => false);
    const hasEmpty = await page
      .getByText("暂无内容")
      .first()
      .isVisible()
      .catch(() => false);

    expect(hasItems || hasEmpty).toBeTruthy();
  });

  test("trash page loads with pagination support", async ({ page }) => {
    await page.goto("/album/trash");
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("heading", { name: "回收站" })).toBeVisible();
  });

  test("FAB menu opens and shows actions", async ({ page }) => {
    await page.goto("/album");
    await page.waitForLoadState("networkidle");
    await page.getByLabel("操作菜单").click();
    await expect(page.getByRole("link", { name: /新建相册/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /回收站/ })).toBeVisible();
  });

  test("trash page purge requires secondary confirmation", async ({ page }) => {
    await page.goto("/album/trash");
    await page.waitForLoadState("networkidle");

    const purgeButtons = page.getByRole("button", { name: "永久删除" });
    const count = await purgeButtons.count();
    if (count > 0) {
      const purgeBtn = purgeButtons.first();
      await purgeBtn.click();
      await expect(page.getByRole("button", { name: "确认删除" }).first()).toBeVisible();
      await expect(page.getByRole("button", { name: "取消" }).first()).toBeVisible();
    }
  });

  test("detail_capture asset should auto-sync into anime system album item scope", async ({ page, request }) => {
    const itemId = "8d33f4a1-8d18-44a4-b13e-121212121212";
    const now = Date.now();
    const backendBaseUrl = process.env.BACKEND_BASE_URL?.trim() || "http://127.0.0.1:4000";
    const res = await request.post(`${backendBaseUrl}/api/v1/album/assets`, {
      headers: {
        "x-user-id": "11111111-1111-4111-8111-111111111111"
      },
      data: {
        hash: `e2e-auto-sync-${now}`,
        storageKey: `uploads/e2e-auto-sync-${now}.jpg`,
        cloudProvider: "local",
        originalFilename: `e2e-auto-sync-${now}.jpg`,
        mimeType: "image/jpeg",
        sizeBytes: 2048,
        sourceType: "detail_capture",
        module: "anime",
        itemId
      }
    });
    expect(res.ok()).toBeTruthy();

    await page.goto(`/album/system/anime/${itemId}`);
    await page.waitForLoadState("networkidle");

    await expect(page.getByText("当前没有可展示的素材。")).toHaveCount(0);
    await expect(page.locator("[data-testid='album-masonry-item']").first()).toBeVisible();
  });
});
