import test from "node:test";
import assert from "node:assert/strict";
import {
  AllAnimeAdapter,
  AnimePaheAdapter,
  GogoAnimeAdapter,
  HiAnimeAdapter
} from "../../dist/modules/discover/adapters/anime-extension-adapters.js";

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

test("GogoAnime adapter searches and maps HTML cards", async () => {
  const html = `
    <ul>
      <li>
        <a href="/category/one-piece" title="One Piece"><img src="/cover.jpg"></a>
        <p class="name"><a href="/category/one-piece">One Piece</a></p>
        <p class="released">Released: 1999</p>
      </li>
    </ul>`;
  await withFetchStub(
    async () => ({ ok: true, status: 200, async text() { return html; } }),
    async (urls) => {
      const result = await new GogoAnimeAdapter().search({ ownerUserId: "u", module: "anime", q: "one piece", page: 1, pageSize: 10 });
      assert.ok(urls[0].includes("gogoanimes.app/search.html?keyword=one%20piece"));
      assert.equal(result.healthy, true);
      assert.equal(result.hits[0].source, "gogoanime");
      assert.equal(result.hits[0].title, "One Piece");
      assert.equal(result.hits[0].coverUrl, "https://www.gogoanimes.app/cover.jpg");
    }
  );
});

test("GogoAnime adapter browses popular page without a keyword", async () => {
  const html = `
    <ul>
      <li>
        <a href="/category/solo-leveling" title="Solo Leveling"><img src="/solo.jpg"></a>
        <p class="name"><a href="/category/solo-leveling">Solo Leveling</a></p>
        <p class="released">Released: 2024</p>
      </li>
    </ul>`;
  await withFetchStub(
    async () => ({ ok: true, status: 200, async text() { return html; } }),
    async (urls) => {
      const result = await new GogoAnimeAdapter().search({ ownerUserId: "u", module: "anime", page: 2, pageSize: 10 });
      assert.ok(urls[0].includes("gogoanimes.app/popular.html?page=2"));
      assert.equal(result.healthy, true);
      assert.equal(result.hits[0].title, "Solo Leveling");
    }
  );
});


test("AnimePahe adapter searches and maps API results", async () => {
  const payload = {
    data: [
      {
        id: 1,
        session: "abc123",
        title: "Frieren",
        type: "TV",
        poster: "https://img.test/frieren.jpg",
        status: "Completed",
        year: 2023,
        score: 8.8,
        episodes: 28
      }
    ]
  };
  await withFetchStub(
    async () => ({ ok: true, status: 200, async text() { return JSON.stringify(payload); } }),
    async (urls) => {
      const result = await new AnimePaheAdapter().search({ ownerUserId: "u", module: "anime", q: "frieren", page: 1, pageSize: 10 });
      assert.ok(urls[0].includes("animepahe.ru/api?m=search&q=frieren"));
      assert.equal(result.healthy, true);
      assert.equal(result.hits[0].sourceItemId, "animepahe-abc123");
      assert.equal(result.hits[0].releaseDate, "2023-01-01");
      assert.equal(result.hits[0].meta.totalEpisodes, 28);
      assert.equal(result.hits[0].meta.episodes, 28);
    }
  );
});

test("AnimePahe adapter browses airing API without a keyword", async () => {
  const payload = {
    data: [
      {
        id: 7,
        session: "airing123",
        title: "Airing Show",
        type: "TV",
        poster: "https://img.test/airing.jpg",
        status: "Airing",
        year: 2026
      }
    ]
  };
  await withFetchStub(
    async () => ({ ok: true, status: 200, async text() { return JSON.stringify(payload); } }),
    async (urls) => {
      const result = await new AnimePaheAdapter().search({ ownerUserId: "u", module: "anime", page: 3, pageSize: 10 });
      assert.ok(urls[0].includes("animepahe.ru/api?m=airing&page=3"));
      assert.equal(result.healthy, true);
      assert.equal(result.hits[0].sourceItemId, "animepahe-airing123");
    }
  );
});


