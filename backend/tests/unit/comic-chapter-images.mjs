import test from "node:test";
import assert from "node:assert/strict";
import { MangaDexAdapter } from "../../dist/modules/discover/adapters/mangadex-adapter.js";
import { VeneraComicSearchAdapter } from "../../dist/modules/discover/adapters/venera-comic-search-adapter.js";

function createAdapter(source = "copy-manga", account = null) {
  return new VeneraComicSearchAdapter(
    {
      async getComicSourceAccount() {
        return account;
      }
    },
    source
  );
}

test("Copy Manga loadChapterImages orders pages by words and lifts image quality", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = null;
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response(
      JSON.stringify({
        results: {
          chapter: {
            contents: [
              { url: "https://img.example/a/c800x.jpg" },
              { url: "https://img.example/b/c800x.jpg" },
              { url: "https://img.example/c/c800x.jpg" }
            ],
            words: [2, 0, 1]
          }
        }
      }),
      { status: 200 }
    );
  };

  try {
    const adapter = createAdapter();
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "copy-manga-haimiya",
      chapterId: "ep-1"
    });

    assert.deepEqual(result.pages, [
      { index: 0, url: "https://img.example/b/c1500x.webp" },
      { index: 1, url: "https://img.example/c/c1500x.webp" },
      { index: 2, url: "https://img.example/a/c1500x.webp" }
    ]);
    assert.match(requestedUrl, /\/api\/v3\/comic\/haimiya\/chapter2\/ep-1/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Copy Manga loadChapterImages falls back to content order when words are absent", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        results: {
          chapter: {
            contents: [
              { url: "https://img.example/p1/c600x.jpg" },
              { url: "https://img.example/p2/c600x.jpg" }
            ],
            words: []
          }
        }
      }),
      { status: 200 }
    );

  try {
    const adapter = createAdapter();
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "copy-manga-x",
      chapterId: "ep-2"
    });

    assert.deepEqual(result.pages, [
      { index: 0, url: "https://img.example/p1/c1500x.webp" },
      { index: 1, url: "https://img.example/p2/c1500x.webp" }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Copy Manga loadChapterImages retries alternate API base when the first payload has no pages", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    if (urls.length === 1) {
      return new Response(
        JSON.stringify({
          results: {
            chapter: {
              contents: [],
              words: []
            }
          }
        }),
        { status: 200 }
      );
    }
    return new Response(
      JSON.stringify({
        results: {
          chapter: {
            contents: [{ url: "https://img.example/fallback/c800x.jpg" }],
            words: []
          }
        }
      }),
      { status: 200 }
    );
  };

  try {
    const adapter = createAdapter();
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "copy-manga-x",
      chapterId: "ep-2"
    });

    assert.equal(urls.length, 2);
    assert.match(urls[0], /api\.copy2000\.online/);
    assert.match(urls[1], /api\.copy-manga\.com/);
    assert.deepEqual(result.pages, [
      { index: 0, url: "https://img.example/fallback/c1500x.webp" }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Copy Manga loadChapterImages rejects device restriction payloads instead of returning empty pages", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        code: 210,
        message: "source restricted",
        results: {
          detail: "source refused chapter image access"
        }
      }),
      { status: 200 }
    );

  try {
    const adapter = createAdapter();
    await assert.rejects(
      adapter.loadChapterImages({
        ownerUserId: "user-1",
        module: "comic",
        sourceItemId: "copy-manga-x",
        chapterId: "ep-2"
      }),
      (error) => {
        assert.equal(error.message, "COPY_MANGA_DEVICE_RESTRICTED");
        return true;
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("MangaDex loadChapterImages maps at-home data pages through the image proxy contract", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = null;
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response(
      JSON.stringify({
        baseUrl: "https://uploads.mangadex.org",
        chapter: {
          hash: "chapter-hash",
          data: ["001.jpg", "002.png"],
          dataSaver: ["001-s.jpg", "002-s.jpg"]
        }
      }),
      { status: 200 }
    );
  };

  try {
    const adapter = new MangaDexAdapter();
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "mangadex-11111111-1111-4111-8111-111111111111",
      chapterId: "22222222-2222-4222-8222-222222222222"
    });

    assert.match(requestedUrl, /\/at-home\/server\/22222222-2222-4222-8222-222222222222$/);
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://uploads.mangadex.org/data/chapter-hash/001.jpg",
        headers: { referer: "https://mangadex.org/" }
      },
      {
        index: 1,
        url: "https://uploads.mangadex.org/data/chapter-hash/002.png",
        headers: { referer: "https://mangadex.org/" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("MangaDex loadChapterImages falls back to data-saver pages when full data is absent", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        baseUrl: "https://uploads.mangadex.org",
        chapter: {
          hash: "chapter-hash",
          data: [],
          dataSaver: ["001-s.jpg"]
        }
      }),
      { status: 200 }
    );

  try {
    const adapter = new MangaDexAdapter();
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "mangadex-11111111-1111-4111-8111-111111111111",
      chapterId: "22222222-2222-4222-8222-222222222222"
    });

    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://uploads.mangadex.org/data-saver/chapter-hash/001-s.jpg",
        headers: { referer: "https://mangadex.org/" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("MangaDex loadChapterImages rejects empty at-home manifests", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        baseUrl: "https://uploads.mangadex.org",
        chapter: {
          hash: "chapter-hash",
          data: [],
          dataSaver: []
        }
      }),
      { status: 200 }
    );

  try {
    const adapter = new MangaDexAdapter();
    await assert.rejects(
      adapter.loadChapterImages({
        ownerUserId: "user-1",
        module: "comic",
        sourceItemId: "mangadex-11111111-1111-4111-8111-111111111111",
        chapterId: "22222222-2222-4222-8222-222222222222"
      }),
      (error) => {
        assert.equal(error.message, "SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
        return true;
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("nHentai loadChapterImages maps gallery pages from media id", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = null;
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response(
      JSON.stringify({
        id: 123,
        media_id: "987654",
        images: {
          pages: [{ t: "j" }, { t: "p" }, { t: "w" }]
        },
        num_pages: 3,
        title: { english: "Sample Gallery" }
      }),
      { status: 200 }
    );
  };

  try {
    const adapter = createAdapter("nhentai");
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "nhentai-123",
      chapterId: "gallery"
    });

    assert.match(requestedUrl, /\/api\/gallery\/123$/);
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://i.nhentai.net/galleries/987654/1.jpg",
        headers: { referer: "https://nhentai.net/g/123/" }
      },
      {
        index: 1,
        url: "https://i.nhentai.net/galleries/987654/2.png",
        headers: { referer: "https://nhentai.net/g/123/" }
      },
      {
        index: 2,
        url: "https://i.nhentai.net/galleries/987654/3.webp",
        headers: { referer: "https://nhentai.net/g/123/" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Picacg loadChapterImages reads ordered episode pages from account API", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    if (String(url).includes("page=1")) {
      return new Response(JSON.stringify({
        data: {
          pages: {
            page: 1,
            pages: 2,
            docs: [
              { media: { fileServer: "https://img.picacg.example", path: "a/001.jpg" } }
            ]
          }
        }
      }), { status: 200 });
    }
    return new Response(JSON.stringify({
      data: {
        pages: {
          page: 2,
          pages: 2,
          docs: [
            { media: { fileServer: "https://img.picacg.example/", path: "/a/002.png" } }
          ]
        }
      }
    }), { status: 200 });
  };

  try {
    const adapter = createAdapter("picacg", { token: "token-a", baseUrl: "https://picaapi.picacomic.com" });
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "picacg-comic-1",
      chapterId: "7"
    });

    assert.equal(urls.length, 2);
    assert.ok(urls[0].includes("/comics/comic-1/order/7/pages?page=1"));
    assert.ok(urls[1].includes("/comics/comic-1/order/7/pages?page=2"));
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://img.picacg.example/static/a/001.jpg",
        headers: { referer: "https://picacg.com/" }
      },
      {
        index: 1,
        url: "https://img.picacg.example/static/a/002.png",
        headers: { referer: "https://picacg.com/" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Baozi loadChapterImages maps app chapter images and restores original URLs", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(`
      <html>
        <div class="comic-contain">
          <div class="chapter-img" data-src="https://s1.baozicdn.com/cover/w640/page-1.jpg"></div>
          <img class="chapter-img" data-src="//ascn-a3.bzcdn.net/chapter/w640/page-2.webp" />
          <amp-img class="chapter-img" src="/chapter/w640/page-3.png"></amp-img>
          <div class="chapter-img" data-src="https://s1.baozicdn.com/cover/w640/page-1.jpg"></div>
        </div>
      </html>
    `, { status: 200 });
  };

  try {
    const adapter = createAdapter("baozi");
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "baozi-one-piece",
      chapterId: "0:7"
    });

    assert.equal(urls[0], "https://appcn.baozimh.com/baozimhapp/comic/chapter/one-piece/0_7.html");
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://s1.baozicdn.com/cover/page-1.jpg",
        headers: { referer: "https://appcn.baozimh.com/baozimhapp/comic/chapter/one-piece/0_7.html" }
      },
      {
        index: 1,
        url: "https://ascn-a3.bzcdn.net/chapter/page-2.webp",
        headers: { referer: "https://appcn.baozimh.com/baozimhapp/comic/chapter/one-piece/0_7.html" }
      },
      {
        index: 2,
        url: "https://appcn.baozimh.com/chapter/page-3.png",
        headers: { referer: "https://appcn.baozimh.com/baozimhapp/comic/chapter/one-piece/0_7.html" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("E-Hentai loadChapterImages resolves gallery image pages to full image URLs", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    const requestUrl = String(url);
    urls.push(requestUrl);
    if (requestUrl === "https://e-hentai.org/g/123/abc/") {
      return new Response(`
        <html>
          <p class="gpc">Showing 1 - 2 of 3 images</p>
          <table class="ptt"><a href="https://e-hentai.org/g/123/abc/?p=1">2</a></table>
          <div id="gdt">
            <a href="https://e-hentai.org/s/hash-a/123-1"><img src="thumb-a.jpg" /></a>
            <a href="/s/hash-b/123-2"><img src="thumb-b.jpg" /></a>
          </div>
        </html>
      `, { status: 200 });
    }
    if (requestUrl === "https://e-hentai.org/g/123/abc/?p=1") {
      return new Response(`
        <html>
          <div id="gdt">
            <a href="https://e-hentai.org/s/hash-c/123-3"><img src="thumb-c.jpg" /></a>
          </div>
        </html>
      `, { status: 200 });
    }
    if (requestUrl.endsWith("/s/hash-a/123-1")) {
      return new Response(`<html><img id="img" src="https://images.e-hentai.org/full-a.jpg" /></html>`, { status: 200 });
    }
    if (requestUrl.endsWith("/s/hash-b/123-2")) {
      return new Response(`<html><div id="i3"><img src="//images.e-hentai.org/full-b.png" /></div></html>`, { status: 200 });
    }
    if (requestUrl.endsWith("/s/hash-c/123-3")) {
      return new Response(`<html><img src="/full-c.webp" id="img" /></html>`, { status: 200 });
    }
    return new Response("not found", { status: 404 });
  };

  try {
    const adapter = createAdapter("ehentai", { cookie: "ipb_member_id=1; ipb_pass_hash=hash" });
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "ehentai-https://e-hentai.org/g/123/abc/",
      chapterId: "gallery"
    });

    assert.deepEqual(urls, [
      "https://e-hentai.org/g/123/abc/",
      "https://e-hentai.org/g/123/abc/?p=1",
      "https://e-hentai.org/s/hash-a/123-1",
      "https://e-hentai.org/s/hash-b/123-2",
      "https://e-hentai.org/s/hash-c/123-3"
    ]);
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://images.e-hentai.org/full-a.jpg",
        headers: { referer: "https://e-hentai.org/s/hash-a/123-1" }
      },
      {
        index: 1,
        url: "https://images.e-hentai.org/full-b.png",
        headers: { referer: "https://e-hentai.org/s/hash-b/123-2" }
      },
      {
        index: 2,
        url: "https://e-hentai.org/full-c.webp",
        headers: { referer: "https://e-hentai.org/s/hash-c/123-3" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Komiic loadChapterImages maps chapter image ids", async () => {
  const originalFetch = globalThis.fetch;
  let requestBody = null;
  globalThis.fetch = async (_url, init) => {
    requestBody = JSON.parse(init?.body);
    return new Response(JSON.stringify({
      data: {
        imagesByChapterId: [
          { id: "1", kid: "kid-a", width: 800, height: 1200 },
          { id: "2", kid: "kid-b", width: 800, height: 1200 }
        ]
      }
    }), { status: 200 });
  };

  try {
    const adapter = createAdapter("komiic");
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "komiic-1234",
      chapterId: "chapter-2"
    });

    assert.equal(requestBody.operationName, "imagesByChapterId");
    assert.equal(requestBody.variables.chapterId, "chapter-2");
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://komiic.com/api/image/kid-a",
        headers: { referer: "https://komiic.com/comic/1234/chapter/chapter-2/images/all" }
      },
      {
        index: 1,
        url: "https://komiic.com/api/image/kid-b",
        headers: { referer: "https://komiic.com/comic/1234/chapter/chapter-2/images/all" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("ZaiManhua loadChapterImages maps app chapter image payload", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response(JSON.stringify({
      errno: 0,
      data: {
        data: {
          page_url_hd: ["https://img.zaimanhua.test/001.jpg"],
          page_url: ["https://img.zaimanhua.test/fallback.jpg"]
        }
      }
    }), { status: 200, headers: { "content-type": "application/json" } });
  };

  try {
    const adapter = createAdapter("zaimanhua");
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "zaimanhua-56793",
      chapterId: "1182"
    });

    assert.equal(requestedUrl, "https://v4api.zaimanhua.com/app/v1/comic/chapter/56793/1182");
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://img.zaimanhua.test/001.jpg",
        headers: { referer: "https://www.zaimanhua.com/comic/56793/1182" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("jcomic loadChapterImages maps page image thumbnails", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response(`
      <html>
        <img class="comic-thumb" src="https://jcomic.net/page-1.jpg" />
        <img class="comic-thumb" src="/page-2.webp" />
      </html>
    `, { status: 200 });
  };

  try {
    const adapter = createAdapter("jcomic");
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "jcomic-one-piece",
      chapterId: "2"
    });

    assert.equal(requestedUrl, "https://jcomic.net/page/one-piece/2");
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://jcomic.net/page-1.jpg",
        headers: { referer: "https://jcomic.net/" }
      },
      {
        index: 1,
        url: "https://jcomic.net/page-2.webp",
        headers: { referer: "https://jcomic.net/" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("MH1234 loadChapterImages maps chapterImages with chapterPath", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response(`
      <html>
        <script>
          var chapterImages = ["001.jpg","sub/002.webp"];
          var chapterPath = "comic/1128/2/";
          var chapterPrice = 0;
        </script>
      </html>
    `, { status: 200 });
  };

  try {
    const adapter = createAdapter("mh1234");
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "mh1234-1128",
      chapterId: "1128_2"
    });

    assert.equal(requestedUrl, "https://www.mh1234.com/comic/1128/2.html");
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://gmh1234.wszwhg.net/comic/1128/2/001.jpg",
        headers: { referer: "https://www.mh1234.com/comic/1128/2.html" }
      },
      {
        index: 1,
        url: "https://gmh1234.wszwhg.net/comic/1128/2/sub/002.webp",
        headers: { referer: "https://www.mh1234.com/comic/1128/2.html" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("H-Comic loadChapterImages builds page API URLs from chapter identity", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error("H-Comic image manifest should not fetch the source page");
  };

  try {
    const result = await createAdapter("hcomic").loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "hcomic-777|Blue Archive",
      chapterId: "hsource|media-777|3"
    });

    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://h-comic.link/api/hsource/media-777/pages/1",
        headers: { referer: "https://h-comic.com/" }
      },
      {
        index: 1,
        url: "https://h-comic.link/api/hsource/media-777/pages/2",
        headers: { referer: "https://h-comic.com/" }
      },
      {
        index: 2,
        url: "https://h-comic.link/api/hsource/media-777/pages/3",
        headers: { referer: "https://h-comic.com/" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Happy loadChapterImages maps reading scans and filters next-chapter pages", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response(JSON.stringify({
      data: {
        scans: [
          { url: "https://m.happymh.com/page-1.jpg?thumb=1", n: 0 },
          { url: "https://m.happymh.com/next-chapter.jpg", n: 1 },
          { url: "https://m.happymh.com/page-2.jpg?thumb=1", n: 0 }
        ]
      }
    }), { status: 200 });
  };

  try {
    const result = await createAdapter("happy").loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "happy-op",
      chapterId: "c1"
    });

    assert.equal(requestedUrl, "https://m.happymh.com/v2.0/apis/manga/reading?code=op&cid=c1&v=v3.1919111");
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://m.happymh.com/page-1.jpg?thumb=1",
        headers: { referer: "https://m.happymh.com/" }
      },
      {
        index: 1,
        url: "https://m.happymh.com/page-2.jpg?thumb=1",
        headers: { referer: "https://m.happymh.com/" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("ManhuaRen loadChapterImages unpacks chapter image script", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response(`
      <html>
        <script>
          eval(function(p,a,c,k,e,d){return p}('["https://img.manhuaren.com/1.jpg","https://img.manhuaren.com/2.jpg"]',10,0,''.split('|'),0,{}))
        </script>
      </html>
    `, { status: 200 });
  };

  try {
    const result = await createAdapter("manhuaren").loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "manhuaren-onepiece",
      chapterId: "https://www.manhuaren.com/manhua/onepiece/123.html"
    });

    assert.equal(requestedUrl, "https://www.manhuaren.com/manhua/onepiece/123.html");
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://img.manhuaren.com/1.jpg",
        headers: { referer: "https://www.manhuaren.com/manhua/onepiece/123.html" }
      },
      {
        index: 1,
        url: "https://img.manhuaren.com/2.jpg",
        headers: { referer: "https://www.manhuaren.com/manhua/onepiece/123.html" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("MXS loadChapterImages maps lazy data-original images through configured host", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response(`
      <html>
        <img class="lazy" data-original="https://img.example.test/uploads/one-piece/001.jpg" />
        <img class="lazy" data-original="/uploads/one-piece/002.webp" />
      </html>
    `, { status: 200 });
  };

  try {
    const result = await createAdapter("mxs").loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "mxs-one-piece",
      chapterId: "chapter-1"
    });

    assert.equal(requestedUrl, "https://www.mxs.co/chapter/chapter-1");
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://www.mxs.co/uploads/one-piece/001.jpg",
        headers: { referer: "https://www.mxs.co/chapter/chapter-1" }
      },
      {
        index: 1,
        url: "https://www.mxs.co/uploads/one-piece/002.webp",
        headers: { referer: "https://www.mxs.co/chapter/chapter-1" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("GoDa loadChapterImages maps chapter image API payload", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response(JSON.stringify({
      data: {
        info: {
          images: {
            images: [
              { url: "/manga/mid-001/c1/001.jpg" },
              { url: "manga/mid-001/c1/002.webp" }
            ]
          }
        }
      }
    }), { status: 200 });
  };

  try {
    const result = await createAdapter("goda").loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "goda-one-piece",
      chapterId: "mid-001@c1"
    });

    assert.equal(requestedUrl, "https://api-get-v3.mgsearcher.com/api/chapter/getinfo?m=mid-001&c=c1");
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://t40-1-4.g-mh.online/manga/mid-001/c1/001.jpg",
        headers: { referer: "https://godamanga.online/" }
      },
      {
        index: 1,
        url: "https://t40-1-4.g-mh.online/manga/mid-001/c1/002.webp",
        headers: { referer: "https://godamanga.online/" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("MH18 loadChapterImages maps chapter content images", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response(`
      <html>
        <div id="chapcontent">
          <img data-src="/uploads/mid-18/c1/001.jpg" />
          <img src="https://18comic.vip/uploads/mid-18/c1/002.webp" />
        </div>
      </html>
    `, { status: 200 });
  };

  try {
    const result = await createAdapter("mh18").loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "mh18-one-piece",
      chapterId: "mid-18@c1"
    });

    assert.equal(requestedUrl, "https://18comic.vip/chapter/getcontent?m=mid-18&c=c1");
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://18comic.vip/uploads/mid-18/c1/001.jpg",
        headers: { referer: "https://18comic.vip/" }
      },
      {
        index: 1,
        url: "https://18comic.vip/uploads/mid-18/c1/002.webp",
        headers: { referer: "https://18comic.vip/" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("ManhuaGui loadChapterImages maps file manifest into reader proxy pages", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response(`
      <html>
        <script>
          window.chapterData = {
            "path": "/comic/1128/1/",
            "files": ["001.jpg", "002.jpg"],
            "sl": {"e": 1780000000, "m": "token-a"}
          };
        </script>
      </html>
    `, { status: 200 });
  };

  try {
    const adapter = createAdapter("manhuagui");
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "manhuagui-1128",
      chapterId: "1"
    });

    assert.equal(requestedUrl, "https://www.manhuagui.com/comic/1128/1.html");
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://i.hamreus.com/comic/1128/1/001.jpg?e=1780000000&m=token-a",
        headers: { referer: "https://www.manhuagui.com/comic/1128/1.html" }
      },
      {
        index: 1,
        url: "https://i.hamreus.com/comic/1128/1/002.jpg?e=1780000000&m=token-a",
        headers: { referer: "https://www.manhuagui.com/comic/1128/1.html" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Hot Manga loadChapterImages reuses CopyManga-like image payloads", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response(JSON.stringify({
      results: {
        chapter: {
          contents: [
            { url: "https://img.hotmanga.test/001.jpg" },
            { url: "https://img.hotmanga.test/000.jpg" }
          ],
          words: [1, 0]
        }
      }
    }), { status: 200 });
  };

  try {
    const adapter = createAdapter("hot-manga");
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "hot-manga-one-piece",
      chapterId: "chapter-a"
    });

    assert.equal(requestedUrl, "https://api.2024manga.com/api/v3/comic/one-piece/chapter2/chapter-a?in_mainland=true&request_id=");
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://img.hotmanga.test/000.jpg"
      },
      {
        index: 1,
        url: "https://img.hotmanga.test/001.jpg"
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Manwaba loadChapterImages reads paged chapter image API", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    if (String(url).includes("page=1")) {
      return new Response(JSON.stringify({
        data: {
          images: [
            { url: "https://img.manwaba.test/001.jpg" },
            { url: "https://img.manwaba.test/002.jpg" }
          ]
        },
        pagination: { total: 3, page_size: 2 }
      }), { status: 200 });
    }
    return new Response(JSON.stringify({
      data: {
        images: [
          { url: "https://img.manwaba.test/003.jpg" }
        ]
      },
      pagination: { total: 3, page_size: 2 }
    }), { status: 200 });
  };

  try {
    const adapter = createAdapter("manwaba");
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "manwaba-6566",
      chapterId: "10"
    });

    assert.deepEqual(urls, [
      "https://www.mhtmh.org/api/comic/image/10?page=1&page_size=60",
      "https://www.mhtmh.org/api/comic/image/10?page=2&page_size=60"
    ]);
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://img.manwaba.test/001.jpg",
        headers: { referer: "https://www.mhtmh.org/comic/6566" }
      },
      {
        index: 1,
        url: "https://img.manwaba.test/002.jpg",
        headers: { referer: "https://www.mhtmh.org/comic/6566" }
      },
      {
        index: 2,
        url: "https://img.manwaba.test/003.jpg",
        headers: { referer: "https://www.mhtmh.org/comic/6566" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("WNACG loadChapterImages maps gallery page image URLs", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response(`
      <html>
        <img src="//img.wnacg.test/001.jpg" />
        <script>var page2 = "//img.wnacg.test/002.png";</script>
      </html>
    `, { status: 200 });
  };

  try {
    const adapter = createAdapter("wnacg");
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "wnacg-photos-index-aid-123.html",
      chapterId: "gallery"
    });

    assert.equal(requestedUrl, "https://www.wnacg.com/photos-gallery-aid-123.html");
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://img.wnacg.test/001.jpg",
        headers: { referer: "https://www.wnacg.com/photos-gallery-aid-123.html" }
      },
      {
        index: 1,
        url: "https://img.wnacg.test/002.png",
        headers: { referer: "https://www.wnacg.com/photos-gallery-aid-123.html" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Hitomi loadChapterImages maps gallery hashes with gg base path", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  const hashA = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
  const hashB = "1123456789abcdef0123456789abcdef0123456789abcdef0123456789abcde0";
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    if (String(url).endsWith("/gg.js")) {
      return new Response("var gg = { b: 'b/' };", { status: 200 });
    }
    return new Response(`galleryinfo = ${JSON.stringify({
      id: 123,
      title: "Hitomi Gallery",
      galleryurl: "/manga/hitomi-gallery-123.html",
      files: [{ hash: hashA }, { hash: hashB }]
    })};`, { status: 200 });
  };

  try {
    const adapter = createAdapter("hitomi");
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "hitomi-hitomi-gallery-123.html",
      chapterId: "gallery"
    });

    assert.deepEqual(urls, [
      "https://ltn.gold-usergeneratedcontent.net/galleries/123.js",
      "https://ltn.gold-usergeneratedcontent.net/gg.js"
    ]);
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: `https://a.gold-usergeneratedcontent.net/avif/b/f/de/${hashA}.avif`,
        headers: { referer: "https://hitomi.la/" }
      },
      {
        index: 1,
        url: `https://a.gold-usergeneratedcontent.net/avif/b/0/de/${hashB}.avif`,
        headers: { referer: "https://hitomi.la/" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("YKMH loadChapterImages maps mobile chapter image array", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response(`
      <html>
        <script>
          var chapterImages = ["/images/001.jpg", "https://img.ykmh.test/002.webp"];
        </script>
      </html>
    `, { status: 200 });
  };

  try {
    const adapter = createAdapter("ykmh");
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "ykmh-haizeiwang",
      chapterId: "manhua/haizeiwang/1182.html"
    });

    assert.equal(requestedUrl, "https://m.ykmh.net/manhua/haizeiwang/1182.html");
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://m.ykmh.net/images/001.jpg",
        headers: { referer: "https://m.ykmh.net/manhua/haizeiwang/1182.html" }
      },
      {
        index: 1,
        url: "https://img.ykmh.test/002.webp",
        headers: { referer: "https://m.ykmh.net/manhua/haizeiwang/1182.html" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("IKMMH loadChapterImages maps lazy chapter images with chapter referer", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response(`
      <html>
        <img class="lazy" data-src="/pages/001.jpg" />
        <img class="lazy" data-src="https://img.ikmmh.test/002.webp" />
      </html>
    `, { status: 200 });
  };

  try {
    const adapter = createAdapter("ikmmh");
    const result = await adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "ikmmh-12345",
      chapterId: "https://www.ikmmh.com/chapter/12345/1.html"
    });

    assert.equal(requestedUrl, "https://www.ikmmh.com/chapter/12345/1.html");
    assert.deepEqual(result.pages, [
      {
        index: 0,
        url: "https://www.ikmmh.com/pages/001.jpg",
        headers: { referer: "https://www.ikmmh.com/chapter/12345/1.html" }
      },
      {
        index: 1,
        url: "https://img.ikmmh.test/002.webp",
        headers: { referer: "https://www.ikmmh.com/chapter/12345/1.html" }
      }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("loadChapterImages rejects Venera sources without image support", async () => {
  const adapter = createAdapter("jm");
  await assert.rejects(
    adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "jm-123",
      chapterId: "ep-1"
    })
  );
});
