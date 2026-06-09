import { expect, test } from "@playwright/test";

const detailPath = "/detail/comic/4bbf5b08-903d-4bfd-a017-bca28ca61a3e";
const gotoOptions = { waitUntil: "domcontentloaded" as const };

test("comic detail enqueues selected chapter downloads", async ({ page }) => {
  test.setTimeout(90000);

  await page.goto(detailPath, gotoOptions);
  if (await page.getByRole("heading", { name: "这条内容暂时打不开" }).isVisible()) {
    test.skip(true, "Seed comic detail is unavailable in this environment");
    return;
  }

  const chapterPanel = page.locator("#record-progress");
  await expect(chapterPanel.getByRole("heading", { name: "章节导航" })).toBeVisible();
  await expect(chapterPanel.getByText("选择章节下载")).toBeVisible({ timeout: 30000 });

  await chapterPanel.getByText("选择章节下载").click();
  await chapterPanel.getByLabel(/^第 1 话/).first().check();
  await expect(chapterPanel.getByText("已选择 1 章")).toBeVisible();

  await chapterPanel.getByRole("button", { name: "加入下载队列" }).click();
  await expect(page.getByText(/已加入下载队列|这些章节已在队列中/).first()).toBeVisible({ timeout: 20000 });
});
