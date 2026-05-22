import { expect, test } from "@playwright/test";

function getFrontendDevUserId() {
  const raw = process.env.BACKEND_DEV_USER_ID?.trim() || "test_user_a";
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(raw);
  return isUuid ? raw : "11111111-1111-4111-8111-111111111111";
}

const USER_ID = getFrontendDevUserId();
const BACKEND_BASE_URL = process.env.BACKEND_BASE_URL?.trim() || "http://127.0.0.1:4000";
const MODULES = ["anime", "comic", "novel", "game"] as const;

async function getSystemAlbumTotal(request: Parameters<typeof test>[0]["request"], module: string, itemId: string) {
  const response = await request.get(`${BACKEND_BASE_URL}/api/v1/album/assets/system/${module}/${itemId}?page=1&pageSize=60`, {
    headers: {
      "x-user-id": USER_ID
    }
  });
  if (!response.ok()) {
    throw new Error(`system album probe failed for ${module}/${itemId}: ${response.status()} ${await response.text()}`);
  }
  const payload = await response.json();
  return Number(payload.data.meta.total ?? 0);
}

test("detail uploads from content modules auto-sync into matching system albums", async ({ page, request }) => {
  test.setTimeout(180000);

  for (const module of MODULES) {
    await page.goto(`/library/${module}`);
    await page.waitForLoadState("networkidle");

    const firstCard = page.locator(`a[href^="/detail/${module}/"]`).first();
    await expect(firstCard).toBeVisible();

    const href = await firstCard.getAttribute("href");
    expect(href).toBeTruthy();
    const itemId = href?.split("/").pop();
    expect(itemId).toBeTruthy();

    const beforeTotal = await getSystemAlbumTotal(request, module, itemId!);

    await firstCard.click();
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "添加感想" }).click();

    const marker = `${module}-auto-sync-${Date.now()}`;
    await page.getByLabel("content").fill(marker);
    await page.locator('input[type="file"]').setInputFiles({
      name: `${marker}.svg`,
      mimeType: "image/svg+xml",
      buffer: Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><rect width="24" height="24" fill="#0ea5e9"/><text x="2" y="14" font-size="4" fill="#fff">${marker}</text></svg>`
      )
    });
    await expect(page.getByText(`${marker}.svg`)).toBeVisible();
    await page.getByRole("button", { name: "发布", exact: true }).click();
    await expect(page.getByText("感想已保存")).toBeVisible();
    await expect(page.getByText(marker)).toBeVisible();

    const afterTotal = await getSystemAlbumTotal(request, module, itemId!);
    expect(afterTotal).toBeGreaterThan(beforeTotal);

    await page.goto(`/album/system/${module}/${itemId}`);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("[data-testid='album-masonry-item']").first()).toBeVisible();
  }
});

test("system album detail exposes a quick trash entry like Google Photos", async ({ page, request }) => {
  test.setTimeout(120000);

  const itemId = "be54235d-e698-4914-8b9e-b5691316923d";
  const now = Date.now();
  const createResponse = await request.post(`${BACKEND_BASE_URL}/api/v1/album/assets`, {
    headers: {
      "x-user-id": USER_ID
    },
    data: {
      hash: `quick-trash-${now}`,
      storageKey: `uploads/quick-trash-${now}.svg`,
      cloudProvider: "local",
      originalFilename: `quick-trash-${now}.svg`,
      mimeType: "image/svg+xml",
      sizeBytes: 256,
      sourceType: "detail_capture",
      module: "anime",
      itemId
    }
  });
  expect(createResponse.ok()).toBeTruthy();
  const created = await createResponse.json();
  const assetId = created.data.id as string;
  const filename = `quick-trash-${now}.svg`;

  await page.goto(`/album/system/anime/${itemId}`);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "选择" }).click();
  const targetCard = page.locator("[data-testid='album-masonry-item']").filter({
    has: page.getByRole("img", { name: filename })
  });
  await expect(targetCard).toHaveCount(1);
  await targetCard.click();
  await page.getByRole("button", { name: "移到回收站" }).click();
  await page.waitForLoadState("networkidle");

  await expect
    .poll(async () => {
      const trashResponse = await request.get(`${BACKEND_BASE_URL}/api/v1/album/assets?scope=trash&page=1&pageSize=60`, {
        headers: {
          "x-user-id": USER_ID
        }
      });
      if (!trashResponse.ok()) {
        return [];
      }
      const trashPayload = await trashResponse.json();
      return (trashPayload.data.items as Array<{ id: string }>).map((item) => item.id);
    })
    .toContain(assetId);
});
