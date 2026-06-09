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

test("Manwaba search maps API results for aggregate discover", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(JSON.stringify({
      data: {
        list: [
          {
            id: 6566,
            title: "海贼王",
            author: "尾田荣一郎",
            cover: "https://www.mhtmh.org/cover.jpg",
            tags: "热血,冒险",
            status: 0,
            intro: "大海贼时代。",
            editTime: 1777608000
          }
        ]
      }
    }), { status: 200 });
  };

  try {
    const result = await createAdapter("manwaba").search({
      ownerUserId: "user-1",
      module: "comic",
      q: "海贼王",
      page: 2,
      pageSize: 3
    });

    const hit = result.hits[0];
    assert.equal(urls[0], "https://www.mhtmh.org/api/search?keyword=%E6%B5%B7%E8%B4%BC%E7%8E%8B&type=mh&page=2&pageSize=3");
    assert.equal(hit.sourceItemId, "manwaba-6566");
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

test("ManhuaGui search maps result cards for aggregate discover", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(`
      <ul>
        <li>
          <a href="/comic/1128/" title="ONE PIECE航海王">
            <img src="//cf.mhgui.com/cpic/h/1128.jpg" />
            <h3>ONE PIECE航海王</h3>
          </a>
        </li>
      </ul>
    `, { status: 200 });
  };

  try {
    const result = await createAdapter("manhuagui").search({
      ownerUserId: "user-1",
      module: "comic",
      q: "海贼王",
      page: 2,
      pageSize: 3
    });

    const hit = result.hits[0];
    assert.equal(urls[0], "https://www.manhuagui.com/s/%E6%B5%B7%E8%B4%BC%E7%8E%8B_p2.html");
    assert.equal(hit.sourceItemId, "manhuagui-1128");
    assert.equal(hit.title, "ONE PIECE航海王");
    assert.equal(hit.coverUrl, "https://cf.mhgui.com/cpic/h/1128.jpg");
    assert.equal(hit.meta.sourceUrl, "https://www.manhuagui.com/comic/1128/");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Hot Manga search maps copy-like API results for aggregate discover", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(JSON.stringify({
      results: {
        list: [
          {
            path_word: "kaizoku",
            name: "海贼王",
            cover: "https://api.2024manga.com/cover.jpg",
            datetime_updated: "2026-05-28",
            author: [{ name: "尾田荣一郎" }],
            theme: [{ name: "热血" }]
          }
        ]
      }
    }), { status: 200 });
  };

  try {
    const result = await createAdapter("hot-manga").search({
      ownerUserId: "user-1",
      module: "comic",
      q: "海贼王",
      page: 2,
      pageSize: 3
    });

    const hit = result.hits[0];
    assert.equal(urls[0], "https://api.2024manga.com/api/v3/search/comic?platform=3&q=%E6%B5%B7%E8%B4%BC%E7%8E%8B&limit=3&offset=3&free_type=1&_update=true");
    assert.equal(hit.sourceItemId, "hot-manga-kaizoku");
    assert.equal(hit.title, "海贼王");
    assert.equal(hit.subtitle, "尾田荣一郎");
    assert.equal(hit.releaseDate, "2026-05-28");
    assert.deepEqual(hit.tags, ["热血"]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("HTML card searchers map common source result fields", async () => {
  const cases = [
    {
      source: "ikmmh",
      expectedUrl: "https://www.ikmmh.com/search?searchkey=%E6%B5%B7%E8%B4%BC%E7%8E%8B",
      html: `
        <div class="book">
          <a href="/book/one-piece" title="海贼王">
            <img src="/thumb.jpg" />
          </a>
        </div>
      `,
      expectedSourceItemId: "ikmmh-one-piece",
      expectedCover: "https://www.ikmmh.com/thumb.jpg",
      expectedSourceUrl: "https://www.ikmmh.com/book/one-piece",
      page: 1
    },
    {
      source: "hitomi",
      expectedUrl: "https://hitomi.la/search.html?%E6%B5%B7%E8%B4%BC%E7%8E%8B&page=2",
      html: `
        <li>
          <a href="/manga/one-piece-123.html" title="ONE PIECE">
            <img src="//hitomi.la/thumb.jpg" />
            <h3>ONE PIECE</h3>
          </a>
        </li>
      `,
      expectedSourceItemId: "hitomi-one-piece-123.html",
      expectedCover: "https://hitomi.la/thumb.jpg",
      expectedSourceUrl: "https://hitomi.la/manga/one-piece-123.html"
    },
    {
      source: "wnacg",
      expectedUrl: "https://www.wnacg.com/search/?q=%E6%B5%B7%E8%B4%BC%E7%8E%8B&f=_all&s=create_time_DESC&syn=yes&page=2",
      html: `
        <div class="pic_box">
          <a href="/photos-index-aid-123.html" title="ONE PIECE">
            <img src="/thumb.jpg" />
          </a>
        </div>
      `,
      expectedSourceItemId: "wnacg-photos-index-aid-123.html",
      expectedCover: "https://www.wnacg.com/thumb.jpg",
      expectedSourceUrl: "https://www.wnacg.com/photos-index-aid-123.html"
    },
    {
      source: "jcomic",
      expectedUrl: "https://jcomic.net/search/%E6%B5%B7%E8%B4%BC%E7%8E%8B/2",
      html: `
        <div class="comic-card">
          <a href="/comic/one-piece" title="ONE PIECE">
            <img src="/thumb.jpg" />
            <h3>ONE PIECE</h3>
          </a>
        </div>
      `,
      expectedSourceItemId: "jcomic-one-piece",
      expectedCover: "https://jcomic.net/thumb.jpg",
      expectedSourceUrl: "https://jcomic.net/comic/one-piece"
    },
    {
      source: "manhuaren",
      expectedUrl: "https://www.manhuaren.com/search?title=%E6%B5%B7%E8%B4%BC%E7%8E%8B&language=1&page=2",
      html: `
        <li class="book-list">
          <a href="/manhua/onepiece" title="海贼王">
            <img src="/thumb.jpg" />
          </a>
        </li>
      `,
      expectedSourceItemId: "manhuaren-onepiece",
      expectedCover: "https://www.manhuaren.com/thumb.jpg",
      expectedSourceUrl: "https://www.manhuaren.com/manhua/onepiece"
    },
    {
      source: "mxs",
      expectedUrl: "https://www.mxs.co/search?keyword=%E6%B5%B7%E8%B4%BC%E7%8E%8B&page=2",
      html: `
        <div class="mh-item">
          <a href="/manga/one-piece" title="ONE PIECE">
            <img src="/thumb.jpg" />
          </a>
        </div>
      `,
      expectedSourceItemId: "mxs-one-piece",
      expectedCover: "https://www.mxs.co/thumb.jpg",
      expectedSourceUrl: "https://www.mxs.co/manga/one-piece"
    },
    {
      source: "mh1234",
      expectedUrl: "https://www.mh1234.com/search/?keywords=%E6%B5%B7%E8%B4%BC%E7%8E%8B&sort=time&page=2",
      html: `
        <li>
          <a href="/comic/1128/" title="海贼王">
            <img src="/thumb.jpg" />
          </a>
        </li>
      `,
      expectedSourceItemId: "mh1234-1128",
      expectedCover: "https://www.mh1234.com/thumb.jpg",
      expectedSourceUrl: "https://www.mh1234.com/comic/1128/"
    },
    {
      source: "goda",
      expectedUrl: "https://godamanga.online/s/%E6%B5%B7%E8%B4%BC%E7%8E%8B?page=2",
      html: `
        <div class="page-item-detail">
          <a href="/manga/one-piece" title="ONE PIECE">
            <img src="/thumb.jpg" />
          </a>
        </div>
      `,
      expectedSourceItemId: "goda-one-piece",
      expectedCover: "https://godamanga.online/thumb.jpg",
      expectedSourceUrl: "https://godamanga.online/manga/one-piece"
    },
    {
      source: "mh18",
      expectedUrl: "https://18comic.vip/s/%E6%B5%B7%E8%B4%BC%E7%8E%8B?page=2",
      html: `
        <div class="page-item-detail">
          <a href="/manga/one-piece" title="ONE PIECE">
            <img src="/thumb.jpg" />
          </a>
        </div>
      `,
      expectedSourceItemId: "mh18-one-piece",
      expectedCover: "https://18comic.vip/thumb.jpg",
      expectedSourceUrl: "https://18comic.vip/manga/one-piece"
    }
  ];

  for (const item of cases) {
    const originalFetch = globalThis.fetch;
    const urls = [];
    globalThis.fetch = async (url) => {
      urls.push(String(url));
      return new Response(item.html, { status: 200 });
    };

    try {
      const result = await createAdapter(item.source).search({
        ownerUserId: "user-1",
        module: "comic",
        q: "海贼王",
        page: item.page ?? 2,
        pageSize: 3
      });

      const hit = result.hits[0];
      const expectedTitle = ["ikmmh", "manhuaren", "mh1234"].includes(item.source) ? "海贼王" : "ONE PIECE";
      assert.equal(urls[0], item.expectedUrl);
      assert.ok(hit, `${item.source} should parse a search card`);
      assert.equal(hit.sourceItemId, item.expectedSourceItemId);
      assert.equal(hit.title, expectedTitle);
      assert.equal(hit.coverUrl, item.expectedCover);
      assert.equal(hit.meta.sourceUrl, item.expectedSourceUrl);
    } finally {
      globalThis.fetch = originalFetch;
    }
  }
});

test("common JSON and Svelte data searchers map aggregate fields", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    if (String(url).startsWith("https://h-comic.com")) {
      return new Response(`
        <script>
          data: [null, {
            data: {
              comics: [{
                id: 777,
                title: { display: "One Piece", english: "One Piece EN", japanese: "One Piece JP" },
                thumbnail: "https://h-comic.com/cover.jpg",
                comic_source: "hsource",
                media_id: "media-777",
                num_pages: 12,
                upload_date: 1717200000,
                tags: [{ name: "hot" }]
              }]
            }
          }], form: null
        </script>
      `, { status: 200 });
    }
    if (String(url).startsWith("https://api.creative-comic.tw")) {
      return new Response(JSON.stringify({
        data: {
          data: [
            {
              book_id: "tw-1",
              name: "海贼王",
              brief: "航向大海",
              image1: "https://api.creative-comic.tw/cover.jpg",
              description: "台湾漫画源搜索结果。",
              author: [{ name: "尾田荣一郎" }],
              type: { name: "冒险" }
            }
          ]
        }
      }), { status: 200 });
    }
    return new Response(JSON.stringify({
      data: {
        items: [
          {
            manga_code: "op",
            name: "海贼王",
            cover: "https://m.happymh.com/cover.jpg",
            author: "尾田荣一郎",
            genre_ids: "热血、冒险",
            last_chapter: "第99话"
          }
        ]
      }
    }), { status: 200 });
  };

  try {
    const hcomic = await createAdapter("hcomic").search({
      ownerUserId: "user-1",
      module: "comic",
      q: "海贼王",
      page: 2,
      pageSize: 3
    });
    const happy = await createAdapter("happy").search({
      ownerUserId: "user-1",
      module: "comic",
      q: "海贼王",
      page: 1,
      pageSize: 3
    });
    const ccc = await createAdapter("ccc").search({
      ownerUserId: "user-1",
      module: "comic",
      q: "海贼王",
      page: 2,
      pageSize: 3
    });

    assert.equal(urls[0], "https://h-comic.com/?q=%E6%B5%B7%E8%B4%BC%E7%8E%8B&tag=&page=2");
    assert.equal(urls[1], "https://m.happymh.com/v2.0/apis/manga/ssearch");
    assert.equal(urls[2], "https://api.creative-comic.tw/book?page=2&rows_per_page=3&keyword=%E6%B5%B7%E8%B4%BC%E7%8E%8B&class=2&sort_by=updated_at");
    assert.equal(hcomic.hits[0].sourceItemId, "hcomic-777|One Piece");
    assert.equal(hcomic.hits[0].title, "One Piece");
    assert.equal(hcomic.hits[0].coverUrl, "https://h-comic.com/cover.jpg");
    assert.deepEqual(hcomic.hits[0].tags, ["hot", "2024-06-01"]);
    assert.equal(happy.hits[0].sourceItemId, "happy-op");
    assert.equal(happy.hits[0].title, "海贼王");
    assert.equal(happy.hits[0].summary, "第99话");
    assert.deepEqual(happy.hits[0].tags, ["热血", "冒险"]);
    assert.equal(ccc.hits[0].sourceItemId, "ccc-tw-1");
    assert.equal(ccc.hits[0].title, "海贼王");
    assert.equal(ccc.hits[0].subtitle, "航向大海");
    assert.equal(ccc.hits[0].summary, "台湾漫画源搜索结果。");
    assert.deepEqual(ccc.hits[0].tags, ["尾田荣一郎", "冒险"]);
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
