import test from "node:test";
import assert from "node:assert/strict";
import { fetchBgmListSeasonalAnime, nextWeeklyOccurrence, parseWeeklySeed } from "../../dist/modules/discover/services/bgmlist-schedule-fetcher.js";

test("parseWeeklySeed accepts recurrence form", () => {
  const seed = parseWeeklySeed("R/2026-05-22T14:15:00.000Z/P7D");
  assert.ok(seed);
  assert.equal(seed?.toISOString(), "2026-05-22T14:15:00.000Z");
});

test("nextWeeklyOccurrence keeps weekly cadence", () => {
  const seed = new Date("2026-05-15T14:15:00.000Z");
  const next = nextWeeklyOccurrence(seed, new Date("2026-05-22T10:00:00.000Z"));
  assert.equal(next, "2026-05-22T14:15:00.000Z");
});

test("fetchBgmListSeasonalAnime maps bgmlist rows into importable Bangumi items", async () => {
  const payload = {
    items: [
      {
        title: "Late JP",
        titleTranslate: { "zh-Hans": ["晚番"] },
        begin: "2026-07-12T12:00:00.000Z",
        broadcast: "R/2026-07-12T12:00:00.000Z/P7D",
        sites: [
          { site: "bangumi", id: "102" },
          { site: "bilibili", broadcast: "R/2026-07-12T12:30:00.000Z/P7D" }
        ]
      },
      {
        title: "Early JP",
        titleTranslate: { "zh-Hans": ["早番"] },
        summary: "early summary",
        images: { common: "https://img.example/early.jpg" },
        begin: "2026-07-01T12:00:00.000Z",
        broadcast: "R/2026-07-01T12:00:00.000Z/P7D",
        sites: [{ site: "bangumi", id: "101" }]
      },
      {
        title: "No Bangumi",
        begin: "2026-07-02T12:00:00.000Z",
        sites: [{ site: "bilibili", id: "b-1" }]
      }
    ]
  };
  const previousUrl = process.env.BGMLIST_ONAIR_URL;
  const previousTtl = process.env.BGMLIST_CACHE_TTL_MS;
  process.env.BGMLIST_ONAIR_URL = `data:application/json,${encodeURIComponent(JSON.stringify(payload))}`;
  process.env.BGMLIST_CACHE_TTL_MS = "1";

  const items = await fetchBgmListSeasonalAnime();

  if (previousUrl === undefined) {
    delete process.env.BGMLIST_ONAIR_URL;
  } else {
    process.env.BGMLIST_ONAIR_URL = previousUrl;
  }
  if (previousTtl === undefined) {
    delete process.env.BGMLIST_CACHE_TTL_MS;
  } else {
    process.env.BGMLIST_CACHE_TTL_MS = previousTtl;
  }
  assert.deepEqual(items.map((item) => item.sourceItemId), ["bangumi-101", "bangumi-102"]);
  assert.equal(items[0].title, "早番");
  assert.equal(items[0].coverUrl, "https://img.example/early.jpg");
  assert.equal(items[0].summary, "early summary");
  assert.equal(items[1].subtitle, "Late JP");
  assert.equal(items[1].platform, "bilibili");
  assert.equal(items[1].provider, "bgmlist:bilibili");
});
