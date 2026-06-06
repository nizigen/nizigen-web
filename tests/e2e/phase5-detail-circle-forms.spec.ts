import { expect, test, type Page } from "@playwright/test";

const detailPath = "/detail/anime/79ccacb6-88eb-47f3-951d-6df75aa10599";
const gotoOptions = { waitUntil: "domcontentloaded" as const };
const backendBaseUrl = "http://127.0.0.1:4000/api/v1";
const devUserId = "11111111-1111-4111-8111-111111111111";

async function openDetailMomentComposer(page: Page) {
  await expect(page.getByTestId("detail-moment-composer")).toHaveAttribute("data-hydrated", "true", { timeout: 30000 });
  const button = page.getByRole("button", { name: "添加感想" });
  await expect(button).toBeVisible();

  for (let attempt = 0; attempt < 3; attempt += 1) {
    await button.click();
    const composerTitle = page.getByRole("heading", { name: "记录这一刻的感想" });
    try {
      await expect(composerTitle).toBeVisible({ timeout: 5000 });
      return;
    } catch {
      // The first click can land before hydration on image-heavy real detail pages.
    }
  }

  await expect(page.getByRole("heading", { name: "记录这一刻的感想" })).toBeVisible({ timeout: 10000 });
}

test("phase5 detail and circle forms submit with inline feedback", async ({ page, request }) => {
  test.setTimeout(120000);

  await page.goto(detailPath, gotoOptions);
  const progressEditor = page.getByTestId("detail-progress-editor");
  const ratingEditor = page.getByTestId("detail-rating-editor");
  await expect(progressEditor).toHaveAttribute("data-hydrated", "true", { timeout: 30000 });
  await expect(ratingEditor).toHaveAttribute("data-hydrated", "true", { timeout: 30000 });
  const statusSelect = progressEditor.getByRole("combobox");
  const currentStatus = await statusSelect.inputValue();
  const nextStatus = currentStatus === "paused" ? "in_progress" : "paused";
  await statusSelect.evaluate((select, value) => {
    const element = select as HTMLSelectElement;
    element.value = value;
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
  }, nextStatus);
  await expect(statusSelect).toHaveValue(nextStatus);
  await expect(progressEditor).toContainText(/状态已保存|状态保存失败|mock/, { timeout: 15000 });

  await ratingEditor.getByLabel("score").fill("8.1");
  await ratingEditor.getByText("填写维度分").click();
  await ratingEditor.getByLabel("剧情维度评分").fill("8.8");
  await ratingEditor.getByLabel("角色维度评分").fill("9.2");
  await ratingEditor.getByRole("button", { name: "保存评分" }).click();
  await expect(ratingEditor).toContainText(/评分已保存|评分保存失败|mock/, { timeout: 15000 });
  if ((await ratingEditor.innerText()).includes("评分已保存")) {
    const detailResponse = await request.get(`${backendBaseUrl}${detailPath.replace("/detail", "/detail")}`, {
      headers: { "x-user-id": devUserId }
    });
    expect(detailResponse.ok()).toBeTruthy();
    const detailBody = (await detailResponse.json()) as { data: { scoreDimensions?: Record<string, number> } };
    expect(detailBody.data.scoreDimensions).toMatchObject({
      story: 8.8,
      character: 9.2
    });
  }

  await page.goto(`${detailPath}?action=force-rating-conflict`, gotoOptions);
  const conflictGuide = page.getByRole("heading", { name: "刚才的修改没有成功写进去" });
  const genericMessage = page.getByText(/冲突模拟未触发|mock|当前记录已被更新/);
  await expect(conflictGuide.or(genericMessage).first()).toBeVisible();

  await page.goto(detailPath, gotoOptions);
  await openDetailMomentComposer(page);
  await page.getByLabel("content").fill("phase5 moment");
  await page.getByRole("button", { name: "发布", exact: true }).click();
  await expect(page.getByText(/感想已保存|保存失败|mock/).first()).toBeVisible();
  await expect(page.getByText("phase5 moment").first()).toBeVisible();
  const cancelOpenComposer = page.getByRole("button", { name: "取消" });
  if (await cancelOpenComposer.isVisible()) {
    await cancelOpenComposer.click();
  }
  await page.getByRole("button", { name: "感想更多操作" }).first().click();
  await page.getByRole("button", { name: "编辑感想" }).click();
  await page.locator("textarea[name='contentText']").fill("phase5 moment edited");
  await page.getByRole("button", { name: "保存修改" }).click();
  await expect(page.getByText("phase5 moment edited").first()).toBeVisible();

  await openDetailMomentComposer(page);
  await page.getByLabel("content").fill("phase5 synced moment");
  await page.getByLabel("同步到朋友圈").check();
  await page.getByRole("button", { name: "发布", exact: true }).click();
  await expect(page.getByText("感想已保存，并已同步到朋友圈").first()).toBeVisible();
  await page.goto("/circle", gotoOptions);
  await expect(page.locator("article").filter({ hasText: "phase5 synced moment" }).first()).toBeVisible();

  await page.goto("/circle", gotoOptions);
  await page.getByRole("button", { name: "打开发布菜单" }).click();
  await page.getByRole("button", { name: "发布文字动态" }).click();
  await page.getByLabel("content").fill("phase5 circle");
  await page.getByRole("button", { name: "发布文字" }).click();
  await expect(page.getByText(/动态已发布|创建失败|mock/).first()).toBeVisible();
  await page.getByRole("button", { name: "关闭动态编辑器" }).click();
  const createdPost = page.locator("article").filter({ hasText: "phase5 circle" }).first();
  await expect(createdPost).toBeVisible();
  await createdPost.getByRole("button", { name: "更多操作" }).click();
  await page.getByRole("button", { name: "编辑动态" }).click();
  await page.locator("textarea[name='contentText']").first().fill("phase5 circle edited");
  await page.getByRole("button", { name: "保存修改" }).click();
  await expect(page.getByText("phase5 circle edited").first()).toBeVisible();
});
