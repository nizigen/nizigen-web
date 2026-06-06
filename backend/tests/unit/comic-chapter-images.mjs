import test from "node:test";
import assert from "node:assert/strict";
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

test("loadChapterImages rejects sources without image support (v1: copy-manga only)", async () => {
  const adapter = createAdapter("baozi");
  await assert.rejects(
    adapter.loadChapterImages({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "baozi-foo",
      chapterId: "ep-1"
    })
  );
});
