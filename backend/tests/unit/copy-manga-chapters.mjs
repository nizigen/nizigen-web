import test from "node:test";
import assert from "node:assert/strict";
import { createCipheriv, createHash } from "node:crypto";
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

function encryptJmPayload(payload, time) {
  const key = Buffer.from(createHash("md5").update(`${time}185Hcomic3PAPP7R`, "utf8").digest("hex"), "utf8");
  const cipher = createCipheriv("aes-256-ecb", key, null);
  cipher.setAutoPadding(true);
  return Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final()
  ]).toString("base64");
}

function jmResponse(payload, init) {
  const headers = new Headers(init?.headers);
  const time = headers.get("tokenparam")?.split(",")[0] ?? Math.floor(Date.now() / 1000).toString();
  return new Response(JSON.stringify({ data: encryptJmPayload(payload, time) }), { status: 200 });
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

test("nHentai detail and chapters use the public gallery payload", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(JSON.stringify({
      id: 123,
      media_id: "987654",
      num_pages: 2,
      title: {
        english: "Sample Gallery",
        japanese: "サンプル"
      },
      tags: [{ name: "full color" }],
      images: {
        thumbnail: { t: "j" },
        pages: [{ t: "j" }, { t: "p" }]
      }
    }), { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("nhentai");
    const detail = await adapter.getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "nhentai-123"
    });
    const chapters = await adapter.listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "nhentai-123"
    });

    assert.equal(detail?.title, "Sample Gallery");
    assert.equal(detail?.sourceItemId, "nhentai-123");
    assert.equal(detail?.meta.pageCount, 2);
    assert.equal(detail?.meta.mediaId, "987654");
    assert.deepEqual(chapters, [
      {
        id: "gallery",
        sort: 1,
        title: "全本 2 页",
        number: "1",
        group: null,
        updatedAt: null,
        externalUrl: "https://nhentai.net/g/123/"
      }
    ]);
    assert.equal(urls.length, 2);
    assert.ok(urls.every((url) => url.includes("/api/gallery/123")));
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
    assert.equal(result.hits[0].summary, null);
    assert.equal(result.hits[0].releaseDate, "2026-01-01");
    assert.ok(urls[0].includes("/api/v3/ranks?"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Copy Manga favorites expose source reading progress metadata", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    if (String(url).includes("/member/browse/comics")) {
      return new Response(JSON.stringify({
        results: {
          list: [
            {
              comic: {
                path_word: "one-piece",
                name: "One Piece"
              },
              browse: {
                chapter_name: "Chapter 7",
                chapter_uuid: "chapter-7",
                datetime_updated: "2026-06-05T08:00:00Z"
              }
            }
          ]
        }
      }), { status: 200 });
    }
    return new Response(JSON.stringify({
      results: {
        list: [
          {
            comic: {
              path_word: "one-piece",
              name: "One Piece",
              cover: "https://example.test/one-piece.jpg"
            }
          }
        ]
      }
    }), { status: 200 });
  };

  try {
    const result = await createSourceAdapter("copy-manga", { token: "token-a" }).listFavorites({
      ownerUserId: "user-1",
      module: "comic",
      page: 1,
      pageSize: 10
    });

    assert.equal(result.healthy, true);
    assert.equal(result.hits[0].meta.sourceProgress.current, 7);
    assert.equal(result.hits[0].meta.sourceProgress.chapterTitle, "Chapter 7");
    assert.equal(result.hits[0].meta.sourceProgress.chapterId, "chapter-7");
    assert.ok(urls.some((url) => url.includes("/member/browse/comics")));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Copy Manga source favorite removal posts collect off with comic uuid", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({
      url: String(url),
      method: init?.method ?? "GET",
      body: typeof init?.body === "string" ? init.body : "",
      authorization: new Headers(init?.headers).get("authorization")
    });
    if (String(url).includes("/api/v3/comic2/one-piece")) {
      return new Response(JSON.stringify({
        results: {
          comic: {
            uuid: "uuid-one-piece",
            path_word: "one-piece",
            name: "One Piece"
          }
        }
      }), { status: 200 });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  try {
    const result = await createSourceAdapter("copy-manga", { token: "token-a" }).mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "copy-manga-one-piece",
      action: "remove"
    });

    assert.equal(result.healthy, true);
    assert.equal(result.favorited, false);
    assert.ok(calls[0].url.includes("/api/v3/comic2/one-piece"));
    assert.equal(calls[1].url, "https://api.copy2000.online/api/v3/member/collect/comic");
    assert.equal(calls[1].method, "POST");
    assert.equal(calls[1].authorization, "Token token-a");
    assert.equal(calls[1].body, "comic_id=uuid-one-piece&is_collect=0&authorization=Token+token-a");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Copy Manga source favorite add posts collect on with comic uuid", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({
      url: String(url),
      method: init?.method ?? "GET",
      body: typeof init?.body === "string" ? init.body : "",
      authorization: new Headers(init?.headers).get("authorization")
    });
    if (String(url).includes("/api/v3/comic2/one-piece")) {
      return new Response(JSON.stringify({
        results: {
          comic: {
            uuid: "uuid-one-piece",
            path_word: "one-piece",
            name: "One Piece"
          }
        }
      }), { status: 200 });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  try {
    const result = await createSourceAdapter("copy-manga", { token: "token-a" }).mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "copy-manga-one-piece",
      action: "add"
    });

    assert.equal(result.healthy, true);
    assert.equal(result.favorited, true);
    assert.ok(calls[0].url.includes("/api/v3/comic2/one-piece"));
    assert.equal(calls[1].url, "https://api.copy2000.online/api/v3/member/collect/comic");
    assert.equal(calls[1].method, "POST");
    assert.equal(calls[1].authorization, "Token token-a");
    assert.equal(calls[1].body, "comic_id=uuid-one-piece&is_collect=1&authorization=Token+token-a");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("nHentai favorites read logged-in account favorites", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(JSON.stringify({
      result: [
        {
          id: 177013,
          media_id: "987654",
          title: { english: "Favorite Gallery" },
          images: { thumbnail: { t: "j" }, cover: { t: "j" } },
          tags: [{ name: "english" }, { name: "artist:test" }],
          num_pages: 42
        }
      ],
      num_pages: 1
    }), { status: 200 });
  };

  try {
    const result = await createSourceAdapter("nhentai", { cookie: "sessionid=abc" }).listFavorites({
      ownerUserId: "user-1",
      module: "comic",
      page: 1,
      pageSize: 10
    });

    assert.equal(result.healthy, true);
    assert.equal(result.hits.length, 1);
    assert.equal(result.hits[0].sourceItemId, "nhentai-177013");
    assert.equal(result.hits[0].title, "Favorite Gallery");
    assert.equal(result.hits[0].coverUrl, "https://t.nhentai.net/galleries/987654/thumb.jpg");
    assert.deepEqual(result.hits[0].tags, ["english", "artist:test"]);
    assert.equal(result.hits[0].meta.pageCount, 42);
    assert.ok(urls[0].includes("/api/v2/favorites?page=1"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("nHentai source favorite removal uses v2 favorite endpoint", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), method: init?.method, cookie: new Headers(init?.headers).get("cookie") });
    return new Response("", { status: 200 });
  };

  try {
    const result = await createSourceAdapter("nhentai", { cookie: "sessionid=abc" }).mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "nhentai-177013",
      action: "remove"
    });

    assert.equal(result.healthy, true);
    assert.equal(result.favorited, false);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "https://nhentai.net/api/v2/galleries/177013/favorite");
    assert.equal(calls[0].method, "DELETE");
    assert.equal(calls[0].cookie, "sessionid=abc");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("nHentai source favorite add uses v2 favorite endpoint", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), method: init?.method, cookie: new Headers(init?.headers).get("cookie") });
    return new Response("", { status: 200 });
  };

  try {
    const result = await createSourceAdapter("nhentai", { cookie: "sessionid=abc" }).mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "nhentai-177013",
      action: "add"
    });

    assert.equal(result.healthy, true);
    assert.equal(result.favorited, true);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "https://nhentai.net/api/v2/galleries/177013/favorite");
    assert.equal(calls[0].method, "POST");
    assert.equal(calls[0].cookie, "sessionid=abc");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("nHentai source favorite removal falls back to csrf legacy endpoint", async () => {
  const originalFetch = globalThis.fetch;
  const originalHttpProxy = process.env.HTTP_PROXY;
  const originalHttpsProxy = process.env.HTTPS_PROXY;
  const calls = [];
  delete process.env.HTTP_PROXY;
  delete process.env.HTTPS_PROXY;
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), method: init?.method, csrf: new Headers(init?.headers).get("x-csrftoken") });
    if (String(url).includes("/api/v2/galleries/177013/favorite")) {
      return new Response("blocked", { status: 500 });
    }
    if (String(url).includes("/g/177013/")) {
      return new Response('<script>csrf_token: "csrf-a", other: true</script>', { status: 200 });
    }
    return new Response("", { status: 200 });
  };

  try {
    const result = await createSourceAdapter("nhentai", { cookie: "sessionid=abc" }).mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "nh177013",
      action: "remove"
    });

    assert.equal(result.healthy, true);
    assert.equal(result.favorited, false);
    assert.equal(calls[2].url, "https://nhentai.net/api/gallery/177013/unfavorite");
    assert.equal(calls[2].method, "POST");
    assert.equal(calls[2].csrf, "csrf-a");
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

test("nHentai source favorite add falls back to csrf legacy endpoint", async () => {
  const originalFetch = globalThis.fetch;
  const originalHttpProxy = process.env.HTTP_PROXY;
  const originalHttpsProxy = process.env.HTTPS_PROXY;
  const calls = [];
  delete process.env.HTTP_PROXY;
  delete process.env.HTTPS_PROXY;
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), method: init?.method, csrf: new Headers(init?.headers).get("x-csrftoken") });
    if (String(url).includes("/api/v2/galleries/177013/favorite")) {
      return new Response("blocked", { status: 500 });
    }
    if (String(url).includes("/g/177013/")) {
      return new Response('<script>csrf_token: "csrf-a", other: true</script>', { status: 200 });
    }
    return new Response("", { status: 200 });
  };

  try {
    const result = await createSourceAdapter("nhentai", { cookie: "sessionid=abc" }).mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "nh177013",
      action: "add"
    });

    assert.equal(result.healthy, true);
    assert.equal(result.favorited, true);
    assert.equal(calls[2].url, "https://nhentai.net/api/gallery/177013/favorite");
    assert.equal(calls[2].method, "POST");
    assert.equal(calls[2].csrf, "csrf-a");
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

