import test from "node:test";
import assert from "node:assert/strict";
import { VeneraComicSearchAdapter } from "../../dist/modules/discover/adapters/venera-comic-search-adapter.js";

function createAdapter() {
  return new VeneraComicSearchAdapter(
    {
      async getComicSourceAccount() {
        return { status: "logged-in", token: "picacg-token", baseUrl: "https://picaapi.picacomic.com" };
      }
    },
    "picacg"
  );
}

async function withFetchStub(run) {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push({ url: String(url), method: init?.method ?? "GET", headers: init?.headers, body: init?.body });
    return new Response(JSON.stringify({
      data: {
        comics: {
          docs: [
            {
              _id: "comic-1",
              title: "Picacg Latest",
              author: "Author",
              thumb: { fileServer: "https://img.test", path: "cover.jpg" },
              tags: ["tag-a"],
              categories: ["cat-a"],
              likesCount: 7,
              pagesCount: 12
            }
          ]
        }
      }
    }), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    await run(requests);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test("Picacg discover without keyword loads Venera latest listing", async () => {
  await withFetchStub(async (requests) => {
    const result = await createAdapter().search({
      ownerUserId: "user-1",
      module: "comic",
      page: 2,
      pageSize: 24
    });

    assert.equal(result.healthy, true);
    assert.equal(requests[0].url, "https://picaapi.picacomic.com/comics?page=2&s=dd");
    assert.equal(requests[0].method, "GET");
    assert.equal(result.hits[0].title, "Picacg Latest");
    assert.equal(result.hits[0].coverUrl, "https://img.test/static/cover.jpg");
  });
});

test("Picacg keyword search still uses advanced search", async () => {
  await withFetchStub(async (requests) => {
    const result = await createAdapter().search({
      ownerUserId: "user-1",
      module: "comic",
      q: "test",
      page: 3,
      pageSize: 24
    });

    assert.equal(result.healthy, true);
    assert.equal(requests[0].url, "https://picaapi.picacomic.com/comics/advanced-search?page=3");
    assert.equal(requests[0].method, "POST");
    assert.equal(JSON.parse(requests[0].body).keyword, "test");
  });
});
