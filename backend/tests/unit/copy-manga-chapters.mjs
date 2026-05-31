import test from "node:test";
import assert from "node:assert/strict";
import { VeneraComicSearchAdapter } from "../../dist/modules/discover/adapters/venera-comic-search-adapter.js";

function createAdapter() {
  return new VeneraComicSearchAdapter(
    {
      async getComicSourceAccount() {
        return null;
      }
    },
    "copy-manga"
  );
}

function createSourceAdapter(source, account = null) {
  return new VeneraComicSearchAdapter(
    {
      async getComicSourceAccount() {
        return account;
      }
    },
    source
  );
}

test("Copy Manga chapter sync only requests the requested page size", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    if (String(url).includes("/api/v3/comic2/one-piece")) {
      return new Response(JSON.stringify({
        results: {
          groups: {
            default: { name: "默认", path_word: "default", count: 100 }
          }
        }
      }), { status: 200 });
    }
    return new Response(JSON.stringify({
      results: {
        total: 100,
        list: [
          { uuid: "c1", name: "第 1 话", index: "1" },
          { uuid: "c2", name: "第 2 话", index: "2" }
        ]
      }
    }), { status: 200 });
  };

  try {
    const chapters = await createAdapter().listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "copy-manga-one-piece",
      page: 1,
      pageSize: 2
    });

    assert.equal(chapters.length, 2);
    assert.ok(urls[1].includes("limit=2&offset=0"));
    assert.equal(urls.length, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Copy Manga browse defaults to ranking when no keyword is provided", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(JSON.stringify({
      results: {
        list: [
          {
            comic: {
              path_word: "one-piece",
              name: "One Piece",
              cover: "https://example.test/one-piece.jpg",
              datetime_updated: "2026-01-01"
            }
          }
        ]
      }
    }), { status: 200 });
  };

  try {
    const result = await createAdapter().search({
      ownerUserId: "user-1",
      module: "comic",
      page: 1,
      pageSize: 3
    });

    assert.equal(result.healthy, true);
    assert.equal(result.hits.length, 1);
    assert.equal(result.hits[0].sourceItemId, "copy-manga-one-piece");
    assert.ok(urls[0].includes("/api/v3/ranks?"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Copy Manga chapter sync reads groups nested under comic", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    if (String(url).includes("/api/v3/comic2/one-piece")) {
      return new Response(JSON.stringify({
        results: {
          comic: {
            groups: {
              default: { name: "Default", path_word: "default", count: 2 }
            }
          }
        }
      }), { status: 200 });
    }
    return new Response(JSON.stringify({
      results: {
        total: 2,
        list: [
          { uuid: "c1", name: "Chapter 1", index: "1" },
          { uuid: "c2", name: "Chapter 2", index: "2" }
        ]
      }
    }), { status: 200 });
  };

  try {
    const chapters = await createAdapter().listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "copy-manga-one-piece",
      page: 1,
      pageSize: 10
    });

    assert.equal(chapters.length, 2);
    assert.ok(urls[1].includes("/group/default/chapters?limit=10&offset=0"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Copy Manga chapter sync accepts embedded chapter arrays", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    results: {
      comic: {
        groups: {
          default: {
            name: "Default",
            path_word: "default",
            chapters: [
              { uuid: "c1", name: "Chapter 1", index: "1" },
              { uuid: "c2", name: "Chapter 2", index: "2" }
            ]
          }
        }
      }
    }
  }), { status: 200 });

  try {
    const chapters = await createAdapter().listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "copy-manga-one-piece",
      page: 1,
      pageSize: 10
    });

    assert.equal(chapters.length, 2);
    assert.equal(chapters[0].title, "Chapter 1");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Copy Manga chapter sync retries alternate API base when preferred base fails", async () => {
  const originalFetch = globalThis.fetch;
  const originalHttpProxy = process.env.HTTP_PROXY;
  const originalHttpsProxy = process.env.HTTPS_PROXY;
  const urls = [];
  delete process.env.HTTP_PROXY;
  delete process.env.HTTPS_PROXY;
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    if (String(url).startsWith("https://api.copy2000.online")) {
      return new Response("blocked", { status: 502 });
    }
    if (String(url).includes("/api/v3/comic2/one-piece")) {
      return new Response(JSON.stringify({
        results: {
          groups: {
            default: { name: "Default", path_word: "default", count: 1 }
          }
        }
      }), { status: 200 });
    }
    return new Response(JSON.stringify({
      results: {
        total: 1,
        list: [{ uuid: "c1", name: "Chapter 1", index: "1" }]
      }
    }), { status: 200 });
  };

  try {
    const chapters = await createAdapter().listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "copy-manga-one-piece",
      page: 1,
      pageSize: 10
    });

    assert.equal(chapters.length, 1);
    assert.ok(urls.some((url) => url.startsWith("https://api.copy-manga.com")));
  } finally {
    globalThis.fetch = originalFetch;
    if (originalHttpProxy === undefined) {
      delete process.env.HTTP_PROXY;
    } else {
      process.env.HTTP_PROXY = originalHttpProxy;
    }
    if (originalHttpsProxy === undefined) {
      delete process.env.HTTPS_PROXY;
    } else {
      process.env.HTTPS_PROXY = originalHttpsProxy;
    }
  }
});

