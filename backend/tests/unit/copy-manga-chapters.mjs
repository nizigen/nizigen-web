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
