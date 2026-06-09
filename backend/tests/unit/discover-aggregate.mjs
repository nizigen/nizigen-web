import test from "node:test";
import assert from "node:assert/strict";
import { DiscoverService } from "../../dist/modules/discover/services/discover.service.js";

const userId = "11111111-1111-4111-8111-111111111111";

function hit(source, id) {
  return {
    module: "comic",
    source,
    sourceItemId: `${source}-${id}`,
    title: `${source} ${id}`,
    tags: [],
    meta: {}
  };
}

function adapter(source, hits = [], delayMs = 0) {
  return {
    source,
    search: () =>
      new Promise((resolve) => {
        setTimeout(
          () =>
            resolve({
              source,
              healthy: true,
              latencyMs: delayMs,
              hits
            }),
          delayMs
        );
      })
  };
}

function createService(repo, observability, overrides = {}) {
  const make = (source) => overrides[source] ?? adapter(source);
  const service = new DiscoverService(
    repo,
    observability,
    make("bangumi"),
    make("anilist"),
    make("mikan"),
    make("dmhy"),
    make("bangumi-moe"),
    make("nyaa"),
    make("acg-rip"),
    make("gogoanime"),
    make("animepahe"),
    make("hianime"),
    make("allanime"),
    make("mangadex"),
    make("comick"),
    make("comic-walker"),
    make("shonen-jump-plus"),
    make("steam"),
    make("igdb"),
    make("vndb"),
    make("lightnovelpub"),
    make("image-search")
  );
  service.aggregateSourceTimeoutMs = 20;
  return service;
}

test("discover all-source search returns partial real results when one source is slow", async () => {
  const health = [];
  let failures = 0;
  const repo = {
    saveSourceHealthSnapshot: async (_ownerUserId, source, snapshot) => {
      health.push({ source, ...snapshot });
    }
  };
  const observability = {
    increment: (name) => {
      if (name === "discover_failures") failures += 1;
    }
  };
  const service = createService(repo, observability, {
    bangumi: adapter("bangumi", [hit("bangumi", "slow")], 200),
    anilist: adapter("anilist", [hit("anilist", "one")], 0),
    mangadex: adapter("mangadex", [hit("mangadex", "one")], 0),
    baozi: adapter("baozi", [hit("baozi", "one")], 0)
  });

  const startedAt = Date.now();
  const results = await service.search(userId, "comic", "one", "all");
  const elapsedMs = Date.now() - startedAt;

  assert.ok(elapsedMs < 120);
  assert.deepEqual(
    results.map((item) => item.source).sort(),
    ["anilist", "mangadex"]
  );
  assert.equal(health.some((entry) => entry.source === "bangumi" && entry.errorCode === "AGGREGATE_SOURCE_TIMEOUT"), true);
  assert.ok(failures >= 1);
});

