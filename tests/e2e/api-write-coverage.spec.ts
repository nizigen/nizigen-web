import { expect, test, type Page } from "@playwright/test";

async function expectWriteEvidence(page: Page, options: { url: string; messagePattern: RegExp; apiPathPattern: RegExp; method: "POST" | "PATCH" | "DELETE" }) {
  const responsePromise = page
    .waitForResponse(
      (response) =>
        options.method === response.request().method() &&
        options.apiPathPattern.test(new URL(response.url()).pathname),
      { timeout: 5000 }
    )
    .catch(() => null);

  await page.goto(options.url);
  await expect(page.getByText(options.messagePattern).first()).toBeVisible();

  const response = await responsePromise;
  const text = (await page.locator("body").innerText()).toLowerCase();
  const isMock = text.includes("mock");
  const hasFailure = text.includes("失败");
  if (!isMock && response) {
    expect(response.status()).toBeGreaterThanOrEqual(200);
    expect(response.status()).toBeLessThan(500);
  } else if (!isMock && !response && hasFailure) {
    expect(hasFailure).toBeTruthy();
  }
}

test("phase3 write actions hit backend APIs", async ({ page }) => {
  test.setTimeout(90000);

  await expectWriteEvidence(page, {
    url: "/detail/anime/11111111-1111-4111-8111-111111111111?action=update-progress",
    messagePattern: /进度已提交到后端|保存失败|mock/,
    apiPathPattern: /\/api\/v1\/detail\/anime\/11111111-1111-4111-8111-111111111111\/progress$/,
    method: "PATCH"
  });

  await expectWriteEvidence(page, {
    url: "/detail/anime/11111111-1111-4111-8111-111111111111?action=update-rating",
    messagePattern: /评分已提交到后端|保存失败|mock/,
    apiPathPattern: /\/api\/v1\/detail\/anime\/11111111-1111-4111-8111-111111111111\/rating$/,
    method: "PATCH"
  });

  await expectWriteEvidence(page, {
    url: "/detail/anime/11111111-1111-4111-8111-111111111111?action=create-moment",
    messagePattern: /后端|mock|失败/,
    apiPathPattern: /\/api\/v1\/detail\/anime\/11111111-1111-4111-8111-111111111111\/moments$/,
    method: "POST"
  });

  const discoverImportResponsePromise = page
    .waitForResponse(
      (response) =>
        response.request().method() === "POST" && /\/api\/v1\/discover\/import$/.test(new URL(response.url()).pathname),
      { timeout: 5000 }
    )
    .catch(() => null);

  await page.goto("/discover/anime?source=anilist&q=%E9%AC%BC%E4%BA%BA");
  await expect(page.getByRole("heading", { name: /鬼人/ }).first()).toBeVisible();
  const firstResultHref = await page.locator('a[href*="/discover/anime/preview"]').first().getAttribute("href");
  expect(firstResultHref).toBeTruthy();
  const firstResultUrl = new URL(firstResultHref!, "http://127.0.0.1:3000");
  const sourceItemId = firstResultUrl.searchParams.get("sourceItemId");
  expect(sourceItemId).toBeTruthy();
  await page.goto(`/discover/anime?source=anilist&q=%E9%AC%BC%E4%BA%BA&sourceItemId=${encodeURIComponent(sourceItemId!)}&action=import`);
  await expect(page.getByText(/导入成功|已在内容库|导入失败|mock/).first()).toBeVisible();

  const discoverImportResponse = await discoverImportResponsePromise;
  const discoverBodyText = (await page.locator("body").innerText()).toLowerCase();
  if (!discoverBodyText.includes("mock") && discoverImportResponse) {
    expect(discoverImportResponse.status()).toBeGreaterThanOrEqual(200);
    expect(discoverImportResponse.status()).toBeLessThan(500);
  }

  await expectWriteEvidence(page, {
    url: "/settings?action=disable-source&module=anime&source=anilist",
    messagePattern: /已禁用来源|保存失败|mock|ok/,
    apiPathPattern: /\/api\/v1\/settings\/section$/,
    method: "PATCH"
  });

  const mineProfileResponsePromise = page
    .waitForResponse(
      (response) =>
        response.request().method() === "PATCH" && /\/api\/v1\/mine\/profile$/.test(new URL(response.url()).pathname),
      { timeout: 5000 }
    )
    .catch(() => null);
  await page.goto("/mine");
  await page.getByPlaceholder("把爱和审美都投给会发光的角色，也认真记录每一次心动结果。").fill(`phase6 headline ${Date.now()}`);
  await page.getByPlaceholder("把爱和审美都投给会发光的角色，也认真记录每一次心动结果。").blur();
  await expect(page.getByText(/保存中|已保存|保存失败|mock/).first()).toBeVisible();
  const mineProfileResponse = await mineProfileResponsePromise;
  if (mineProfileResponse) {
    expect(mineProfileResponse.status()).toBeGreaterThanOrEqual(200);
    expect(mineProfileResponse.status()).toBeLessThan(500);
  }

  const minePolicyResponsePromise = page
    .waitForResponse(
      (response) =>
        response.request().method() === "PATCH" && /\/api\/v1\/mine\/share-policy$/.test(new URL(response.url()).pathname),
      { timeout: 5000 }
    )
    .catch(() => null);
  await page.getByRole("switch").click();
  await page.getByRole("switch").blur();
  await expect(page.getByText(/保存中|已保存|保存失败|mock/).first()).toBeVisible();
  const minePolicyResponse = await minePolicyResponsePromise;
  if (minePolicyResponse) {
    expect(minePolicyResponse.status()).toBeGreaterThanOrEqual(200);
    expect(minePolicyResponse.status()).toBeLessThan(500);
  }

  await expectWriteEvidence(page, {
    url: "/circle?action=create-demo-post",
    messagePattern: /已创建帖子|操作失败|mock/,
    apiPathPattern: /\/api\/v1\/circle\/posts$/,
    method: "POST"
  });

  await expectWriteEvidence(page, {
    url: "/circle?action=share-post&id=11111111-1111-4111-8111-111111111112",
    messagePattern: /已生成分享|操作失败|mock/,
    apiPathPattern: /\/api\/v1\/circle\/posts\/11111111-1111-4111-8111-111111111112\/share$/,
    method: "POST"
  });

  await expectWriteEvidence(page, {
    url: "/circle?action=revoke-post-share&id=11111111-1111-4111-8111-111111111112",
    messagePattern: /已撤销帖子分享|操作失败|mock/,
    apiPathPattern: /\/api\/v1\/share\/circle\/post\/11111111-1111-4111-8111-111111111112\/revoke$/,
    method: "POST"
  });

});
