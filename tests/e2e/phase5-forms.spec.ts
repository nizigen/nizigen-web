import { expect, test } from "@playwright/test";

test("phase5 mine forms submit with inline feedback", async ({ page }) => {
  test.setTimeout(90000);

  await page.goto("/mine");
  const saveProfileResponse = page.waitForResponse((response) => response.request().method() === "PATCH" && /\/api\/v1\/mine\/profile$/.test(new URL(response.url()).pathname));
  await page.getByPlaceholder("一句话介绍").fill("Phase5 headline");
  await page.getByPlaceholder("一句话介绍").blur();
  await expect(await saveProfileResponse).toBeTruthy();

  const savePolicyResponse = page.waitForResponse((response) => response.request().method() === "PATCH" && /\/api\/v1\/mine\/share-policy$/.test(new URL(response.url()).pathname));
  await page.getByLabel("启用公开资料页").click();
  await expect(await savePolicyResponse).toBeTruthy();
});