test("comic all-source keyword search includes implemented common Venera sources", async () => {
  const repo = {
    saveSourceHealthSnapshot: async () => {}
  };
  const service = createService(repo, { increment: () => {} });
  service.adaptersBySource["hot-manga"] = adapter("hot-manga", [hit("hot-manga", "kaizoku")], 0);
  service.adaptersBySource.komiic = adapter("komiic", [hit("komiic", "1234")], 0);
  service.adaptersBySource.zaimanhua = adapter("zaimanhua", [hit("zaimanhua", "56793")], 0);
  service.adaptersBySource.manhuagui = adapter("manhuagui", [hit("manhuagui", "1128")], 0);
  service.adaptersBySource.ykmh = adapter("ykmh", [hit("ykmh", "8")], 0);
  service.adaptersBySource.ikmmh = adapter("ikmmh", [hit("ikmmh", "op")], 0);
  service.adaptersBySource.hitomi = adapter("hitomi", [hit("hitomi", "one-piece-123.html")], 0);
  service.adaptersBySource.wnacg = adapter("wnacg", [hit("wnacg", "photos-index-aid-123.html")], 0);
  service.adaptersBySource.jcomic = adapter("jcomic", [hit("jcomic", "one-piece")], 0);
  service.adaptersBySource.manhuaren = adapter("manhuaren", [hit("manhuaren", "onepiece")], 0);
  service.adaptersBySource.mxs = adapter("mxs", [hit("mxs", "one-piece")], 0);
  service.adaptersBySource.mh1234 = adapter("mh1234", [hit("mh1234", "1128")], 0);
  service.adaptersBySource.goda = adapter("goda", [hit("goda", "one-piece")], 0);
  service.adaptersBySource.mh18 = adapter("mh18", [hit("mh18", "one-piece")], 0);
  service.adaptersBySource.hcomic = adapter("hcomic", [hit("hcomic", "777")], 0);
  service.adaptersBySource.happy = adapter("happy", [hit("happy", "op")], 0);
  service.adaptersBySource.ccc = adapter("ccc", [hit("ccc", "tw-1")], 0);
  service.adaptersBySource.manwaba = adapter("manwaba", [hit("manwaba", "6566")], 0);

  const selectedWithKeyword = service.selectAggregateSources(
    service.comicAggregateSources,
    service.comicRecommendationSources,
    "海贼王",
    {}
  );
  const selectedWithoutKeyword = service.selectAggregateSources(
    service.comicAggregateSources,
    service.comicRecommendationSources,
    undefined,
    {}
  );
  const results = await service.search(userId, "comic", "海贼王", "all");

  assert.equal(selectedWithKeyword.includes("hot-manga"), true);
  assert.equal(selectedWithKeyword.includes("komiic"), true);
  assert.equal(selectedWithKeyword.includes("zaimanhua"), true);
  assert.equal(selectedWithKeyword.includes("manhuagui"), true);
  assert.equal(selectedWithKeyword.includes("ykmh"), true);
  assert.equal(selectedWithKeyword.includes("ikmmh"), true);
  assert.equal(selectedWithKeyword.includes("hitomi"), true);
  assert.equal(selectedWithKeyword.includes("wnacg"), true);
  assert.equal(selectedWithKeyword.includes("jcomic"), true);
  assert.equal(selectedWithKeyword.includes("manhuaren"), true);
  assert.equal(selectedWithKeyword.includes("mxs"), true);
  assert.equal(selectedWithKeyword.includes("mh1234"), true);
  assert.equal(selectedWithKeyword.includes("goda"), true);
  assert.equal(selectedWithKeyword.includes("mh18"), true);
  assert.equal(selectedWithKeyword.includes("hcomic"), true);
  assert.equal(selectedWithKeyword.includes("happy"), true);
  assert.equal(selectedWithKeyword.includes("ccc"), true);
  assert.equal(selectedWithKeyword.includes("manwaba"), true);
  assert.equal(selectedWithoutKeyword.includes("hot-manga"), false);
  assert.equal(selectedWithoutKeyword.includes("komiic"), false);
  assert.equal(selectedWithoutKeyword.includes("zaimanhua"), false);
  assert.equal(selectedWithoutKeyword.includes("manhuagui"), false);
  assert.equal(selectedWithoutKeyword.includes("ykmh"), false);
  assert.equal(selectedWithoutKeyword.includes("ikmmh"), false);
  assert.equal(selectedWithoutKeyword.includes("hitomi"), false);
  assert.equal(selectedWithoutKeyword.includes("wnacg"), false);
  assert.equal(selectedWithoutKeyword.includes("jcomic"), false);
  assert.equal(selectedWithoutKeyword.includes("manhuaren"), false);
  assert.equal(selectedWithoutKeyword.includes("mxs"), false);
  assert.equal(selectedWithoutKeyword.includes("mh1234"), false);
  assert.equal(selectedWithoutKeyword.includes("goda"), false);
  assert.equal(selectedWithoutKeyword.includes("mh18"), false);
  assert.equal(selectedWithoutKeyword.includes("hcomic"), false);
  assert.equal(selectedWithoutKeyword.includes("happy"), false);
  assert.equal(selectedWithoutKeyword.includes("ccc"), false);
  assert.equal(selectedWithoutKeyword.includes("manwaba"), false);
  assert.equal(results.some((item) => item.source === "hot-manga" && item.sourceItemId === "hot-manga-kaizoku"), true);
  assert.equal(results.some((item) => item.source === "komiic" && item.sourceItemId === "komiic-1234"), true);
  assert.equal(results.some((item) => item.source === "zaimanhua" && item.sourceItemId === "zaimanhua-56793"), true);
  assert.equal(results.some((item) => item.source === "manhuagui" && item.sourceItemId === "manhuagui-1128"), true);
  assert.equal(results.some((item) => item.source === "ykmh" && item.sourceItemId === "ykmh-8"), true);
  assert.equal(results.some((item) => item.source === "ikmmh" && item.sourceItemId === "ikmmh-op"), true);
  assert.equal(results.some((item) => item.source === "hitomi" && item.sourceItemId === "hitomi-one-piece-123.html"), true);
  assert.equal(results.some((item) => item.source === "wnacg" && item.sourceItemId === "wnacg-photos-index-aid-123.html"), true);
  assert.equal(results.some((item) => item.source === "jcomic" && item.sourceItemId === "jcomic-one-piece"), true);
  assert.equal(results.some((item) => item.source === "manhuaren" && item.sourceItemId === "manhuaren-onepiece"), true);
  assert.equal(results.some((item) => item.source === "mxs" && item.sourceItemId === "mxs-one-piece"), true);
  assert.equal(results.some((item) => item.source === "mh1234" && item.sourceItemId === "mh1234-1128"), true);
  assert.equal(results.some((item) => item.source === "goda" && item.sourceItemId === "goda-one-piece"), true);
  assert.equal(results.some((item) => item.source === "mh18" && item.sourceItemId === "mh18-one-piece"), true);
  assert.equal(results.some((item) => item.source === "hcomic" && item.sourceItemId === "hcomic-777"), true);
  assert.equal(results.some((item) => item.source === "happy" && item.sourceItemId === "happy-op"), true);
  assert.equal(results.some((item) => item.source === "ccc" && item.sourceItemId === "ccc-tw-1"), true);
  assert.equal(results.some((item) => item.source === "manwaba" && item.sourceItemId === "manwaba-6566"), true);
});
