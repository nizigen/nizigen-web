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

async function getActiveAlbumAssetSourceType(request: Parameters<typeof test>[0]["request"], assetId: string) {
  const response = await request.get(`${BACKEND_BASE_URL}/api/v1/album/assets?scope=active&page=1&pageSize=60`, {
    headers: {
      "x-user-id": USER_ID
    }
  });
  if (!response.ok()) {
    throw new Error(`active album probe failed: ${response.status()} ${await response.text()}`);
  }
  const payload = await response.json();
  const item = (payload.data.items as Array<{ id: string; sourceType: string }>).find((asset) => asset.id === assetId);
  return item?.sourceType ?? null;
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

test("mine showcase upload enters album and circle post links the asset into circle system album", async ({ request }) => {
  test.setTimeout(120000);

  const marker = `mine-circle-pipeline-${Date.now()}`;
  const uploadResponse = await request.post("/api/mine/showcase-upload", {
    multipart: {
      file: {
        name: `${marker}.svg`,
        mimeType: "image/svg+xml",
        buffer: Buffer.from(
          `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#22c55e"/><text x="3" y="18" font-size="5" fill="#fff">${marker}</text></svg>`
        )
      }
    }
  });
  expect(uploadResponse.ok()).toBeTruthy();
  const uploadPayload = await uploadResponse.json();
  const assetId = uploadPayload.data.assetId as string;
  expect(assetId).toBeTruthy();

  await expect.poll(() => getActiveAlbumAssetSourceType(request, assetId)).toBe("mine_showcase");

  const circleResponse = await request.post(`${BACKEND_BASE_URL}/api/v1/circle/posts`, {
    headers: {
      "x-user-id": USER_ID
    },
    data: {
      contentText: marker,
      mood: "calm",
      media: [
        {
          mode: "album_ref",
          assetId
        }
      ]
    }
  });
  expect(circleResponse.ok()).toBeTruthy();
  const circlePayload = await circleResponse.json();
  const postId = circlePayload.data.id as string;
  expect(postId).toBeTruthy();

  await expect
    .poll(async () => {
      const response = await request.get(`${BACKEND_BASE_URL}/api/v1/album/assets/system/circle/${postId}?page=1&pageSize=60`, {
        headers: {
          "x-user-id": USER_ID
        }
      });
      if (!response.ok()) {
        return [];
      }
      const payload = await response.json();
      return (payload.data.items as Array<{ id: string }>).map((item) => item.id);
    })
    .toContain(assetId);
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
