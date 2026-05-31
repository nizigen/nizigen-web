import test from "node:test";
import assert from "node:assert/strict";
import { ComickAdapter } from "../../dist/modules/discover/adapters/comick-adapter.js";

async function withFetchStub(handler, run) {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return handler(String(url));
  };
  try {
    await run(urls);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

const comickComic = {
  id: 82468,
  title: "One Piece",
  slug: "one-piece",
  hid: "Hp59elN",
  description: "Pirate adventure",
  year: 1997,
  status: 1,
  content_rating: "safe",
  chapter_count: 2425,
  bayesian_rating: "9.12",
  default_thumbnail: "https://img.test/one-piece.jpg",
  updated_at: "2026-05-01T00:00:00.000Z"
};

test("Comick preview fetches comic detail by sourceItemId", async () => {
  await withFetchStub(
    async () => ({
      ok: true,
      status: 200,
      async json() {
        return { comic: comickComic };
      }
    }),
    async (urls) => {
      const hit = await new ComickAdapter().getBySourceItemId({
        ownerUserId: "user-1",
        module: "comic",
        sourceItemId: "comick-Hp59elN"
      });

      assert.ok(urls[0].includes("/api/comic/Hp59elN"));
      assert.equal(hit?.title, "One Piece");
      assert.equal(hit?.summary, "Pirate adventure");
      assert.equal(hit?.meta.chapterCount, 2425);
      assert.equal(hit?.meta.updatedAt, "2026-05-01T00:00:00.000Z");
    }
  );
});

test("Comick search maps chapter count for library progress", async () => {
  await withFetchStub(
    async () => ({
      ok: true,
      status: 200,
      async json() {
        return { data: [comickComic] };
      }
    }),
    async () => {
      const result = await new ComickAdapter().search({
        ownerUserId: "user-1",
        module: "comic",
        q: "one piece",
        page: 1,
        pageSize: 10
      });

      assert.equal(result.healthy, true);
      assert.equal(result.hits[0].sourceItemId, "comick-Hp59elN");
      assert.equal(result.hits[0].meta.chapterCount, 2425);
      assert.equal(result.hits[0].releaseDate, "1997-01-01");
    }
  );
});