test("Hot Manga preview fetches source detail by path word", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(JSON.stringify({
      results: {
        comic: {
          path_word: "one-piece",
          name: "One Piece",
          cover: "https://example.test/one-piece.jpg",
          brief: "Pirate adventure",
          datetime_updated: "2026-01-01",
          status: { display: "ongoing" }
        },
        groups: {
          default: { name: "Default", path_word: "default", count: 12 }
        }
      }
    }), { status: 200 });
  };

  try {
    const hit = await createSourceAdapter("hot-manga").getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "hot-manga-one-piece"
    });

    assert.ok(urls[0].includes("/api/v3/comic2/one-piece"));
    assert.equal(hit?.title, "One Piece");
    assert.equal(hit?.summary, "Pirate adventure");
    assert.equal(hit?.meta.chapterCount, 12);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("E-Hentai preview parses gallery detail HTML", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(`
    <html>
      <h1 id="gn">Gallery Title</h1>
      <div id="gdn">Artist Name</div>
      <div id="gd1"><img src="https://example.test/cover.jpg" /></div>
      <div id="gd5">Updated 2026-01-01</div>
      <div class="gt">tag-one</div>
      <div class="gtl">tag-two</div>
    </html>
  `, { status: 200 });

  try {
    const hit = await createSourceAdapter("ehentai").getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "ehentai-https%3A%2F%2Fe-hentai.org%2Fg%2F123%2Fabc%2F"
    });

    assert.equal(hit?.title, "Gallery Title");
    assert.equal(hit?.subtitle, "Artist Name");
    assert.equal(hit?.coverUrl, "https://example.test/cover.jpg");
    assert.deepEqual(hit?.tags, ["tag-one", "tag-two"]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("YKMH search uses result cards with useful preview fields before keyword suggestions", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(`
    <ul class="sear_keyword">
      <li data-key="1477"><a href="https://www.ykmh.net/manhua/Fatexyuejibenziheji/">Fate x 月姬本子合集</a></li>
    </ul>
    <ul class="list_con_li">
      <li class="list-comic" data-key="8">
        <a class="image-link" href="https://www.ykmh.net/manhua/haizeiwang/" title="海贼王">
          <img src="https://js.haotuyk.top/images/cover/one-piece.jpg" />
        </a>
        <p><a href="https://www.ykmh.net/manhua/haizeiwang/" title="海贼王">海贼王</a></p>
        <p class="auth"><a href="/author/oda/">尾田荣一郎</a></p>
        <p class="newPage">第1182话</p>
      </li>
    </ul>
  `, { status: 200 });

  try {
    const result = await createSourceAdapter("ykmh").search({
      ownerUserId: "user-1",
      module: "comic",
      q: "海贼王",
      page: 1,
      pageSize: 10
    });

    assert.equal(result.hits[0].sourceItemId, "ykmh-8");
    assert.equal(result.hits[0].title, "海贼王");
    assert.equal(result.hits[0].subtitle, "尾田荣一郎");
    assert.equal(result.hits[0].summary, "第1182话");
    assert.equal(result.hits[0].coverUrl, "https://js.haotuyk.top/images/cover/one-piece.jpg");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("ManhuaGui preview parses source detail page fields", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(`
    <html>
      <meta name="description" content="One Piece description" />
      <div class="book-cover"><p class="hcover"><img src="//cf.mhgui.com/cpic/h/1128.jpg" /></p></div>
      <div class="book-title"><h1>ONE PIECE航海王</h1><h2>海贼王</h2></div>
      <ul class="detail-list">
        <li><span><strong>漫画剧情：</strong><a title="热血">热血</a></span><span><strong>漫画作者：</strong><a>尾田荣一郎</a></span></li>
        <li class="status"><span><strong>漫画状态：</strong><span class="red">连载中</span>。最近于 [<span class="red">2026-05-13</span>] 更新至 [ <a>第1182话</a> ]。</span></li>
      </ul>
      <div id="intro-cut">海上冒险故事。</div>
      <a href="/comic/1128/1.html" title="第1话"></a>
      <a href="/comic/1128/2.html" title="第2话"></a>
    </html>
  `, { status: 200 });

  try {
    const hit = await createSourceAdapter("manhuagui").getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "manhuagui-1128"
    });

    assert.equal(hit?.title, "ONE PIECE航海王");
    assert.equal(hit?.subtitle, "海贼王");
    assert.equal(hit?.coverUrl, "https://cf.mhgui.com/cpic/h/1128.jpg");
    assert.equal(hit?.summary, "海上冒险故事。");
    assert.equal(hit?.releaseDate, "2026-05-13");
    assert.equal(hit?.meta.chapterCount, 2);
    assert.equal(hit?.meta.latestChapter, "第1182话");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
