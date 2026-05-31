import test from "node:test";
import assert from "node:assert/strict";
import {
  AcgRipAdapter,
  BangumiMoeAdapter,
  DmhyAdapter,
  MikanAdapter,
  NyaaAdapter
} from "../../dist/modules/discover/adapters/anime-rss-adapters.js";

const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <item>
      <title><![CDATA[[Subs] One Piece - 1101 [1080p]]]></title>
      <link>https://example.test/t/1101</link>
      <description><![CDATA[Episode release]]></description>
      <pubDate>Mon, 25 May 2026 12:00:00 GMT</pubDate>
    </item>
  </channel>
</rss>`;

async function withFetchStub(assertUrl, run) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assertUrl(String(url));
    return {
      ok: true,
      status: 200,
      async text() {
        return rss;
      }
    };
  };
  try {
    await run();
  } finally {
    globalThis.fetch = originalFetch;
  }
}

async function assertAnimeRssAdapter(adapter, source, urlPart) {
  await withFetchStub(
    (url) => assert.ok(url.includes(urlPart), `${source} should request ${urlPart}, got ${url}`),
    async () => {
      const result = await adapter.search({
        ownerUserId: "user-1",
        module: "anime",
        q: "one piece",
        page: 1,
        pageSize: 10
      });

      assert.equal(result.healthy, true);
      assert.equal(result.hits.length, 1);
      assert.equal(result.hits[0].source, source);
      assert.equal(result.hits[0].title, "[Subs] One Piece - 1101 [1080p]");
      assert.equal(result.hits[0].releaseDate, "2026-05-25");
      assert.equal(result.hits[0].meta.episode, "1101");
      assert.equal(result.hits[0].meta.nextAiringEpisode.occurAt, "2026-05-25T12:00:00.000Z");
      assert.equal(result.hits[0].meta.nextAiringEpisode.episodeNumber, 1101);
    }
  );
}

test("additional anime RSS adapters search and map RSS entries", async () => {
  await assertAnimeRssAdapter(new BangumiMoeAdapter(), "bangumi-moe", "bangumi.moe/rss/search/one%20piece");
  await assertAnimeRssAdapter(new NyaaAdapter(), "nyaa", "nyaa.si/?page=rss&q=one%20piece");
  await assertAnimeRssAdapter(new AcgRipAdapter(), "acg-rip", "acg.rip/.xml?term=one%20piece");
});

test("anime RSS adapters browse recent entries without a keyword", async () => {
  const cases = [
    [new MikanAdapter(), "mikanani.me/RSS/Classic"],
    [new DmhyAdapter(), "share.dmhy.org/topics/rss/rss.xml"],
    [new BangumiMoeAdapter(), "bangumi.moe/rss/latest"],
    [new NyaaAdapter(), "nyaa.si/?page=rss&c=1_0&f=0"],
    [new AcgRipAdapter(), "acg.rip/.xml"]
  ];

  for (const [adapter, urlPart] of cases) {
    await withFetchStub(
      (url) => assert.ok(url.includes(urlPart), `default browse should request ${urlPart}, got ${url}`),
      async () => {
        const result = await adapter.search({
          ownerUserId: "user-1",
          module: "anime",
          page: 1,
          pageSize: 10
        });
        assert.equal(result.healthy, true);
        assert.equal(result.hits.length, 1);
        assert.equal(result.hits[0].meta.nextAiringEpisode.provider, result.hits[0].source);
      }
    );
  }
});