test("Baozi favorites read logged-in bookshelf", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(`
      <html>
        <div class="bookshelf-items">
          <div class="poster"><amp-img src="https://example.test/baozi.jpg"></amp-img></div>
          <div class="info">
            <h4><a href="/comic/one-piece">One Piece</a></h4>
            <ul>
              <li>状态：连载中</li>
              <li>作者：尾田荣一郎</li>
              <li>地区：日本</li>
              <li>题材：热血</li>
              <li><a>更新至 第1182话</a></li>
            </ul>
          </div>
        </div>
      </html>
    `, { status: 200 });
  };

  try {
    const result = await createSourceAdapter("baozi", { cookie: "session=abc" }).listFavorites({
      ownerUserId: "user-1",
      module: "comic",
      page: 1,
      pageSize: 10
    });

    assert.equal(result.healthy, true);
    assert.equal(result.hits.length, 1);
    assert.equal(result.hits[0].sourceItemId, "baozi-one-piece");
    assert.equal(result.hits[0].title, "One Piece");
    assert.equal(result.hits[0].subtitle, "尾田荣一郎");
    assert.equal(result.hits[0].coverUrl, "https://example.test/baozi.jpg");
    assert.equal(result.hits[0].summary, "更新至 第1182话");
    assert.ok(urls[0].includes("/user/my_bookshelf"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Baozi source favorite removal posts delete bookmark", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({
      url: String(url),
      method: init?.method,
      cookie: new Headers(init?.headers).get("cookie")
    });
    return new Response("", { status: 200 });
  };

  try {
    const result = await createSourceAdapter("baozi", { cookie: "session=abc" }).mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "baozi-one-piece",
      action: "remove"
    });

    assert.equal(result.healthy, true);
    assert.equal(result.favorited, false);
    assert.equal(calls[0].url, "https://cn.baozimh.com/user/operation_v2?op=del_bookmark&comic_id=one-piece");
    assert.equal(calls[0].method, "POST");
    assert.equal(calls[0].cookie, "session=abc");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Baozi source favorite add posts set bookmark", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({
      url: String(url),
      method: init?.method,
      cookie: new Headers(init?.headers).get("cookie")
    });
    return new Response("", { status: 200 });
  };

  try {
    const result = await createSourceAdapter("baozi", { cookie: "session=abc" }).mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "baozi-one-piece",
      action: "add"
    });

    assert.equal(result.healthy, true);
    assert.equal(result.favorited, true);
    assert.equal(calls[0].url, "https://cn.baozimh.com/user/operation_v2?op=set_bookmark&comic_id=one-piece&chapter_slot=0");
    assert.equal(calls[0].method, "POST");
    assert.equal(calls[0].cookie, "session=abc");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Picacg favorites read logged-in favorite list", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  const authHeaders = [];
  globalThis.fetch = async (url, init) => {
    urls.push(String(url));
    authHeaders.push(new Headers(init?.headers).get("authorization"));
    return new Response(JSON.stringify({
      data: {
        comics: {
          docs: [
            {
              _id: "picacg-1",
              title: "Pica Favorite",
              author: "Author P",
              description: "Favorite item",
              thumb: {
                fileServer: "https://img.example.test",
                path: "cover.jpg"
              },
              tags: ["tag-a"],
              categories: ["cat-a"],
              pagesCount: 22
            }
          ]
        }
      }
    }), { status: 200 });
  };

  try {
    const result = await createSourceAdapter("picacg", {
      token: "token-p",
      baseUrl: "https://pica.example.test",
      favoriteSort: "da"
    }).listFavorites({
      ownerUserId: "user-1",
      module: "comic",
      page: 2,
      pageSize: 10
    });

    assert.equal(result.healthy, true);
    assert.equal(result.hits.length, 1);
    assert.equal(result.hits[0].sourceItemId, "picacg-picacg-1");
    assert.equal(result.hits[0].title, "Pica Favorite");
    assert.equal(result.hits[0].coverUrl, "https://img.example.test/static/cover.jpg");
    assert.deepEqual(result.hits[0].tags, ["tag-a", "cat-a"]);
    assert.equal(result.hits[0].meta.pagesCount, 22);
    assert.equal(urls[0], "https://pica.example.test/users/favourite?page=2&s=da");
    assert.equal(authHeaders[0], "token-p");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Picacg source favorite removal posts favorite toggle", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({
      url: String(url),
      method: init?.method,
      body: typeof init?.body === "string" ? init.body : "",
      authorization: new Headers(init?.headers).get("authorization")
    });
    return new Response(JSON.stringify({ data: { action: "un_favourite" } }), { status: 200 });
  };

  try {
    const result = await createSourceAdapter("picacg", {
      token: "token-p",
      baseUrl: "https://pica.example.test"
    }).mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "picacg-picacg-1",
      action: "remove"
    });

    assert.equal(result.healthy, true);
    assert.equal(result.favorited, false);
    assert.equal(calls[0].url, "https://pica.example.test/comics/picacg-1/favourite");
    assert.equal(calls[0].method, "POST");
    assert.equal(calls[0].body, "{}");
    assert.equal(calls[0].authorization, "token-p");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Picacg preview detail exposes remote favorite state", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({
      url: String(url),
      method: init?.method ?? "GET",
      authorization: new Headers(init?.headers).get("authorization")
    });
    return new Response(JSON.stringify({
      data: {
        comic: {
          _id: "picacg-1",
          title: "Pica Detail",
          author: "Author P",
          description: "Detail item",
          thumb: {
            fileServer: "https://img.example.test",
            path: "cover.jpg"
          },
          tags: ["tag-a"],
          categories: ["cat-a"],
          pagesCount: 22,
          isFavourite: false
        }
      }
    }), { status: 200 });
  };

  try {
    const hit = await createSourceAdapter("picacg", {
      token: "token-p",
      baseUrl: "https://pica.example.test"
    }).getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "picacg-picacg-1"
    });

    assert.equal(hit.sourceItemId, "picacg-picacg-1");
    assert.equal(hit.title, "Pica Detail");
    assert.equal(hit.meta.sourceFavorite.favorited, false);
    assert.equal(calls[0].url, "https://pica.example.test/comics/picacg-1");
    assert.equal(calls[0].method, "GET");
    assert.equal(calls[0].authorization, "token-p");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Picacg chapter sync reads episode orders for reader entry", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = null;
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response(JSON.stringify({
      data: {
        eps: {
          docs: [
            { order: 2, title: "第 2 话", updated_at: "2026-06-02T00:00:00.000Z" },
            { order: 1, title: "第 1 话", updated_at: "2026-06-01T00:00:00.000Z" }
          ]
        }
      }
    }), { status: 200 });
  };

  try {
    const chapters = await createSourceAdapter("picacg", {
      token: "token-p",
      baseUrl: "https://pica.example.test"
    }).listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "picacg-picacg-1",
      page: 2,
      pageSize: 10
    });

    assert.ok(requestedUrl.includes("/comics/picacg-1/eps?page=2"));
    assert.deepEqual(chapters, [
      {
        id: "1",
        sort: 1,
        title: "第 1 话",
        number: "1",
        updatedAt: "2026-06-01T00:00:00.000Z",
        externalUrl: null
      },
      {
        id: "2",
        sort: 2,
        title: "第 2 话",
        number: "2",
        updatedAt: "2026-06-02T00:00:00.000Z",
        externalUrl: null
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Picacg source favorite add posts favorite toggle", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({
      url: String(url),
      method: init?.method,
      body: typeof init?.body === "string" ? init.body : "",
      authorization: new Headers(init?.headers).get("authorization")
    });
    return new Response(JSON.stringify({ data: { action: "favourite" } }), { status: 200 });
  };

  try {
    const result = await createSourceAdapter("picacg", {
      token: "token-p",
      baseUrl: "https://pica.example.test"
    }).mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "picacg-picacg-1",
      action: "add"
    });

    assert.equal(result.healthy, true);
    assert.equal(result.favorited, true);
    assert.equal(calls[0].url, "https://pica.example.test/comics/picacg-1/favourite");
    assert.equal(calls[0].method, "POST");
    assert.equal(calls[0].body, "{}");
    assert.equal(calls[0].authorization, "token-p");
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

test("Copy Manga chapter sync falls back to public detail HTML when app API is blocked", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    if (String(url).includes("/api/v3/comic2/one-piece")) {
      return new Response(JSON.stringify({
        code: 210,
        message: "blocked",
        results: { detail: "blocked" }
      }), { status: 200 });
    }
    return new Response(`
      <html>
        <a href="/comic/one-piece/chapter/chapter-1080" title="第 1080 話">第 1080 話</a>
      </html>
    `, { status: 200 });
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
    assert.equal(chapters[0].title, "第 1080 話");
    assert.equal(chapters[0].number, "1080");
    assert.ok(urls.some((url) => url.includes("www.copy20.com/comic/one-piece")));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Copy Manga public detail fallback ignores generic start reading links", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes("/api/v3/comic2/one-piece")) {
      return new Response(JSON.stringify({
        code: 210,
        message: "blocked",
        results: { detail: "blocked" }
      }), { status: 200 });
    }
    return new Response(`
      <html>
        <a href="/comic/one-piece/chapter/start-reading"><span>開始閱讀</span></a>
      </html>
    `, { status: 200 });
  };

  try {
    const chapters = await createAdapter().listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "copy-manga-one-piece",
      page: 1,
      pageSize: 10
    });

    assert.equal(chapters.length, 0);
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

test("Hot Manga chapter sync reuses embedded CopyManga-like groups", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.ok(String(url).includes("/api/v3/comic2/one-piece"));
    return new Response(JSON.stringify({
      results: {
        comic: { path_word: "one-piece", name: "One Piece" },
        groups: {
          default: {
            name: "Default",
            path_word: "default",
            chapters: [
              { uuid: "chapter-a", name: "第 1 话", index: "1", datetime_updated: "2026-01-01" },
              { uuid: "chapter-b", name: "第 2 话", index: "2", datetime_updated: "2026-01-02" }
            ]
          }
        }
      }
    }), { status: 200 });
  };

  try {
    const chapters = await createSourceAdapter("hot-manga").listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "hot-manga-one-piece",
      page: 1,
      pageSize: 20
    });

    assert.deepEqual(chapters, [
      {
        id: "chapter-a",
        sort: 1,
        title: "第 1 话",
        number: "1",
        group: "Default",
        updatedAt: "2026-01-01",
        externalUrl: null
      },
      {
        id: "chapter-b",
        sort: 2,
        title: "第 2 话",
        number: "2",
        group: "Default",
        updatedAt: "2026-01-02",
        externalUrl: null
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Hot Manga favorites read logged-in collection list", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({
      url: String(url),
      authorization: new Headers(init?.headers).get("authorization")
    });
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
    const result = await createSourceAdapter("hot-manga", { token: "token-hot" }).listFavorites({
      ownerUserId: "user-1",
      module: "comic",
      page: 2,
      pageSize: 5
    });

    assert.equal(result.healthy, true);
    assert.equal(result.hits.length, 1);
    assert.equal(result.hits[0].sourceItemId, "hot-manga-one-piece");
    assert.equal(result.hits[0].title, "One Piece");
    assert.equal(result.hits[0].releaseDate, "2026-01-01");
    assert.equal(calls[0].url, "https://api.2024manga.com/api/v3/member/collect/comics?limit=5&offset=5&free_type=1&ordering=-datetime_updated");
    assert.equal(calls[0].authorization, "Token token-hot");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Hot Manga source favorite add and remove use CopyManga-like collect endpoint", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({
      url: String(url),
      method: init?.method ?? "GET",
      authorization: new Headers(init?.headers).get("authorization"),
      body: typeof init?.body === "string" ? init.body : ""
    });
    if (String(url).includes("/api/v3/comic2/one-piece")) {
      return new Response(JSON.stringify({
        results: {
          comic: {
            uuid: "uuid-one-piece",
            path_word: "one-piece",
            name: "One Piece"
          }
        }
      }), { status: 200 });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("hot-manga", { token: "token-hot" });
    const addResult = await adapter.mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "hot-manga-one-piece",
      action: "add"
    });
    const removeResult = await adapter.mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "hot-manga-one-piece",
      action: "remove"
    });

    assert.equal(addResult.healthy, true);
    assert.equal(addResult.favorited, true);
    assert.equal(removeResult.healthy, true);
    assert.equal(removeResult.favorited, false);
    assert.deepEqual(calls.map((call) => call.url), [
      "https://api.2024manga.com/api/v3/comic2/one-piece?in_mainland=true&platform=3",
      "https://api.2024manga.com/api/v3/member/collect/comic",
      "https://api.2024manga.com/api/v3/comic2/one-piece?in_mainland=true&platform=3",
      "https://api.2024manga.com/api/v3/member/collect/comic"
    ]);
    assert.equal(calls[1].method, "POST");
    assert.equal(calls[1].authorization, "Token token-hot");
    assert.equal(calls[1].body, "comic_id=uuid-one-piece&is_collect=1&authorization=Token+token-hot");
    assert.equal(calls[3].body, "comic_id=uuid-one-piece&is_collect=0&authorization=Token+token-hot");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Copy Manga preview exposes source favorite state when detail returns it", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    results: {
      comic: {
        path_word: "one-piece",
        name: "One Piece",
        uuid: "uuid-one-piece",
        is_collect: true
      },
      groups: {}
    }
  }), { status: 200 });

  try {
    const hit = await createSourceAdapter("copy-manga").getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "copy-manga-one-piece"
    });

    assert.equal(hit?.meta.sourceFavorite.favorited, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Copy Manga preview marks source favorite when account favorite list contains the item", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    if (String(url).includes("/api/v3/comic2/one-piece")) {
      return new Response(JSON.stringify({
        results: {
          comic: {
            path_word: "one-piece",
            name: "One Piece",
            uuid: "uuid-one-piece"
          },
          groups: {}
        }
      }), { status: 200 });
    }
    if (String(url).includes("/api/v3/member/collect/comics")) {
      return new Response(JSON.stringify({
        results: {
          list: [
            {
              comic: {
                path_word: "one-piece",
                name: "One Piece"
              }
            }
          ]
        }
      }), { status: 200 });
    }
    return new Response(JSON.stringify({ results: { list: [] } }), { status: 200 });
  };

  try {
    const hit = await createSourceAdapter("copy-manga", { token: "token-a" }).getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "copy-manga-one-piece"
    });

    assert.equal(hit?.meta.sourceFavorite.favorited, true);
    assert.ok(urls.some((url) => url.includes("/api/v3/member/collect/comics")));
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

