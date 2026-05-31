import { expect, test } from "@playwright/test";

const BACKEND_BASE_URL = process.env.BACKEND_BASE_URL?.trim() || "http://127.0.0.1:4000";
const OWNER_USER_ID = "11111111-1111-4111-8111-111111111111";

function isoWeekFromDate(input: Date): string {
  const d = new Date(Date.UTC(input.getUTCFullYear(), input.getUTCMonth(), input.getUTCDate()));
  const dow = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dow);
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

test.describe("/calendar week-grid landing", () => {
  test("renders 7 day tabs with today data-attribute set", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/calendar");
    const dayTabs = page.locator('[data-testid^="day-col-"]');
    await expect(dayTabs).toHaveCount(7);
    const todayTab = page.locator('[data-testid^="day-col-"][data-is-today="true"]');
    await expect(todayTab).toHaveCount(1);
    await expect(todayTab.getByText(/今天/)).toBeVisible();
    await expect(page.getByTestId("selected-day-panel")).toBeVisible();
  });

  test("module tab switches between anime and comic via URL", async ({ page }) => {
    await page.goto("/calendar?module=anime");
    await page.getByRole("tab", { name: "漫画" }).click();
    await expect(page).toHaveURL(/[?&]module=comic/);
    await page.getByRole("tab", { name: "动画" }).click();
    await expect(page).toHaveURL(/[?&]module=anime/);
  });

  test("prev/next week navigation appends ?week= param", async ({ page }) => {
    await page.goto("/calendar?module=anime");
    const initialUrl = page.url();
    await page.getByTestId("week-nav-prev").click();
    await expect(page).toHaveURL(/[?&]week=\d{4}-W\d{2}/);
    expect(page.url()).not.toBe(initialUrl);

    await page.getByTestId("week-nav-next").click();
    await expect(page).toHaveURL(/[?&]week=\d{4}-W\d{2}/);
  });

  test("回到本周 link clears ?week= parameter", async ({ page }) => {
    await page.goto("/calendar?module=anime&week=2026-W18");
    await page.getByTestId("week-nav-today").click();
    await expect(page).toHaveURL(/\/calendar\?module=anime$/);
  });

  test("legacy ?axis= URL redirects to /calendar?module=anime", async ({ page }) => {
    await page.goto("/calendar?axis=future&date=2026-05-14");
    await expect(page).toHaveURL(/\/calendar\?module=anime$/);
  });

  test("mobile keeps the same 7 day tab interaction", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/calendar?module=anime");

    const tabs = page.locator('[role="tab"][data-testid^="day-col-"]');
    await expect(tabs).toHaveCount(7);
    await expect(page.locator('[role="tab"][data-is-today="true"]')).toHaveCount(1);
    await expect(page.getByTestId("selected-day-panel")).toBeVisible();
  });

  test("Bangumi import uses bgmlist schedule and appears in calendar", async ({ request }) => {
    const importResponse = await request.post(`${BACKEND_BASE_URL}/api/v1/discover/import`, {
      headers: { "x-user-id": OWNER_USER_ID },
      data: {
        module: "anime",
        source: "bangumi",
        sourceItemId: "bangumi-602059",
        payload: {
          title: "航海王 埃鲁巴夫篇",
          subtitle: "ONE PIECE エルバフ編",
          coverUrl: "http://lain.bgm.tv/pic/cover/c/23/3d/602059_4j4UW.jpg",
          summary: "calendar bgmlist smoke",
          meta: { bgmId: 602059, bgmType: 2 }
        }
      }
    });
    expect([201, 409]).toContain(importResponse.status());

    const imported =
      importResponse.status() === 201
        ? ((await importResponse.json()) as { data: { importedItemId: string } }).data
        : await (async () => {
            const resolveResponse = await request.get(`${BACKEND_BASE_URL}/api/v1/discover/anime/imported-item`, {
              headers: { "x-user-id": OWNER_USER_ID },
              params: { source: "bangumi", sourceItemId: "bangumi-602059" }
            });
            expect(resolveResponse.status()).toBe(200);
            return ((await resolveResponse.json()) as { data: { importedItemId: string } }).data;
          })();
    const candidateWeeks = Array.from({ length: 5 }, (_, index) => {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() + (index - 1) * 7);
      return isoWeekFromDate(d);
    });

    let found:
      | {
          title: string;
          itemId?: string;
          scheduleProvider?: string;
        }
      | undefined;

    for (const week of candidateWeeks) {
      const gridResponse = await request.get(`${BACKEND_BASE_URL}/api/v1/calendar/week-grid`, {
        headers: { "x-user-id": OWNER_USER_ID },
        params: { module: "anime", week }
      });
      expect(gridResponse.status()).toBe(200);
      const grid = await gridResponse.json();
      const items = grid.data.days.flatMap((day: { items: unknown[] }) => day.items);
      found = items.find((item: { itemId?: string }) => item.itemId === imported.importedItemId);
      if (found) {
        break;
      }
    }

    expect(found).toBeTruthy();
    expect(found?.title).toContain("航海王");
    expect(found?.scheduleProvider).toMatch(/^bgmlist/);
  });

  test("renders imported Bangumi bgmlist items on the page", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/calendar?module=anime&week=2026-W21");
    await page.getByTestId("day-col-sun").click();
    const panel = page.getByTestId("selected-day-panel");
    await expect(panel.getByText("航海王 埃鲁巴夫篇")).toBeVisible();
    await expect(panel.getByText(/bgmlist/).first()).toBeVisible();
    await expect(panel.getByTestId("week-grid-card").filter({ hasText: "航海王 埃鲁巴夫篇" }).locator("a").first()).toHaveAttribute("href", /#record-progress$/);
  });
});