test("AnimePahe adapter paginates API results locally when upstream returns a batch", async () => {
  const payload = {
    data: [
      { id: 1, session: "first", title: "First", type: "TV", poster: "https://img.test/1.jpg" },
      { id: 2, session: "second", title: "Second", type: "TV", poster: "https://img.test/2.jpg" }
    ]
  };
  await withFetchStub(
    async () => ({ ok: true, status: 200, async text() { return JSON.stringify(payload); } }),
    async () => {
      const result = await new AnimePaheAdapter().search({ ownerUserId: "u", module: "anime", q: "test", page: 2, pageSize: 1 });
      assert.equal(result.healthy, true);
      assert.deepEqual(result.hits.map((hit) => hit.title), ["Second"]);
    }
  );
});

test("HiAnime adapter searches and maps HTML cards", async () => {
  const html = `
    <div class="flw-item">
      <div class="film-poster"><a href="/watch/one-piece-100"><img data-src="https://img.test/op.jpg"></a></div>
      <div class="film-detail">
        <h3 class="film-name"><a href="/watch/one-piece-100">One Piece</a></h3>
        <span class="fdi-item">TV</span><span class="fdi-item">24m</span>
      </div>
    </div>`;
  await withFetchStub(
    async () => ({ ok: true, status: 200, async text() { return html; } }),
    async (urls) => {
      const result = await new HiAnimeAdapter().search({ ownerUserId: "u", module: "anime", q: "one piece", page: 1, pageSize: 10 });
      assert.ok(urls[0].includes("hianime.to/search?keyword=one%20piece"));
      assert.equal(result.healthy, true);
      assert.equal(result.hits[0].source, "hianime");
      assert.equal(result.hits[0].summary, "TV · 24m");
    }
  );
});

test("HiAnime adapter browses most popular page without a keyword", async () => {
  const html = `
    <div class="flw-item">
      <div class="film-poster"><a href="/watch/dandadan-200"><img data-src="https://img.test/d.jpg"></a></div>
      <div class="film-detail">
        <h3 class="film-name"><a href="/watch/dandadan-200">Dandadan</a></h3>
        <span class="fdi-item">TV</span><span class="fdi-item">24m</span>
      </div>
    </div>`;
  await withFetchStub(
    async () => ({ ok: true, status: 200, async text() { return html; } }),
    async (urls) => {
      const result = await new HiAnimeAdapter().search({ ownerUserId: "u", module: "anime", page: 2, pageSize: 10 });
      assert.ok(urls[0].includes("hianime.to/most-popular?page=2"));
      assert.equal(result.healthy, true);
      assert.equal(result.hits[0].title, "Dandadan");
    }
  );
});


test("AllAnime adapter searches and maps GraphQL results", async () => {
  const payload = {
    data: {
      shows: {
        edges: [
          {
            _id: "show-1",
            name: "Dandadan",
            englishName: "Dan Da Dan",
            nativeName: "ダンダダン",
            thumbnail: "thumb.jpg",
            score: 8.2,
            type: "TV",
            status: "RELEASING",
            seasonYear: 2024,
            episodeCount: 12
          }
        ]
      }
    }
  };
  await withFetchStub(
    async () => ({ ok: true, status: 200, async text() { return JSON.stringify(payload); } }),
    async (urls) => {
      const result = await new AllAnimeAdapter().search({ ownerUserId: "u", module: "anime", q: "dandadan", page: 1, pageSize: 10 });
      assert.ok(urls[0].includes("api.allanime.day/api?"));
      assert.equal(result.healthy, true);
      assert.equal(result.hits[0].title, "Dan Da Dan");
      assert.equal(result.hits[0].coverUrl, "https://wp.youtube-anime.com/aln.youtube-anime.com/thumb.jpg");
      assert.equal(result.hits[0].releaseDate, "2024-01-01");
      assert.equal(result.hits[0].meta.totalEpisodes, 12);
    }
  );
});

test("AllAnime adapter browses with an empty query", async () => {
  const payload = {
    data: {
      shows: {
        edges: [
          {
            _id: "show-2",
            name: "Browse Show",
            thumbnail: "browse.jpg",
            type: "TV",
            status: "RELEASING"
          }
        ]
      }
    }
  };
  await withFetchStub(
    async () => ({ ok: true, status: 200, async text() { return JSON.stringify(payload); } }),
    async (urls) => {
      const result = await new AllAnimeAdapter().search({ ownerUserId: "u", module: "anime", page: 1, pageSize: 10 });
      const decodedUrl = decodeURIComponent(urls[0]);
      assert.ok(decodedUrl.includes('"query":""'));
      assert.equal(result.healthy, true);
      assert.equal(result.hits[0].title, "Browse Show");
    }
  );
});