test("E-Hentai chapter sync exposes a single gallery reader entry", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = null;
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response(`
      <html>
        <p class="gpc">Showing 1 - 40 of 88 images</p>
        <div id="gdt">
          <a href="https://e-hentai.org/s/hash-a/123-1"><img src="thumb-a.jpg" /></a>
        </div>
      </html>
    `, { status: 200 });
  };

  try {
    const chapters = await createSourceAdapter("ehentai", { cookie: "ipb_member_id=1; ipb_pass_hash=hash" }).listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "ehentai-https%3A%2F%2Fe-hentai.org%2Fg%2F123%2Fabc%2F"
    });

    assert.equal(requestedUrl, "https://e-hentai.org/g/123/abc/");
    assert.deepEqual(chapters, [{
      id: "gallery",
      sort: 1,
      title: "全本 88 页",
      number: "1",
      group: null,
      externalUrl: "https://e-hentai.org/g/123/abc/"
    }]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("E-Hentai favorite folders parse logged-in remote folders", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(`
    <html>
      <div class="fp"><a href="/favorites.php?favcat=0">Reading (2)</a></div>
      <div class="fp"><a href="/favorites.php?favcat=1">Archive (5)</a></div>
    </html>
  `, { status: 200 });

  try {
    const result = await createSourceAdapter("ehentai", { cookie: "ipb_member_id=1; ipb_pass_hash=hash" }).listFavoriteFolders({
      ownerUserId: "user-1",
      module: "comic"
    });

    assert.equal(result.healthy, true);
    assert.deepEqual(result.folders, [
      { id: "-1", name: "全部收藏 (7)", itemCount: 7 },
      { id: "0", name: "Reading", itemCount: 2 },
      { id: "1", name: "Archive", itemCount: 5 }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("E-Hentai favorites read selected remote folder", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(`
      <html>
        <table>
          <tr class="gtr">
            <td>
              <a href="https://e-hentai.org/g/123/abc/">
                <div class="glink">Folder Gallery</div>
                <img src="https://example.test/eh-cover.jpg" />
              </a>
            </td>
          </tr>
        </table>
      </html>
    `, { status: 200 });
  };

  try {
    const result = await createSourceAdapter("ehentai", { cookie: "ipb_member_id=1; ipb_pass_hash=hash" }).listFavorites({
      ownerUserId: "user-1",
      module: "comic",
      folderId: "0",
      page: 2,
      pageSize: 10
    });

    assert.equal(result.healthy, true);
    assert.equal(result.hits.length, 1);
    assert.equal(result.hits[0].sourceItemId, "ehentai-https://e-hentai.org/g/123/abc/");
    assert.equal(result.hits[0].title, "Folder Gallery");
    assert.equal(result.hits[0].coverUrl, "https://example.test/eh-cover.jpg");
    assert.ok(urls[0].includes("/favorites.php?favcat=0&page=1"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("E-Hentai source favorite removal posts favorite deletion", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push({
      url: String(url),
      method: init?.method,
      headers: Object.fromEntries(new Headers(init?.headers).entries()),
      body: init?.body
    });
    return new Response("<html>removed</html>", { status: 200 });
  };

  try {
    const result = await createSourceAdapter("ehentai", { cookie: "ipb_member_id=1; ipb_pass_hash=hash" }).mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "ehentai-https%3A%2F%2Fe-hentai.org%2Fg%2F123%2Fabc%2F",
      action: "remove"
    });

    assert.equal(result.healthy, true);
    assert.equal(result.favorited, false);
    assert.equal(requests[0].url, "https://e-hentai.org/gallerypopups.php?gid=123&t=abc&act=addfav");
    assert.equal(requests[0].method, "POST");
    assert.equal(requests[0].headers.cookie, "ipb_member_id=1; ipb_pass_hash=hash");
    assert.equal(requests[0].headers["content-type"], "application/x-www-form-urlencoded");
    assert.equal(requests[0].body, "favcat=favdel&favnote=&apply=Apply+Changes&update=1");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("E-Hentai source favorite add posts favorite folder update", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push({
      url: String(url),
      method: init?.method,
      headers: Object.fromEntries(new Headers(init?.headers).entries()),
      body: init?.body
    });
    return new Response("<html>added</html>", { status: 200 });
  };

  try {
    const result = await createSourceAdapter("ehentai", { cookie: "ipb_member_id=1; ipb_pass_hash=hash" }).mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "ehentai-https%3A%2F%2Fe-hentai.org%2Fg%2F123%2Fabc%2F",
      action: "add"
    });

    assert.equal(result.healthy, true);
    assert.equal(result.favorited, true);
    assert.equal(requests[0].url, "https://e-hentai.org/gallerypopups.php?gid=123&t=abc&act=addfav");
    assert.equal(requests[0].method, "POST");
    assert.equal(requests[0].headers.cookie, "ipb_member_id=1; ipb_pass_hash=hash");
    assert.equal(requests[0].headers["content-type"], "application/x-www-form-urlencoded");
    assert.equal(requests[0].body, "favcat=0&favnote=&apply=Add+to+Favorites&update=1");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("E-Hentai source favorite add posts selected favorite folder update", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push({
      url: String(url),
      method: init?.method,
      headers: Object.fromEntries(new Headers(init?.headers).entries()),
      body: init?.body
    });
    return new Response("<html>moved</html>", { status: 200 });
  };

  try {
    const result = await createSourceAdapter("ehentai", { cookie: "ipb_member_id=1; ipb_pass_hash=hash" }).mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "ehentai-https%3A%2F%2Fe-hentai.org%2Fg%2F123%2Fabc%2F",
      folderId: "3",
      action: "add"
    });

    assert.equal(result.healthy, true);
    assert.equal(result.favorited, true);
    assert.equal(requests[0].url, "https://e-hentai.org/gallerypopups.php?gid=123&t=abc&act=addfav");
    assert.equal(requests[0].method, "POST");
    assert.equal(requests[0].headers.cookie, "ipb_member_id=1; ipb_pass_hash=hash");
    assert.equal(requests[0].headers["content-type"], "application/x-www-form-urlencoded");
    assert.equal(requests[0].body, "favcat=3&favnote=&apply=Add+to+Favorites&update=1");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("JM favorite folders parse logged-in remote folders", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, init) => jmResponse({
    total: 12,
    folder_list: [
      { FID: 7, name: "Reading" },
      { FID: 9, name: "Archive" }
    ]
  }, init);

  try {
    const result = await createSourceAdapter("jm", { cookie: "AVS=abc" }).listFavoriteFolders({
      ownerUserId: "user-1",
      module: "comic"
    });

    assert.equal(result.healthy, true);
    assert.deepEqual(result.folders, [
      { id: "0", name: "全部收藏", itemCount: 12 },
      { id: "7", name: "Reading", itemCount: null },
      { id: "9", name: "Archive", itemCount: null }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("JM favorites read selected remote folder", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url, init) => {
    urls.push(String(url));
    return jmResponse({
      total: 1,
      list: [
        {
          id: 12345,
          name: "JM Favorite",
          author: "Author A",
          description: "Folder item",
          category: { title: "Manga" },
          category_sub: { title: "Chinese" }
        }
      ]
    }, init);
  };

  try {
    const result = await createSourceAdapter("jm", {
      cookie: "AVS=abc",
      apiDomain: "https://jm.example.test",
      imageBaseUrl: "https://img.example.test",
      favoriteOrder: "mr"
    }).listFavorites({
      ownerUserId: "user-1",
      module: "comic",
      folderId: "7",
      page: 2,
      pageSize: 10
    });

    assert.equal(result.healthy, true);
    assert.equal(result.hits.length, 1);
    assert.equal(result.hits[0].sourceItemId, "jm-12345");
    assert.equal(result.hits[0].title, "JM Favorite");
    assert.equal(result.hits[0].coverUrl, "https://img.example.test/media/albums/12345_3x4.jpg");
    assert.deepEqual(result.hits[0].tags, ["Manga", "Chinese"]);
    assert.equal(urls[0], "https://jm.example.test/favorite?folder_id=7&page=2&o=mr");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("JM preview detail maps album metadata", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url, init) => {
    urls.push(String(url));
    return jmResponse({
      id: 12345,
      name: "JM Detail",
      author: "Author A",
      description: "Detail summary",
      category: { title: "Manga" },
      category_sub: { title: "Chinese" },
      tags: [{ name: "tag-a" }, "tag-b"]
    }, init);
  };

  try {
    const hit = await createSourceAdapter("jm", {
      cookie: "AVS=abc",
      apiDomain: "https://jm.example.test",
      imageBaseUrl: "https://img.example.test"
    }).getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "jm-12345"
    });

    assert.equal(hit.sourceItemId, "jm-12345");
    assert.equal(hit.title, "JM Detail");
    assert.equal(hit.subtitle, "Author A");
    assert.equal(hit.coverUrl, "https://img.example.test/media/albums/12345_3x4.jpg");
    assert.equal(hit.summary, "Detail summary");
    assert.deepEqual(hit.tags, ["Manga", "Chinese", "tag-a", "tag-b"]);
    assert.equal(hit.meta.sourceUrl, "https://jm.example.test/album/12345");
    assert.equal(urls[0], "https://jm.example.test/album?id=12345");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("JM chapter sync reads album series and single-album fallback", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url, init) => {
    urls.push(String(url));
    if (String(url).includes("id=12345")) {
      return jmResponse({
        id: 12345,
        name: "JM Detail",
        series: [
          { id: 23456, name: "Episode 2", sort: 2 },
          { id: 12345, name: "Episode 1", sort: 1 }
        ]
      }, init);
    }
    return jmResponse({
      id: 99999,
      name: "Single Album"
    }, init);
  };

  try {
    const adapter = createSourceAdapter("jm", {
      cookie: "AVS=abc",
      apiDomain: "https://jm.example.test"
    });
    const chapters = await adapter.listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "jm-12345",
      page: 1,
      pageSize: 10
    });
    const fallback = await adapter.listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "jm-99999",
      page: 1,
      pageSize: 10
    });

    assert.deepEqual(chapters, [
      {
        id: "12345",
        sort: 1,
        title: "Episode 1",
        number: "1",
        externalUrl: "https://jm.example.test/album/12345"
      },
      {
        id: "23456",
        sort: 2,
        title: "Episode 2",
        number: "2",
        externalUrl: "https://jm.example.test/album/23456"
      }
    ]);
    assert.deepEqual(fallback, [
      {
        id: "99999",
        sort: 1,
        title: "Single Album",
        number: "1",
        externalUrl: "https://jm.example.test/album/99999"
      }
    ]);
    assert.deepEqual(urls, [
      "https://jm.example.test/album?id=12345",
      "https://jm.example.test/album?id=99999"
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("JM source favorite removal posts favorite toggle", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push({
      url: String(url),
      method: init?.method,
      headers: Object.fromEntries(new Headers(init?.headers).entries()),
      body: init?.body
    });
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  try {
    const result = await createSourceAdapter("jm", {
      cookie: "AVS=abc",
      apiDomain: "https://jm.example.test"
    }).mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "jm-12345",
      action: "remove"
    });

    assert.equal(result.healthy, true);
    assert.equal(result.favorited, false);
    assert.equal(requests[0].url, "https://jm.example.test/favorite");
    assert.equal(requests[0].method, "POST");
    assert.equal(requests[0].headers.cookie, "AVS=abc");
    assert.equal(requests[0].headers["content-type"], "application/x-www-form-urlencoded");
    assert.equal(requests[0].body, "aid=12345");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("JM source favorite add toggles favorite then moves to default folder", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push({
      url: String(url),
      method: init?.method,
      headers: Object.fromEntries(new Headers(init?.headers).entries()),
      body: init?.body
    });
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  try {
    const result = await createSourceAdapter("jm", {
      cookie: "AVS=abc",
      apiDomain: "https://jm.example.test"
    }).mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "jm-12345",
      action: "add"
    });

    assert.equal(result.healthy, true);
    assert.equal(result.favorited, true);
    assert.equal(requests.length, 2);
    assert.equal(requests[0].url, "https://jm.example.test/favorite");
    assert.equal(requests[0].method, "POST");
    assert.equal(requests[0].headers.cookie, "AVS=abc");
    assert.equal(requests[0].headers["content-type"], "application/x-www-form-urlencoded");
    assert.equal(requests[0].body, "aid=12345");
    assert.equal(requests[1].url, "https://jm.example.test/favorite_folder");
    assert.equal(requests[1].method, "POST");
    assert.equal(requests[1].headers.cookie, "AVS=abc");
    assert.equal(requests[1].headers["content-type"], "application/x-www-form-urlencoded");
    assert.equal(requests[1].body, "type=move&folder_id=0&aid=12345");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("JM source favorite add moves an existing favorite without toggling it off", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, init) => {
    const request = {
      url: String(url),
      method: init?.method ?? "GET",
      headers: Object.fromEntries(new Headers(init?.headers).entries()),
      body: init?.body
    };
    requests.push(request);
    if (request.url === "https://jm.example.test/favorite") {
      return jmResponse({
        total: 1,
        folder_list: [{ FID: "7", name: "Reading", total: 1 }]
      }, init);
    }
    if (request.url.includes("folder_id=0") || request.url.includes("folder_id=7")) {
      return jmResponse({ list: [{ id: "12345", name: "Target Comic" }] }, init);
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  try {
    const result = await createSourceAdapter("jm", {
      cookie: "AVS=abc",
      apiDomain: "https://jm.example.test"
    }).mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "jm-12345",
      folderId: "8",
      action: "add"
    });

    assert.equal(result.healthy, true);
    assert.equal(result.favorited, true);
    assert.equal(requests.some((request) => request.url === "https://jm.example.test/favorite" && request.method === "POST"), false);
    const moveRequest = requests.find((request) => request.url === "https://jm.example.test/favorite_folder");
    assert.equal(moveRequest?.method, "POST");
    assert.equal(moveRequest?.body, "type=move&folder_id=8&aid=12345");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("JM source favorite folder creation posts add folder request", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push({
      url: String(url),
      method: init?.method,
      headers: Object.fromEntries(new Headers(init?.headers).entries()),
      body: init?.body
    });
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  try {
    const result = await createSourceAdapter("jm", {
      cookie: "AVS=abc",
      apiDomain: "https://jm.example.test"
    }).mutateSourceFavoriteFolder({
      ownerUserId: "user-1",
      module: "comic",
      name: "Reading",
      action: "create"
    });

    assert.equal(result.healthy, true);
    assert.equal(result.folderName, "Reading");
    assert.equal(requests[0].url, "https://jm.example.test/favorite_folder");
    assert.equal(requests[0].method, "POST");
    assert.equal(requests[0].headers.cookie, "AVS=abc");
    assert.equal(requests[0].headers["content-type"], "application/x-www-form-urlencoded");
    assert.equal(requests[0].body, "type=add&folder_name=Reading");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("JM source favorite folder deletion posts delete folder request", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push({
      url: String(url),
      method: init?.method,
      headers: Object.fromEntries(new Headers(init?.headers).entries()),
      body: init?.body
    });
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  try {
    const result = await createSourceAdapter("jm", {
      cookie: "AVS=abc",
      apiDomain: "https://jm.example.test"
    }).mutateSourceFavoriteFolder({
      ownerUserId: "user-1",
      module: "comic",
      folderId: "7",
      action: "delete"
    });

    assert.equal(result.healthy, true);
    assert.equal(result.folderId, "7");
    assert.equal(requests[0].url, "https://jm.example.test/favorite_folder");
    assert.equal(requests[0].method, "POST");
    assert.equal(requests[0].headers.cookie, "AVS=abc");
    assert.equal(requests[0].headers["content-type"], "application/x-www-form-urlencoded");
    assert.equal(requests[0].body, "type=del&folder_id=7");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("JM source favorite folder deletion rejects the all-favorites folder", async () => {
  const originalFetch = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => {
    called = true;
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  try {
    const result = await createSourceAdapter("jm", {
      cookie: "AVS=abc",
      apiDomain: "https://jm.example.test"
    }).mutateSourceFavoriteFolder({
      ownerUserId: "user-1",
      module: "comic",
      folderId: "0",
      action: "delete"
    });

    assert.equal(result.healthy, false);
    assert.equal(result.errorCode, "SOURCE_FAVORITE_FOLDER_REQUIRED");
    assert.equal(called, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("JM source favorite folders mark folders containing the current comic", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, init) => {
    const requestUrl = String(url);
    requests.push(requestUrl);
    if (requestUrl === "https://jm.example.test/favorite") {
      return jmResponse({
        total: 2,
        folder_list: [
          { FID: "7", name: "Reading", total: 1 },
          { FID: "8", name: "Later", total: 1 }
        ]
      }, init);
    }
    if (requestUrl.includes("folder_id=0")) {
      return jmResponse({ list: [{ id: "12345", name: "Target Comic" }] }, init);
    }
    if (requestUrl.includes("folder_id=7")) {
      return jmResponse({ list: [{ id: "12345", name: "Target Comic" }] }, init);
    }
    return jmResponse({ list: [{ id: "88888", name: "Other Comic" }] }, init);
  };

  try {
    const result = await createSourceAdapter("jm", {
      cookie: "AVS=abc",
      apiDomain: "https://jm.example.test"
    }).listFavoriteFolders({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "jm-12345"
    });

    assert.equal(result.healthy, true);
    assert.equal(result.folders.find((folder) => folder.id === "0")?.containsCurrent, true);
    assert.equal(result.folders.find((folder) => folder.id === "7")?.containsCurrent, true);
    assert.equal(result.folders.find((folder) => folder.id === "8")?.containsCurrent, undefined);
    assert.ok(requests.some((url) => url.includes("folder_id=7")));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("JM favorites report expired login as login required", async () => {
  const originalFetch = globalThis.fetch;
  const originalHttpProxy = process.env.HTTP_PROXY;
  const originalHttpsProxy = process.env.HTTPS_PROXY;
  delete process.env.HTTP_PROXY;
  delete process.env.HTTPS_PROXY;
  globalThis.fetch = async () => new Response("expired", { status: 401 });

  try {
    const result = await createSourceAdapter("jm", { cookie: "AVS=expired" }).listFavorites({
      ownerUserId: "user-1",
      module: "comic",
      folderId: "7",
      page: 1,
      pageSize: 10
    });

    assert.equal(result.healthy, false);
    assert.equal(result.errorCode, "LOGIN_REQUIRED");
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

test("Komiic preview detail maps comic metadata and chapter count", async () => {
  const originalFetch = globalThis.fetch;
  const operations = [];
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(init?.body);
    operations.push(body.operationName);
    if (body.operationName === "comicByIds") {
      return new Response(JSON.stringify({
        data: {
          comicByIds: [
            {
              id: "1234",
              title: "Komiic Detail",
              status: "ONGOING",
              year: 2024,
              imageUrl: "https://komiic.example/cover.jpg",
              dateUpdated: "2026-06-01",
              lastBookUpdate: "2026-05-30",
              lastChapterUpdate: "2026-06-01",
              views: 99,
              favoriteCount: 12,
              authors: [{ id: "a1", name: "Author K" }],
              categories: [{ id: "c1", name: "Adventure" }]
            }
          ]
        }
      }), { status: 200 });
    }
    return new Response(JSON.stringify({
      data: {
        chaptersByComicId: [
          { id: "book-1", serial: "1", type: "book", dateUpdated: "2026-05-30" },
          { id: "chapter-2", serial: "2", type: "chapter", dateUpdated: "2026-06-01" }
        ]
      }
    }), { status: 200 });
  };

  try {
    const hit = await createSourceAdapter("komiic").getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "komiic-1234"
    });

    assert.equal(hit.sourceItemId, "komiic-1234");
    assert.equal(hit.title, "Komiic Detail");
    assert.equal(hit.subtitle, "Author K");
    assert.equal(hit.coverUrl, "https://komiic.example/cover.jpg");
    assert.deepEqual(hit.tags, ["Adventure"]);
    assert.equal(hit.meta.sourceUrl, "https://komiic.com/comic/1234");
    assert.equal(hit.meta.chapterCount, 2);
    assert.deepEqual(operations, ["comicByIds", "chaptersByComicId"]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Komiic chapter sync maps books and chapters", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(init?.body);
    assert.equal(body.operationName, "chaptersByComicId");
    return new Response(JSON.stringify({
      data: {
        chaptersByComicId: [
          { id: "book-1", serial: "1", type: "book", dateUpdated: "2026-05-30" },
          { id: "chapter-2", serial: "2", type: "chapter", dateUpdated: "2026-06-01" }
        ]
      }
    }), { status: 200 });
  };

  try {
    const chapters = await createSourceAdapter("komiic").listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "komiic-1234",
      page: 1,
      pageSize: 10
    });

    assert.deepEqual(chapters, [
      {
        id: "book-1",
        sort: 1,
        title: "Book 1",
        number: "1",
        group: "book",
        updatedAt: "2026-05-30",
        externalUrl: "https://komiic.com/comic/1234/chapter/book-1/images/all"
      },
      {
        id: "chapter-2",
        sort: 2,
        title: "2",
        number: "2",
        group: "chapter",
        updatedAt: "2026-06-01",
        externalUrl: "https://komiic.com/comic/1234/chapter/chapter-2/images/all"
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Komiic favorite folders include current comic membership", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init?.body);
    calls.push({
      url: String(url),
      operationName: body.operationName,
      variables: body.variables,
      authorization: new Headers(init?.headers).get("authorization")
    });
    if (body.operationName === "myFolder") {
      return new Response(JSON.stringify({
        data: {
          folders: [
            { id: "folder-a", name: "Default", comicCount: 2 },
            { id: "folder-b", name: "Reading", comicCount: 1 }
          ]
        }
      }), { status: 200 });
    }
    return new Response(JSON.stringify({
      data: {
        comicInAccountFolders: ["folder-b"]
      }
    }), { status: 200 });
  };

  try {
    const result = await createSourceAdapter("komiic", { token: "token-k" }).listFavoriteFolders({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "komiic-1234"
    });

    assert.equal(result.healthy, true);
    assert.deepEqual(result.folders, [
      { id: "folder-a", name: "Default", itemCount: 2 },
      { id: "folder-b", name: "Reading", itemCount: 1, containsCurrent: true }
    ]);
    assert.deepEqual(calls.map((call) => call.operationName), ["myFolder", "comicInAccountFolders"]);
    assert.deepEqual(calls[1].variables, { comicId: "1234" });
    assert.ok(calls.every((call) => call.url === "https://komiic.com/api/query"));
    assert.ok(calls.every((call) => call.authorization === "Bearer token-k"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Komiic favorites read folder comic ids then comic metadata", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(init?.body);
    calls.push({
      operationName: body.operationName,
      variables: body.variables,
      authorization: new Headers(init?.headers).get("authorization")
    });
    if (body.operationName === "folderComicIds") {
      return new Response(JSON.stringify({
        data: {
          folderComicIds: {
            folderId: "folder-b",
            comicIds: ["1234", "5678"]
          }
        }
      }), { status: 200 });
    }
    return new Response(JSON.stringify({
      data: {
        comicByIds: [
          {
            id: "1234",
            title: "Komiic Favorite A",
            imageUrl: "https://komiic.example/a.jpg",
            authors: [{ name: "Author A" }],
            categories: [{ name: "Adventure" }],
            dateUpdated: "2026-06-01"
          },
          {
            id: "5678",
            title: "Komiic Favorite B",
            imageUrl: "https://komiic.example/b.jpg",
            authors: [{ name: "Author B" }],
            categories: [{ name: "Drama" }],
            dateUpdated: "2026-06-02"
          }
        ]
      }
    }), { status: 200 });
  };

  try {
    const result = await createSourceAdapter("komiic", { token: "token-k" }).listFavorites({
      ownerUserId: "user-1",
      module: "comic",
      folderId: "folder-b",
      page: 2,
      pageSize: 3
    });

    assert.equal(result.healthy, true);
    assert.deepEqual(calls.map((call) => call.operationName), ["folderComicIds", "comicByIds"]);
    assert.deepEqual(calls[0].variables, {
      folderId: "folder-b",
      pagination: { limit: 3, offset: 3, orderBy: "DATE_UPDATED", status: "", asc: true }
    });
    assert.deepEqual(calls[1].variables, { comicIds: ["1234", "5678"] });
    assert.ok(calls.every((call) => call.authorization === "Bearer token-k"));
    assert.equal(result.hits[0].sourceItemId, "komiic-1234");
    assert.equal(result.hits[0].title, "Komiic Favorite A");
    assert.equal(result.hits[1].sourceItemId, "komiic-5678");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Komiic source favorite add and remove call folder mutations", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(init?.body);
    calls.push({
      operationName: body.operationName,
      variables: body.variables,
      authorization: new Headers(init?.headers).get("authorization")
    });
    return new Response(JSON.stringify({ data: { [body.operationName]: true } }), { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("komiic", { token: "token-k" });
    const addResult = await adapter.mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "komiic-1234",
      folderId: "folder-b",
      action: "add"
    });
    const removeResult = await adapter.mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "komiic-1234",
      folderId: "folder-b",
      action: "remove"
    });

    assert.equal(addResult.healthy, true);
    assert.equal(addResult.favorited, true);
    assert.equal(removeResult.healthy, true);
    assert.equal(removeResult.favorited, false);
    assert.deepEqual(calls.map((call) => call.operationName), ["addComicToFolder", "removeComicToFolder"]);
    assert.deepEqual(calls.map((call) => call.variables), [
      { comicId: "1234", folderId: "folder-b" },
      { comicId: "1234", folderId: "folder-b" }
    ]);
    assert.ok(calls.every((call) => call.authorization === "Bearer token-k"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Komiic favorite folder create and delete call folder mutations", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(init?.body);
    calls.push({
      operationName: body.operationName,
      variables: body.variables,
      authorization: new Headers(init?.headers).get("authorization")
    });
    return new Response(JSON.stringify({ data: { [body.operationName]: true } }), { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("komiic", { token: "token-k" });
    const createResult = await adapter.mutateSourceFavoriteFolder({
      ownerUserId: "user-1",
      module: "comic",
      name: "Reading",
      action: "create"
    });
    const deleteResult = await adapter.mutateSourceFavoriteFolder({
      ownerUserId: "user-1",
      module: "comic",
      folderId: "folder-b",
      action: "delete"
    });

    assert.equal(createResult.healthy, true);
    assert.equal(createResult.folderName, "Reading");
    assert.equal(deleteResult.healthy, true);
    assert.equal(deleteResult.folderId, "folder-b");
    assert.deepEqual(calls.map((call) => call.operationName), ["createFolder", "removeFolder"]);
    assert.deepEqual(calls.map((call) => call.variables), [
      { name: "Reading" },
      { folderId: "folder-b" }
    ]);
    assert.ok(calls.every((call) => call.authorization === "Bearer token-k"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("ZaiManhua preview detail and chapter sync use app detail API", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(JSON.stringify({
      errno: 0,
      data: {
        data: {
          comic_id: 56793,
          title: "海贼王",
          cover: "https://images.zaimanhua.com/webpic/one-piece.jpg",
          description: "海上冒险故事。",
          authors: [{ tag_name: "尾田荣一郎" }],
          status: [{ tag_name: "连载中" }],
          types: [{ tag_name: "热血" }, { tag_name: "冒险" }],
          last_update_chapter_name: "第1182话",
          last_updatetime: 1780992000,
          chapters: [
            {
              title: "连载",
              data: [
                { chapter_id: 1001, chapter_title: "1话" },
                { chapter_id: 1182, chapter_title: "1182话" }
              ]
            }
          ]
        }
      }
    }), { status: 200, headers: { "content-type": "application/json" } });
  };

  try {
    const adapter = createSourceAdapter("zaimanhua");
    const hit = await adapter.getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "zaimanhua-56793"
    });
    const chapters = await adapter.listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "zaimanhua-56793",
      page: 1,
      pageSize: 20
    });

    assert.deepEqual(urls, [
      "https://v4api.zaimanhua.com/app/v1/comic/detail/56793?channel=android",
      "https://v4api.zaimanhua.com/app/v1/comic/detail/56793?channel=android"
    ]);
    assert.equal(hit?.title, "海贼王");
    assert.equal(hit?.subtitle, "尾田荣一郎");
    assert.equal(hit?.coverUrl, "https://images.zaimanhua.com/webpic/one-piece.jpg");
    assert.equal(hit?.summary, "海上冒险故事。");
    assert.deepEqual(hit?.tags, ["尾田荣一郎", "连载中", "热血", "冒险"]);
    assert.equal(hit?.releaseDate, "2026-06-09T08:00:00.000Z");
    assert.equal(hit?.meta.latestChapter, "第1182话");
    assert.equal(hit?.meta.chapterCount, 2);
    assert.deepEqual(chapters, [
      {
        id: "1182",
        sort: 1,
        title: "第1182话",
        number: "1182",
        group: "连载",
        externalUrl: "https://www.zaimanhua.com/comic/56793/1182"
      },
      {
        id: "1001",
        sort: 2,
        title: "第1话",
        number: "1",
        group: "连载",
        externalUrl: "https://www.zaimanhua.com/comic/56793/1001"
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("ZaiManhua favorites and source favorite mutations use subscription API", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({
      url: String(url),
      method: init?.method ?? "GET",
      authorization: new Headers(init?.headers).get("authorization")
    });
    if (String(url).includes("/comic/sub/list")) {
      return new Response(JSON.stringify({
        errno: 0,
        data: {
          total: 1,
          subList: [
            {
              comic_id: 56793,
              title: "Favorite Zai",
              cover: "https://images.zaimanhua.com/webpic/favorite.jpg",
              description: "Saved from ZaiManhua",
              authors: "Author A",
              types: "Action/Adventure",
              status: "Ongoing",
              last_update_chapter_name: "Chapter 12",
              last_updatetime: 1780992000,
              comic_py: "favorite-zai"
            }
          ]
        }
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
    return new Response(JSON.stringify({ errno: 0 }), { status: 200, headers: { "content-type": "application/json" } });
  };

  try {
    const adapter = createSourceAdapter("zaimanhua", { token: "token-z" });
    const favorites = await adapter.listFavorites({
      ownerUserId: "user-1",
      module: "comic",
      page: 2,
      pageSize: 20
    });
    const addResult = await adapter.mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "zaimanhua-56793",
      action: "add"
    });
    const removeResult = await adapter.mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "zaimanhua-56793",
      action: "remove"
    });

    assert.equal(favorites.healthy, true);
    assert.equal(favorites.hits[0].sourceItemId, "zaimanhua-56793");
    assert.equal(favorites.hits[0].title, "Favorite Zai");
    assert.equal(favorites.hits[0].subtitle, "Author A");
    assert.equal(favorites.hits[0].coverUrl, "https://images.zaimanhua.com/webpic/favorite.jpg");
    assert.equal(favorites.hits[0].meta.sourceFavorite.favorited, true);
    assert.equal(addResult.healthy, true);
    assert.equal(addResult.favorited, true);
    assert.equal(removeResult.healthy, true);
    assert.equal(removeResult.favorited, false);
    assert.deepEqual(calls.map((call) => call.url), [
      "https://v4api.zaimanhua.com/app/v1/comic/sub/list?status=0&page=2&size=20",
      "https://v4api.zaimanhua.com/app/v1/comic/sub/add?comic_id=56793",
      "https://v4api.zaimanhua.com/app/v1/comic/sub/del?comic_id=56793"
    ]);
    assert.ok(calls.every((call) => call.method === "GET"));
    assert.ok(calls.every((call) => call.authorization === "Bearer token-z"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("jcomic preview detail and chapter sync parse episode page", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(`
      <html>
        <div class="row col-md-6 col-xs-12">
          <p class="comic-title">ONE PIECE (2)</p>
          <img class="comic-thumb" src="https://jcomic.net/thumb.jpg" />
          <a href="/author/oda"><button>尾田荣一郎</button></a>
          <a href="/cat/冒險"><button>冒險</button></a>
          <a href="/cat/熱血"><button>熱血</button></a>
          <p class="comic-date">2026-06-09</p>
        </div>
        <a href="/page/one-piece/1"><button>第1話</button></a>
        <a href="/page/one-piece/2"><button>第2話</button></a>
        <a href="/page/other/1"><button>其它作品</button></a>
      </html>
    `, { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("jcomic");
    const hit = await adapter.getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "jcomic-one-piece"
    });
    const chapters = await adapter.listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "jcomic-one-piece",
      page: 1,
      pageSize: 20
    });

    assert.deepEqual(urls, [
      "https://jcomic.net/eps/one-piece",
      "https://jcomic.net/eps/one-piece"
    ]);
    assert.equal(hit?.title, "ONE PIECE");
    assert.equal(hit?.subtitle, "尾田荣一郎");
    assert.equal(hit?.coverUrl, "https://jcomic.net/thumb.jpg");
    assert.deepEqual(hit?.tags, ["尾田荣一郎", "冒險", "熱血"]);
    assert.equal(hit?.releaseDate, "2026-06-09");
    assert.equal(hit?.meta.pageCount, 2);
    assert.equal(hit?.meta.chapterCount, 2);
    assert.deepEqual(chapters, [
      {
        id: "1",
        sort: 1,
        title: "第1話",
        number: "1",
        group: null,
        externalUrl: "https://jcomic.net/page/one-piece/1"
      },
      {
        id: "2",
        sort: 2,
        title: "第2話",
        number: "2",
        group: null,
        externalUrl: "https://jcomic.net/page/one-piece/2"
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("MH1234 preview detail and chapter sync parse comic page", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(`
      <html>
        <div class="BarTit">海贼王</div>
        <div class="pic"><img src="https://www.mh1234.com/cover.jpg" /></div>
        <div id="full-des">海上冒险故事。</div>
        <p class="txtItme">尾田荣一郎</p>
        <p class="txtItme">状态</p>
        <p class="txtItme">分类</p>
        <p class="txtItme"><span class="date">2026-06-09</span></p>
        <div class="sub_r">
          <a>热血</a>
          <a>冒险</a>
          <a>最后一个不使用</a>
        </div>
        <div class="chapter-warp">
          <li><a href="/comic/1128/1.html"><span>第1话</span></a></li>
          <li><a href="/comic/1128/2.html"><span>第2话</span></a></li>
        </div>
      </html>
    `, { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("mh1234");
    const hit = await adapter.getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "mh1234-1128"
    });
    const chapters = await adapter.listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "mh1234-1128",
      page: 1,
      pageSize: 20
    });

    assert.deepEqual(urls, [
      "https://www.mh1234.com/comic/1128.html",
      "https://www.mh1234.com/comic/1128.html"
    ]);
    assert.equal(hit?.title, "海贼王");
    assert.equal(hit?.subtitle, "尾田荣一郎");
    assert.equal(hit?.coverUrl, "https://www.mh1234.com/cover.jpg");
    assert.equal(hit?.summary, "海上冒险故事。");
    assert.deepEqual(hit?.tags, ["尾田荣一郎", "热血", "冒险"]);
    assert.equal(hit?.releaseDate, "2026-06-09");
    assert.equal(hit?.meta.chapterCount, 2);
    assert.deepEqual(chapters, [
      {
        id: "1128_1",
        sort: 1,
        title: "第1话",
        number: "1",
        group: null,
        externalUrl: "https://www.mh1234.com/comic/1128/1.html"
      },
      {
        id: "1128_2",
        sort: 2,
        title: "第2话",
        number: "2",
        group: null,
        externalUrl: "https://www.mh1234.com/comic/1128/2.html"
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("H-Comic preview detail and chapter sync parse Svelte data", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(`
      <html>
        <script>
          data: [null, {
            data: {
              comic: {
                id: 777,
                title: {
                  display: "Blue Archive",
                  pretty: "Blue Archive Pretty",
                  english: "Blue Archive EN",
                  japanese: "Blue Archive JP"
                },
                thumbnail: "https://h-comic.com/thumb.jpg",
                comic_source: "hsource",
                media_id: "media-777",
                num_pages: 3,
                upload_date: 1717200000,
                tags: [{ name: "full color" }, { name_zh: "teacher" }]
              }
            }
          }], form: null
        </script>
      </html>
    `, { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("hcomic");
    const hit = await adapter.getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "hcomic-777|Blue Archive"
    });
    const chapters = await adapter.listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "hcomic-777|Blue Archive",
      page: 1,
      pageSize: 20
    });

    assert.deepEqual(urls, [
      "https://h-comic.com/comics/Blue%20Archive/1?id=777",
      "https://h-comic.com/comics/Blue%20Archive/1?id=777"
    ]);
    assert.equal(hit?.title, "Blue Archive");
    assert.equal(hit?.subtitle, "Blue Archive EN");
    assert.equal(hit?.coverUrl, "https://h-comic.com/thumb.jpg");
    assert.equal(hit?.summary, "Blue Archive JP");
    assert.deepEqual(hit?.tags, ["full color", "teacher", "2024-06-01"]);
    assert.equal(hit?.releaseDate, "2024-06-01");
    assert.equal(hit?.meta.pageCount, 3);
    assert.equal(hit?.meta.chapterCount, 1);
    assert.deepEqual(chapters, [
      {
        id: "hsource|media-777|3",
        sort: 1,
        title: "Full chapter",
        number: "1",
        group: null,
        externalUrl: "https://h-comic.com/comics/Blue%20Archive/1?id=777"
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Happy preview detail and chapter sync parse mobile detail page", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    const textUrl = String(url);
    if (textUrl.includes("/manga/op")) {
      return new Response(`
        <html>
          <h1 class="mg-title">One Piece</h1>
          <div class="mg-sub-title"><a>Oda Eiichiro</a><a>Jump</a></div>
          <mip-img src="https://m.happymh.com/cover.jpg"></mip-img>
          <div class="mg-cate"><a>Adventure</a><a>Hot</a></div>
          <mip-showmore>Grand line story.</mip-showmore>
          <div class="update-time"><span class="time">2026-06-09</span></div>
          <mip-data><script type="application/json">{"score":"9.2","serie_status":0}</script></mip-data>
        </html>
      `, { status: 200 });
    }
    const page = new URL(textUrl).searchParams.get("page");
    return new Response(JSON.stringify({
      data: page === "1"
        ? {
            total: 3,
            items: [
              { id: "c1", chapterName: "Chapter 1", create_time: "2026-06-01" },
              { id: "c2", chapterName: "Chapter 2", create_time: "2026-06-02" }
            ]
          }
        : {
            total: 3,
            items: [
              { id: "c3", chapterName: "Chapter 3", create_time: "2026-06-03" }
            ]
          }
    }), { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("happy");
    const hit = await adapter.getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "happy-op"
    });
    const chapters = await adapter.listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "happy-op",
      page: 1,
      pageSize: 20
    });

    assert.deepEqual(urls, [
      "https://m.happymh.com/manga/op",
      "https://m.happymh.com/v2.0/apis/manga/chapterByPage?code=op&page=1&lang=cn&order=asc",
      "https://m.happymh.com/v2.0/apis/manga/chapterByPage?code=op&page=2&lang=cn&order=asc",
      "https://m.happymh.com/v2.0/apis/manga/chapterByPage?code=op&page=1&lang=cn&order=asc",
      "https://m.happymh.com/v2.0/apis/manga/chapterByPage?code=op&page=2&lang=cn&order=asc"
    ]);
    assert.equal(hit?.title, "One Piece");
    assert.equal(hit?.subtitle, "Oda Eiichiro | Jump");
    assert.equal(hit?.coverUrl, "https://m.happymh.com/cover.jpg");
    assert.equal(hit?.summary, "Grand line story.");
    assert.deepEqual(hit?.tags, ["Oda Eiichiro", "Jump", "Adventure", "Hot", "连载中"]);
    assert.equal(hit?.releaseDate, "2026-06-09");
    assert.equal(hit?.score, 9.2);
    assert.equal(hit?.meta.chapterCount, 3);
    assert.deepEqual(chapters, [
      {
        id: "c1",
        sort: 1,
        title: "Chapter 1",
        number: "1",
        group: null,
        updatedAt: "2026-06-01",
        externalUrl: "https://m.happymh.com/manga/op/c1"
      },
      {
        id: "c2",
        sort: 2,
        title: "Chapter 2",
        number: "2",
        group: null,
        updatedAt: "2026-06-02",
        externalUrl: "https://m.happymh.com/manga/op/c2"
      },
      {
        id: "c3",
        sort: 3,
        title: "Chapter 3",
        number: "3",
        group: null,
        updatedAt: "2026-06-03",
        externalUrl: "https://m.happymh.com/manga/op/c3"
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("ManhuaRen preview detail and chapter sync parse detail page", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(`
      <html>
        <p class="detail-main-info-title">One Piece</p>
        <div class="detail-main-cover"><img src="/cover.jpg" /></div>
        <div class="detail-main-info-author"><a>Oda Eiichiro</a></div>
        <div class="detail-main-info-class"><a>Adventure</a><a>Hot</a></div>
        <div class="detail-list-title-1">连载中</div>
        <div class="detail-list-title-3">2026-06-09</div>
        <div class="detail-desc">Grand line story.</div>
        <a class="chapteritem" href="/manhua/onepiece/123.html" title="Chapter 1">Chapter 1</a>
        <a class="chapteritem" href="/manhua/onepiece/124.html" title="Chapter 2">Chapter 2</a>
      </html>
    `, { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("manhuaren");
    const hit = await adapter.getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "manhuaren-onepiece"
    });
    const chapters = await adapter.listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "manhuaren-onepiece",
      page: 1,
      pageSize: 20
    });

    assert.deepEqual(urls, [
      "https://www.manhuaren.com/manhua/onepiece/",
      "https://www.manhuaren.com/manhua/onepiece/"
    ]);
    assert.equal(hit?.title, "One Piece");
    assert.equal(hit?.subtitle, "Oda Eiichiro");
    assert.equal(hit?.coverUrl, "https://www.manhuaren.com/cover.jpg");
    assert.equal(hit?.summary, "Grand line story.");
    assert.deepEqual(hit?.tags, ["Oda Eiichiro", "连载中", "Adventure", "Hot"]);
    assert.equal(hit?.releaseDate, "2026-06-09");
    assert.equal(hit?.meta.chapterCount, 2);
    assert.deepEqual(chapters, [
      {
        id: "https://www.manhuaren.com/manhua/onepiece/123.html",
        sort: 1,
        title: "Chapter 1",
        number: "1",
        group: null,
        externalUrl: "https://www.manhuaren.com/manhua/onepiece/123.html"
      },
      {
        id: "https://www.manhuaren.com/manhua/onepiece/124.html",
        sort: 2,
        title: "Chapter 2",
        number: "2",
        group: null,
        externalUrl: "https://www.manhuaren.com/manhua/onepiece/124.html"
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("MXS preview detail and chapter sync parse book page", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(`
      <html>
        <div class="detail">
          <div class="cover"><img src="/cover.jpg" /></div>
          <div class="info">
            <h1>One Piece</h1>
            <div class="subtitle">Oda Eiichiro</div>
            <div class="tip">
              <span>Adventure</span>
              <span>Hot</span>
              <span>2026-06-09</span>
            </div>
            <div class="content">Grand line story.</div>
          </div>
        </div>
        <ul id="detail-list-select">
          <li><a href="/chapter/chapter-1">Chapter 1</a></li>
          <li><a href="/chapter/chapter-2">Chapter 2</a></li>
        </ul>
      </html>
    `, { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("mxs");
    const hit = await adapter.getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "mxs-one-piece"
    });
    const chapters = await adapter.listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "mxs-one-piece",
      page: 1,
      pageSize: 20
    });

    assert.deepEqual(urls, [
      "https://www.mxs.co/book/one-piece",
      "https://www.mxs.co/book/one-piece"
    ]);
    assert.equal(hit?.title, "One Piece");
    assert.equal(hit?.subtitle, "Oda Eiichiro");
    assert.equal(hit?.coverUrl, "https://www.mxs.co/cover.jpg");
    assert.equal(hit?.summary, "Grand line story.");
    assert.deepEqual(hit?.tags, ["Oda Eiichiro", "Adventure", "Hot"]);
    assert.equal(hit?.releaseDate, "2026-06-09");
    assert.equal(hit?.meta.chapterCount, 2);
    assert.deepEqual(chapters, [
      {
        id: "chapter-1",
        sort: 1,
        title: "Chapter 1",
        number: "1",
        group: null,
        externalUrl: "https://www.mxs.co/chapter/chapter-1"
      },
      {
        id: "chapter-2",
        sort: 2,
        title: "Chapter 2",
        number: "2",
        group: null,
        externalUrl: "https://www.mxs.co/chapter/chapter-2"
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("GoDa preview detail and chapter sync use manga id API", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    if (String(url).includes("/manga/get?")) {
      return new Response(JSON.stringify({
        data: {
          chapters: [
            { id: "c1", name: "Chapter 1", updated_at: "2026-06-01" },
            { id: "c2", title: "Chapter 2", updated_at: "2026-06-02" }
          ]
        }
      }), { status: 200 });
    }
    return new Response(`
      <html>
        <div class="post-title"><h1>One Piece</h1></div>
        <div class="summary_image"><img src="/cover.jpg" /></div>
        <div class="author-content"><a>Oda Eiichiro</a></div>
        <div class="genres-content"><a>Adventure</a><a>Hot</a></div>
        <div class="summary__content">Grand line story.</div>
        <div id="mangachapters" data-mid="mid-001"></div>
      </html>
    `, { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("goda");
    const hit = await adapter.getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "goda-one-piece"
    });
    const chapters = await adapter.listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "goda-one-piece",
      page: 1,
      pageSize: 20
    });

    assert.equal(urls[0], "https://godamanga.online/manga/one-piece");
    assert.ok(urls[1].startsWith("https://api-get-v3.mgsearcher.com/api/manga/get?mid=mid-001&mode=all&t="));
    assert.equal(urls[2], "https://godamanga.online/manga/one-piece");
    assert.ok(urls[3].startsWith("https://api-get-v3.mgsearcher.com/api/manga/get?mid=mid-001&mode=all&t="));
    assert.equal(hit?.title, "One Piece");
    assert.equal(hit?.subtitle, "Oda Eiichiro");
    assert.equal(hit?.coverUrl, "https://godamanga.online/cover.jpg");
    assert.equal(hit?.summary, "Grand line story.");
    assert.deepEqual(hit?.tags, ["Oda Eiichiro", "Adventure", "Hot"]);
    assert.equal(hit?.meta.mangaId, "mid-001");
    assert.equal(hit?.meta.chapterCount, 2);
    assert.deepEqual(chapters, [
      {
        id: "mid-001@c1",
        sort: 1,
        title: "Chapter 1",
        number: "1",
        group: null,
        updatedAt: "2026-06-01",
        externalUrl: "https://godamanga.online/manga/one-piece/c1"
      },
      {
        id: "mid-001@c2",
        sort: 2,
        title: "Chapter 2",
        number: "2",
        group: null,
        updatedAt: "2026-06-02",
        externalUrl: "https://godamanga.online/manga/one-piece/c2"
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("MH18 preview detail and chapter sync parse html chapter API", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    if (String(url).includes("/manga/get?")) {
      return new Response(`
        <div class="chapteritem">
          <a data-ms="mid-18" data-cs="c1" href="/chapter/c1">Chapter 1</a>
        </div>
        <div class="chapteritem">
          <a data-ms="mid-18" data-cs="c2" href="/chapter/c2">Chapter 2</a>
        </div>
      `, { status: 200 });
    }
    return new Response(`
      <html>
        <div class="post-title"><h1>One Piece</h1></div>
        <div class="summary_image"><img src="/cover.jpg" /></div>
        <div class="author-content"><a>Oda Eiichiro</a></div>
        <div class="genres-content"><a>Adventure</a><a>Hot</a></div>
        <div class="summary__content">Grand line story.</div>
        <div id="mangachapters" data-mid="mid-18"></div>
      </html>
    `, { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("mh18");
    const hit = await adapter.getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "mh18-one-piece"
    });
    const chapters = await adapter.listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "mh18-one-piece",
      page: 1,
      pageSize: 20
    });

    assert.equal(urls[0], "https://18comic.vip/manga/one-piece");
    assert.ok(urls[1].startsWith("https://18comic.vip/manga/get?mid=mid-18&mode=all&t="));
    assert.equal(urls[2], "https://18comic.vip/manga/one-piece");
    assert.ok(urls[3].startsWith("https://18comic.vip/manga/get?mid=mid-18&mode=all&t="));
    assert.equal(hit?.title, "One Piece");
    assert.equal(hit?.subtitle, "Oda Eiichiro");
    assert.equal(hit?.coverUrl, "https://18comic.vip/cover.jpg");
    assert.equal(hit?.summary, "Grand line story.");
    assert.deepEqual(hit?.tags, ["Oda Eiichiro", "Adventure", "Hot"]);
    assert.equal(hit?.meta.mangaId, "mid-18");
    assert.equal(hit?.meta.chapterCount, 2);
    assert.deepEqual(chapters, [
      {
        id: "mid-18@c1",
        sort: 1,
        title: "Chapter 1",
        number: "1",
        group: null,
        externalUrl: "https://18comic.vip/chapter/c1"
      },
      {
        id: "mid-18@c2",
        sort: 2,
        title: "Chapter 2",
        number: "2",
        group: null,
        externalUrl: "https://18comic.vip/chapter/c2"
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("CCC preview detail and chapter sync use Venera API contracts", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    if (String(url).endsWith("/book/100/info")) {
      return new Response(JSON.stringify({
        data: {
          id: 100,
          name: "CCC Story",
          brief: "Taiwan comic",
          description: "CCC detail summary.",
          image1: "https://img.ccc.test/cover.jpg",
          author: [{ name: "Author A" }],
          type: { name: "Adventure" },
          tags: [{ name: "Drama" }],
          updated_at: "2026-06-01",
          is_collected: 1,
          like_count_only_uuid: 12
        }
      }), { status: 200 });
    }
    return new Response(JSON.stringify({
      data: {
        chapters: [
          { id: 701, vol_name: "Vol 1", name: "Chapter 1", updated_at: "2026-06-02", is_free: true },
          { id: 702, vol_name: "Vol 1", name: "Chapter 2", updated_at: "2026-06-03", is_free: false, sales_plan: 1, is_coin_buy: true, is_buy: false, is_coin_rent: true, is_rent: false }
        ]
      }
    }), { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("ccc");
    const hit = await adapter.getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "ccc-100"
    });
    const chapters = await adapter.listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "ccc-100",
      page: 1,
      pageSize: 20
    });

    assert.deepEqual(urls, [
      "https://api.creative-comic.tw/book/100/info",
      "https://api.creative-comic.tw/book/100/chapter",
      "https://api.creative-comic.tw/book/100/chapter"
    ]);
    assert.equal(hit?.sourceItemId, "ccc-100");
    assert.equal(hit?.title, "CCC Story");
    assert.equal(hit?.subtitle, "Taiwan comic");
    assert.equal(hit?.summary, "CCC detail summary.");
    assert.equal(hit?.coverUrl, "https://img.ccc.test/cover.jpg");
    assert.deepEqual(hit?.tags, ["Author A", "Adventure", "Drama"]);
    assert.equal(hit?.releaseDate, "2026-06-01");
    assert.equal(hit?.meta.chapterCount, 2);
    assert.equal(hit?.meta.sourceFavorite.favorited, true);
    assert.deepEqual(chapters, [
      {
        id: "701",
        sort: 1,
        title: "Vol 1-Chapter 1",
        number: "1",
        group: "Vol 1",
        updatedAt: "2026-06-02",
        externalUrl: "https://www.creative-comic.tw/zh/book/100/content"
      },
      {
        id: "702",
        sort: 2,
        title: "[Paid] Vol 1-Chapter 2",
        number: "2",
        group: "Vol 1",
        updatedAt: "2026-06-03",
        externalUrl: "https://www.creative-comic.tw/zh/book/100/content"
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("CCC favorites read logged-in collection list", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({
      url: String(url),
      authorization: new Headers(init?.headers).get("authorization")
    });
    return new Response(JSON.stringify({
      data: {
        data: [
          {
            book_id: 100,
            name: "CCC Favorite",
            brief: "Favorite subtitle",
            description: "Favorite summary",
            image1: "https://img.ccc.test/fav.jpg",
            author: [{ name: "Author A" }],
            type: { name: "Adventure" }
          }
        ],
        total: 1
      }
    }), { status: 200 });
  };

  try {
    const result = await createSourceAdapter("ccc", { token: "token-ccc" }).listFavorites({
      ownerUserId: "user-1",
      module: "comic",
      page: 2,
      pageSize: 10
    });

    assert.equal(result.healthy, true);
    assert.equal(result.hits.length, 1);
    assert.equal(result.hits[0].sourceItemId, "ccc-100");
    assert.equal(result.hits[0].title, "CCC Favorite");
    assert.equal(calls[0].url, "https://api.creative-comic.tw/bookcase/collections?page=2&rows_per_page=10&sort_by=updated_at&class=2");
    assert.equal(calls[0].authorization, "Bearer token-ccc");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("CCC source favorite add and remove use collect toggle endpoint", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({
      url: String(url),
      method: init?.method,
      authorization: new Headers(init?.headers).get("authorization"),
      body: init?.body
    });
    return new Response(JSON.stringify({ message: "ok" }), { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("ccc", { token: "token-ccc" });
    const addResult = await adapter.mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "ccc-100",
      action: "add"
    });
    const removeResult = await adapter.mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "ccc-100",
      action: "remove"
    });

    assert.equal(addResult.healthy, true);
    assert.equal(addResult.favorited, true);
    assert.equal(removeResult.healthy, true);
    assert.equal(removeResult.favorited, false);
    assert.deepEqual(calls, [
      {
        url: "https://api.creative-comic.tw/book/100/collect",
        method: "PUT",
        authorization: "Bearer token-ccc",
        body: JSON.stringify({ is_collected: true })
      },
      {
        url: "https://api.creative-comic.tw/book/100/collect",
        method: "PUT",
        authorization: "Bearer token-ccc",
        body: JSON.stringify({ is_collected: false })
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("IKMMH preview detail and chapter sync use Venera HTML and chapter API", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    if (String(url).includes("/api/comic/zyz/chapterlink")) {
      return new Response(JSON.stringify({
        data: [
          {
            list: [
              { name: "Chapter 1", url: "/chapter/12345/1.html" },
              { name: "Chapter 2", url: "/chapter/12345/2.html" }
            ]
          }
        ]
      }), { status: 200 });
    }
    return new Response(`
      <html>
        <meta property="og:title" content="IKMMH Story" />
        <div class="book-hero__detail">
          <div class="title">IKMMH Story~Alt</div>
          <div class="tags"><a>Action</a><a>Drama</a></div>
        </div>
        <div class="coverimg" style="background-image: url('/cover.jpg')"></div>
        <div class="book-container__author">Author: Author A</div>
        <div class="update"><a><em>2026-06-01</em></a></div>
        <article class="book-container__detail">IKMMH detail summary.</article>
      </html>
    `, { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("ikmmh");
    const hit = await adapter.getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "ikmmh-12345"
    });
    const chapters = await adapter.listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "ikmmh-12345",
      page: 1,
      pageSize: 20
    });

    assert.deepEqual(urls, [
      "https://www.ikmmh.com/book/12345/",
      "https://www.ikmmh.com/api/comic/zyz/chapterlink?id=12345",
      "https://www.ikmmh.com/api/comic/zyz/chapterlink?id=12345"
    ]);
    assert.equal(hit?.sourceItemId, "ikmmh-12345");
    assert.equal(hit?.title, "IKMMH Story");
    assert.equal(hit?.subtitle, "Author A");
    assert.equal(hit?.coverUrl, "https://www.ikmmh.com/cover.jpg");
    assert.equal(hit?.summary, "IKMMH detail summary.");
    assert.deepEqual(hit?.tags, ["Author A", "2026-06-01", "Action", "Drama"]);
    assert.equal(hit?.releaseDate, "2026-06-01");
    assert.equal(hit?.meta.chapterCount, 2);
    assert.deepEqual(chapters, [
      {
        id: "https://www.ikmmh.com/chapter/12345/1.html",
        sort: 1,
        title: "Chapter 1",
        number: "1",
        group: null,
        externalUrl: "https://www.ikmmh.com/chapter/12345/1.html"
      },
      {
        id: "https://www.ikmmh.com/chapter/12345/2.html",
        sort: 2,
        title: "Chapter 2",
        number: "2",
        group: null,
        externalUrl: "https://www.ikmmh.com/chapter/12345/2.html"
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("IKMMH favorites and source favorite mutations use bookcase contracts", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({
      url: String(url),
      method: init?.method ?? "GET",
      cookie: new Headers(init?.headers).get("cookie"),
      body: init?.body
    });
    if (String(url).endsWith("/user/bookcase")) {
      return new Response(`
        <html>
          <div class="bookrack-item" data-id="12345">
            <img src="/favorite.jpg" />
            <h3>Favorite Story~Alt</h3>
            <p class="desc">Favorite subtitle</p>
          </div>
        </html>
      `, { status: 200 });
    }
    if (String(url).endsWith("/book/12345/")) {
      return new Response(`<html><meta property="og:title" content="Favorite Story" /></html>`, { status: 200 });
    }
    return new Response(JSON.stringify({ code: "0" }), { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("ikmmh", { cookie: "session=abc" });
    const favorites = await adapter.listFavorites({
      ownerUserId: "user-1",
      module: "comic",
      page: 1,
      pageSize: 10
    });
    const addResult = await adapter.mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "ikmmh-12345",
      action: "add"
    });
    const removeResult = await adapter.mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "ikmmh-12345",
      action: "remove"
    });

    assert.equal(favorites.healthy, true);
    assert.equal(favorites.hits[0].sourceItemId, "ikmmh-12345");
    assert.equal(favorites.hits[0].title, "Favorite Story");
    assert.equal(favorites.hits[0].subtitle, "Favorite subtitle");
    assert.equal(favorites.hits[0].coverUrl, "https://www.ikmmh.com/favorite.jpg");
    assert.equal(addResult.healthy, true);
    assert.equal(addResult.favorited, true);
    assert.equal(removeResult.healthy, true);
    assert.equal(removeResult.favorited, false);
    assert.deepEqual(calls.map((call) => call.url), [
      "https://www.ikmmh.com/user/bookcase",
      "https://www.ikmmh.com/book/12345/",
      "https://www.ikmmh.com/api/user/bookcase/add",
      "https://www.ikmmh.com/api/user/bookcase/del"
    ]);
    assert.equal(calls[0].cookie, "session=abc");
    assert.equal(calls[2].body, "articleid=12345&articlename=Favorite+Story");
    assert.equal(calls[3].body, "articleid=12345");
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

    assert.equal(result.hits[0].sourceItemId, "ykmh-haizeiwang");
    assert.equal(result.hits[0].title, "海贼王");
    assert.equal(result.hits[0].subtitle, "尾田荣一郎");
    assert.equal(result.hits[0].summary, "第1182话");
    assert.equal(result.hits[0].coverUrl, "https://js.haotuyk.top/images/cover/one-piece.jpg");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("YKMH preview detail and chapter sync parse mobile detail page", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(`
      <html>
        <div class="BarTit" id="comicName">海贼王</div>
        <div class="pic" id="Cover"><mip-img src="https://img.ykmh.test/one-piece.jpg"></mip-img></div>
        <p class="txtItme"><span class="icon icon01"></span><a href="/author/oda/">尾田荣一郎</a></p>
        <p class="txtItme">
          <span class="icon icon02"></span>
          <a href="/list/rexue/">热血</a>
          <a href="/list/lianzai/">连载中</a>
        </p>
        <mip-showmore id="showmore-des">介绍: 海上冒险故事。</mip-showmore>
        <div class="comic-chapters">
          <span class="Title">连载列表</span>
          <ul id="chapter-list-1">
            <li><a href="/manhua/haizeiwang/1182.html"><span>第1182话</span></a></li>
            <li><a href="/manhua/haizeiwang/1181.html"><span>第1181话</span></a></li>
          </ul>
        </div>
      </html>
    `, { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("ykmh");
    const hit = await adapter.getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "ykmh-haizeiwang"
    });
    const chapters = await adapter.listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "ykmh-haizeiwang",
      page: 1,
      pageSize: 20
    });

    assert.deepEqual(urls, [
      "https://m.ykmh.net/manhua/haizeiwang/",
      "https://m.ykmh.net/manhua/haizeiwang/"
    ]);
    assert.equal(hit?.title, "海贼王");
    assert.equal(hit?.subtitle, "尾田荣一郎");
    assert.equal(hit?.coverUrl, "https://img.ykmh.test/one-piece.jpg");
    assert.equal(hit?.summary, "海上冒险故事。");
    assert.deepEqual(hit?.tags, ["尾田荣一郎", "连载中", "热血"]);
    assert.equal(hit?.meta.latestChapter, "第1182话");
    assert.equal(hit?.meta.chapterCount, 2);
    assert.deepEqual(chapters, [
      {
        id: "manhua/haizeiwang/1182.html",
        sort: 1,
        title: "第1182话",
        number: "1182",
        group: null,
        externalUrl: "https://m.ykmh.net/manhua/haizeiwang/1182.html"
      },
      {
        id: "manhua/haizeiwang/1181.html",
        sort: 2,
        title: "第1181话",
        number: "1181",
        group: null,
        externalUrl: "https://m.ykmh.net/manhua/haizeiwang/1181.html"
      }
    ]);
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

test("ManhuaGui chapter sync maps detail page chapter links", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.equal(String(url), "https://www.manhuagui.com/comic/1128/");
    return new Response(`
      <html>
        <a href="/comic/1128/1.html" title="第 1 话">第 1 话</a>
        <a href="/comic/1128/2.html" title="第 2 话">第 2 话</a>
        <a href="/comic/1128/2.html" title="第 2 话">重复链接</a>
      </html>
    `, { status: 200 });
  };

  try {
    const chapters = await createSourceAdapter("manhuagui").listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "manhuagui-1128",
      page: 1,
      pageSize: 20
    });

    assert.deepEqual(chapters, [
      {
        id: "1",
        sort: 1,
        title: "第 1 话",
        number: "1",
        externalUrl: "https://www.manhuagui.com/comic/1128/1.html"
      },
      {
        id: "2",
        sort: 2,
        title: "第 2 话",
        number: "2",
        externalUrl: "https://www.manhuagui.com/comic/1128/2.html"
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("WNACG preview detail and chapter sync use the single gallery model", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(`
      <html>
        <div class="userwrap">
          <h2>WNACG Gallery</h2>
          <div class="asTB">
            <div class="asTBcell uwthumb"><img src="//img.wnacg.test/cover.jpg" /></div>
            <div class="asTBcell uwconn">
              <label>Category: Doujin</label>
              <label>Pages: 2</label>
              <a class="tagshow">pirate</a>
              <p>Gallery description</p>
            </div>
            <div class="asTBcell uwuinfo"><a><p>Uploader A</p></a></div>
          </div>
        </div>
      </html>
    `, { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("wnacg");
    const hit = await adapter.getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "wnacg-photos-index-aid-123.html"
    });
    const chapters = await adapter.listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "wnacg-photos-index-aid-123.html",
      page: 1,
      pageSize: 20
    });

    assert.deepEqual(urls, [
      "https://www.wnacg.com/photos-index-page-1-aid-123.html",
      "https://www.wnacg.com/photos-index-page-1-aid-123.html"
    ]);
    assert.equal(hit?.title, "WNACG Gallery");
    assert.equal(hit?.subtitle, "Uploader A");
    assert.equal(hit?.coverUrl, "https://img.wnacg.test/cover.jpg");
    assert.equal(hit?.summary, "Gallery description");
    assert.deepEqual(hit?.tags, ["Doujin", "pirate"]);
    assert.equal(hit?.meta.pageCount, 2);
    assert.deepEqual(chapters, [
      {
        id: "gallery",
        sort: 1,
        title: "全本 2 页",
        number: "1",
        group: null,
        externalUrl: "https://www.wnacg.com/photos-gallery-aid-123.html"
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("WNACG favorite folders and favorites parse multi-folder pages", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({
      url: String(url),
      method: init?.method ?? "GET",
      cookie: new Headers(init?.headers).get("cookie")
    });
    if (String(url).includes("/users-addfav-id-210814.html")) {
      return new Response(`
        <select>
          <option value="7">Default Folder</option>
          <option value="8">Later Folder</option>
        </select>
      `, { status: 200 });
    }
    return new Response(`
      <html>
        <div class="asTB">
          <div class="asTBcell thumb"><div><img src="//img.wnacg.test/favorite.jpg" /></div></div>
          <div class="box_cel u_listcon">
            <p class="l_title"><a href="/photos-index-aid-123.html">Favorite Gallery</a></p>
            <p class="l_detla">Pages: 42</p>
          </div>
          <a onclick="return del-id-999;">delete</a>
        </div>
      </html>
    `, { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("wnacg", { cookie: "wn=abc" });
    const folders = await adapter.listFavoriteFolders({
      ownerUserId: "user-1",
      module: "comic"
    });
    const favorites = await adapter.listFavorites({
      ownerUserId: "user-1",
      module: "comic",
      folderId: "7",
      page: 2,
      pageSize: 10
    });

    assert.equal(folders.healthy, true);
    assert.deepEqual(folders.folders, [
      { id: "7", name: "Default Folder", itemCount: null },
      { id: "8", name: "Later Folder", itemCount: null }
    ]);
    assert.equal(favorites.healthy, true);
    assert.equal(favorites.hits[0].sourceItemId, "wnacg-123");
    assert.equal(favorites.hits[0].title, "Favorite Gallery");
    assert.equal(favorites.hits[0].coverUrl, "https://img.wnacg.test/favorite.jpg");
    assert.equal(favorites.hits[0].meta.favoriteId, "999");
    assert.equal(favorites.hits[0].meta.pageCount, 42);
    assert.equal(favorites.hits[0].meta.sourceFavorite.favorited, true);
    assert.deepEqual(calls, [
      {
        url: "https://www.wnacg.com/users-addfav-id-210814.html",
        method: "GET",
        cookie: "wn=abc"
      },
      {
        url: "https://www.wnacg.com/users-users_fav-page-2-c-7.html.html",
        method: "GET",
        cookie: "wn=abc"
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("WNACG favorite mutations use folder and favorite id contracts", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({
      url: String(url),
      method: init?.method ?? "GET",
      cookie: new Headers(init?.headers).get("cookie"),
      body: init?.body
    });
    if (String(url).includes("/users-addfav-id-210814.html")) {
      return new Response(`<option value="7">Default Folder</option>`, { status: 200 });
    }
    if (String(url).includes("/users-users_fav-page-1-c-7.html.html")) {
      return new Response(`
        <div class="asTB">
          <div class="asTBcell thumb"><img src="/favorite.jpg" /></div>
          <div class="box_cel u_listcon">
            <p class="l_title"><a href="/photos-index-aid-123.html">Favorite Gallery</a></p>
            <p class="l_detla">Pages: 42</p>
          </div>
          <a onclick="del-id-999"></a>
        </div>
      `, { status: 200 });
    }
    return new Response("ok", { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("wnacg", { cookie: "wn=abc" });
    const addResult = await adapter.mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "wnacg-photos-index-aid-123.html",
      action: "add"
    });
    const removeResult = await adapter.mutateSourceFavorite({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "wnacg-123",
      folderId: "7",
      action: "remove"
    });
    const createResult = await adapter.mutateSourceFavoriteFolder({
      ownerUserId: "user-1",
      module: "comic",
      action: "create",
      name: "Reading"
    });
    const deleteResult = await adapter.mutateSourceFavoriteFolder({
      ownerUserId: "user-1",
      module: "comic",
      action: "delete",
      folderId: "7"
    });

    assert.equal(addResult.healthy, true);
    assert.equal(addResult.favorited, true);
    assert.equal(removeResult.healthy, true);
    assert.equal(removeResult.favorited, false);
    assert.equal(createResult.healthy, true);
    assert.equal(deleteResult.healthy, true);
    assert.equal(calls[0].url, "https://www.wnacg.com/users-addfav-id-210814.html");
    assert.equal(calls[1].url, "https://www.wnacg.com/users-save_fav-id-123.html");
    assert.equal(calls[1].method, "POST");
    assert.equal(calls[1].body, "favc_id=7");
    assert.equal(calls[2].url, "https://www.wnacg.com/users-users_fav-page-1-c-7.html.html");
    assert.ok(calls[3].url.startsWith("https://www.wnacg.com/users-fav_del-id-999.html?ajax=true&_t="));
    assert.equal(calls[4].url, "https://www.wnacg.com/users-favc_save-id.html");
    assert.equal(calls[4].method, "POST");
    assert.equal(calls[4].body, "favc_name=Reading");
    assert.ok(calls[5].url.startsWith("https://www.wnacg.com/users-favclass_del-id-7.html?ajax=true&_t="));
    assert.equal(calls.every((call) => call.cookie === "wn=abc"), true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Hitomi preview detail and chapter sync use gallery detail script", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  const hash = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(`galleryinfo = ${JSON.stringify({
      id: 123,
      title: "Hitomi Gallery",
      galleryurl: "/manga/hitomi-gallery-123.html",
      type: "manga",
      language: "chinese",
      date: "2026-01-02 03:04:05-05",
      artists: [{ artist: "Artist A" }],
      groups: [{ group: "Group A" }],
      parodys: [{ parody: "Series A" }],
      tags: [{ tag: "pirate" }],
      files: [{ hash, name: "001.avif" }, { hash: `${hash.slice(0, -1)}0`, name: "002.avif" }]
    })};`, { status: 200 });
  };

  try {
    const adapter = createSourceAdapter("hitomi");
    const hit = await adapter.getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "hitomi-hitomi-gallery-123.html"
    });
    const chapters = await adapter.listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "hitomi-hitomi-gallery-123.html",
      page: 1,
      pageSize: 20
    });

    assert.deepEqual(urls, [
      "https://ltn.gold-usergeneratedcontent.net/galleries/123.js",
      "https://ltn.gold-usergeneratedcontent.net/galleries/123.js"
    ]);
    assert.equal(hit?.title, "Hitomi Gallery");
    assert.equal(hit?.subtitle, "Artist A");
    assert.equal(hit?.coverUrl, `https://atn.gold-usergeneratedcontent.net/avifbigtn/f/de/${hash}.avif`);
    assert.deepEqual(hit?.tags, ["manga", "chinese", "Artist A", "Group A", "Series A", "pirate"]);
    assert.equal(hit?.releaseDate, "2026-01-02 03:04:05-05");
    assert.equal(hit?.meta.pageCount, 2);
    assert.deepEqual(chapters, [
      {
        id: "gallery",
        sort: 1,
        title: "全本 2 页",
        number: "1",
        group: null,
        externalUrl: "https://hitomi.la/manga/hitomi-gallery-123.html"
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
