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
