import test from "node:test";
import assert from "node:assert/strict";
import { AniListAdapter } from "../../dist/modules/discover/adapters/anilist-adapter.js";

async function withFetchStub(handler, run) {
  const originalFetch = globalThis.fetch;
  const urls = [];
  const bodies = [];
  globalThis.fetch = async (url, init = {}) => {
    urls.push(String(url));
    bodies.push(init.body ? JSON.parse(String(init.body)) : null);
    return handler(String(url), init);
  };
  try {
    await run(urls, bodies);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

function media(overrides = {}) {
  return {
    id: 21,
    title: { english: "One Piece", romaji: "ONE PIECE", native: "ワンピース" },
    description: "Pirate adventure",
    coverImage: { large: "https://img.test/one-piece.jpg" },
    genres: ["Action", "Adventure"],
    averageScore: 90,
    popularity: 1000,
    trending: 12,
    status: "RELEASING",
    format: "MANGA",
    startDate: { year: 1997, month: 7, day: 22 },
    chapters: 1200,
    volumes: 111,
    siteUrl: "https://anilist.co/manga/21/One-Piece/",
    ...overrides
  };
}

test("AniList comic search maps chapters into comic progress totals", async () => {
  await withFetchStub(
    async () => ({
      ok: true,
      status: 200,
      async json() {
        return { data: { Page: { media: [media()] } } };
      }
    }),
    async (_urls, bodies) => {
      const result = await new AniListAdapter().search({
        ownerUserId: "user-1",
        module: "comic",
        q: "one piece",
        page: 1,
        pageSize: 10
      });

      assert.equal(bodies[0].variables.type, "MANGA");
      assert.equal(result.healthy, true);
      assert.equal(result.hits[0].meta.chapterCount, 1200);
      assert.equal(result.hits[0].meta.totalChapters, 1200);
      assert.equal(result.hits[0].meta.volumes, 111);
      assert.equal(result.hits[0].meta.totalEpisodes, undefined);
    }
  );
});

test("AniList preview fetches a media item by sourceItemId", async () => {
  await withFetchStub(
    async () => ({
      ok: true,
      status: 200,
      async json() {
        return { data: { Media: media({ id: 42, title: { english: "Preview Manga" } }) } };
      }
    }),
    async (_urls, bodies) => {
      const hit = await new AniListAdapter().getBySourceItemId({
        ownerUserId: "user-1",
        module: "comic",
        sourceItemId: "anilist-42"
      });

      assert.equal(bodies[0].variables.id, 42);
      assert.equal(bodies[0].variables.type, "MANGA");
      assert.equal(hit?.title, "Preview Manga");
      assert.equal(hit?.meta.chapterCount, 1200);
    }
  );
});
