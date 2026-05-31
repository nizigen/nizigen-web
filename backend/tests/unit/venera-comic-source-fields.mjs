import test from "node:test";
import assert from "node:assert/strict";
import { VeneraComicSearchAdapter } from "../../dist/modules/discover/adapters/venera-comic-search-adapter.js";

function createAdapter(source) {
  return new VeneraComicSearchAdapter(
    {
      async getComicSourceAccount() {
        return null;
      }
    },
    source
  );
}

test("ZaiManhua search maps latest chapter and update metadata", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    errno: 0,
    data: {
      list: [
        {
          id: 56793,
          comic_id: 0,
          authors: "acc198600",
          cover: "https://images.zaimanhua.com/webpic/10/one-piece.jpg",
          last_name: "第183.1话",
          status: "连载中",
          title: "坂田银时似乎想成为海贼王的样子",
          types: "AA,同人",
          alias_name: "坂田銀時似乎想成為海賊王的樣子",
          comic_py: "btyssihuxcwhaizeiwangdyz",
          last_update_chapter_name: "第183.1话",
          last_update_chapter_id: 123,
          last_updatetime: 1777608000
        }
      ]
    }
  }), { status: 200 });

  try {
    const result = await createAdapter("zaimanhua").search({
      ownerUserId: "user-1",
      module: "comic",
      q: "海贼王",
      page: 1,
      pageSize: 3
    });

    const hit = result.hits[0];
    assert.equal(hit.sourceItemId, "zaimanhua-56793");
    assert.equal(hit.subtitle, "acc198600");
    assert.equal(hit.summary, "第183.1话");
    assert.equal(hit.releaseDate, "2026-05-01T04:00:00.000Z");
    assert.equal(hit.meta.sourceUrl, "https://www.zaimanhua.com/comic/btyssihuxcwhaizeiwangdyz/");
    assert.equal(hit.meta.latestChapter, "第183.1话");
    assert.equal(hit.meta.latestChapterId, 123);
    assert.equal(hit.meta.updatedAt, "2026-05-01T04:00:00.000Z");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Komiic search maps update metadata and source URL", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    data: {
      searchComicsAndAuthors: {
        comics: [
          {
            id: "1234",
            title: "海賊王",
            status: "ongoing",
            year: 1997,
            imageUrl: "https://komiic.example/cover.jpg",
            dateUpdated: "2026-05-28",
            lastBookUpdate: "2026-05-27",
            lastChapterUpdate: "2026-05-28",
            views: 100,
            favoriteCount: 20,
            authors: [{ id: "a1", name: "尾田榮一郎" }],
            categories: [{ id: "c1", name: "冒險" }]
          }
        ]
      }
    }
  }), { status: 200 });

  try {
    const result = await createAdapter("komiic").search({
      ownerUserId: "user-1",
      module: "comic",
      q: "海賊王",
      page: 1,
      pageSize: 3
    });

    const hit = result.hits[0];
    assert.equal(hit.sourceItemId, "komiic-1234");
    assert.equal(hit.subtitle, "尾田榮一郎");
    assert.equal(hit.summary, "2026-05-28");
    assert.equal(hit.releaseDate, "2026-05-28");
    assert.equal(hit.meta.sourceUrl, "https://komiic.com/comic/1234");
    assert.equal(hit.meta.updatedAt, "2026-05-28");
    assert.equal(hit.meta.lastChapterUpdate, "2026-05-28");
    assert.deepEqual(hit.tags, ["冒險"]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Manwaba detail maps update metadata", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(JSON.stringify({
      data: {
        id: 6566,
        title: "海贼王",
        author: "尾田荣一郎",
        cover: "https://www.mhtmh.org/cover.jpg",
        tags: "热血,冒险",
        status: 0,
        intro: "大海贼时代。",
        editTime: 1777608000
      }
    }), { status: 200 });
  };

  try {
    const hit = await createAdapter("manwaba").getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "manwaba-6566"
    });

    assert.equal(urls[0], "https://www.mhtmh.org/api/comic/6566");
    assert.equal(hit.title, "海贼王");
    assert.equal(hit.subtitle, "尾田荣一郎");
    assert.equal(hit.summary, "大海贼时代。");
    assert.equal(hit.releaseDate, "2026-05-01T04:00:00.000Z");
    assert.equal(hit.meta.sourceUrl, "https://www.mhtmh.org/comic/6566");
    assert.equal(hit.meta.updatedAt, "2026-05-01T04:00:00.000Z");
    assert.deepEqual(hit.tags, ["热血", "冒险", "连载中"]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Manwaba chapter sync maps source chapters", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(JSON.stringify({
      data: [
        { id: 10, title: "第1话 冒险开始", sort: 1, editTime: 1777608000 },
        { id: 11, title: "第2话 出航", sort: 2, editTime: 1777694400 }
      ],
      pagination: { total: 2 }
    }), { status: 200 });
  };

  try {
    const chapters = await createAdapter("manwaba").listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "manwaba-6566",
      page: 1,
      pageSize: 2
    });

    assert.equal(urls[0], "https://www.mhtmh.org/api/comic/chapter?comicId=6566&page=1&pageSize=2");
    assert.equal(chapters.length, 2);
    assert.equal(chapters[0].id, "10");
    assert.equal(chapters[0].title, "第1话 冒险开始");
    assert.equal(chapters[0].number, "1");
    assert.equal(chapters[0].updatedAt, "2026-05-01T04:00:00.000Z");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
