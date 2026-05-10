import { expect, test } from "@playwright/test";

test("phase5 mine forms submit with inline feedback", async ({ page }) => {
  test.setTimeout(90000);

  await page.goto("/mine");
  await page.getByLabel("headline").fill("Phase5 headline");
  await page.getByRole("button", { name: "保存 Profile" }).click();
  await expect(page.getByText(/Profile 已写入|写入失败|mock/).first()).toBeVisible();

  await page.getByLabel("public sections(csv)").fill("profile,favorites,scope");
  await page.getByRole("button", { name: "保存 Share Policy" }).click();
  await expect(page.getByText(/Share policy 已写入|写入失败|mock/).first()).toBeVisible();
});
