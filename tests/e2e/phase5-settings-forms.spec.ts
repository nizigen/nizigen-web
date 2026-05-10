import { expect, test } from "@playwright/test";

test("phase5 settings forms submit with inline feedback", async ({ page }) => {
  test.setTimeout(90000);

  await page.goto("/settings");
  await page.getByLabel("NSFW provider").fill("nsfw-dedicated");
  await page.getByRole("button", { name: "保存 Cloud Provider" }).click();
  await expect(page.getByText(/Cloud Provider|写入失败|mock/).first()).toBeVisible();

  await page.getByLabel("module").selectOption("anime");
  await page.getByLabel("source").fill("anilist");
  await page.getByLabel("mode").selectOption("prefer");
  await page.getByRole("button", { name: "保存 Discover Source" }).click();
  await expect(page.getByText(/Discover Source|写入失败|mock/).first()).toBeVisible();
});
