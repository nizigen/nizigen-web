import test from "node:test";
import assert from "node:assert/strict";
import { ComicService } from "../../dist/modules/comic/services/comic.service.js";

function createService(adapters) {
  const registry = Object.fromEntries(adapters.map((adapter) => [adapter.source, adapter]));
  return new ComicService(registry);
}

function createLocalService(localPages) {
  return new ComicService(
    {},
    {
      async listLocalPages(input) {
        assert.equal(input.ownerUserId, "user-1");
        assert.equal(input.itemId, "11111111-1111-4111-8111-111111111111");
        assert.equal(input.chapterId, "ep-1");
        return localPages;
      },
      async getLocalPage() {
        return null;
      }
    },
    { async readPage() { return null; } }
  );
}

function copyMangaAdapter() {
  return {
    source: "copy-manga",
    async loadChapterImages() {
      return {
        pages: [
          { index: 0, url: "https://img.example/a/c1500x.webp", headers: { referer: "https://copymanga.site/" } },
          { index: 1, url: "https://img.example/b/c1500x.webp", headers: { referer: "https://copymanga.site/" } },
          { index: 2, url: "https://img.example/c/c1500x.webp", headers: { referer: "https://copymanga.site/" } }
        ]
      };
    }
  };
}

test("chapter manifest returns /comic/image URLs preserving order, never source urls", async () => {
  const service = createService([copyMangaAdapter()]);

  const manifest = await service.getChapterManifest("user-1", {
    source: "copy-manga",
    sourceItemId: "copy-manga-haimiya",
    chapterId: "ep-1"
  });

  assert.equal(manifest.pages.length, 3);
  assert.deepEqual(
    manifest.pages.map((page) => page.index),
    [0, 1, 2]
  );
  for (const page of manifest.pages) {
    assert.ok(!page.imageUrl.includes("img.example"), "manifest must not leak source image urls");
    assert.match(page.imageUrl, /^\/api\/v1\/comic\/image\?/);
    assert.match(page.imageUrl, /source=copy-manga/);
    assert.match(page.imageUrl, /sourceItemId=copy-manga-haimiya/);
    assert.match(page.imageUrl, /chapterId=ep-1/);
    assert.match(page.imageUrl, new RegExp(`page=${page.index}`));
  }
});

test("chapter manifest URL-encodes query params", async () => {
  const service = createService([copyMangaAdapter()]);

  const manifest = await service.getChapterManifest("user-1", {
    source: "copy-manga",
    sourceItemId: "id with space",
    chapterId: "ep/1"
  });

  assert.match(manifest.pages[0].imageUrl, /sourceItemId=id\+with\+space/);
  assert.match(manifest.pages[0].imageUrl, /chapterId=ep%2F1/);
  // round-trips back to the original values
  const parsed = new URLSearchParams(manifest.pages[0].imageUrl.split("?")[1]);
  assert.equal(parsed.get("sourceItemId"), "id with space");
  assert.equal(parsed.get("chapterId"), "ep/1");
});

test("chapter manifest returns local image URLs when downloaded pages exist", async () => {
  const service = createLocalService([{ pageIndex: 2 }, { pageIndex: 0 }, { pageIndex: 1 }]);

  const manifest = await service.getChapterManifest("user-1", {
    itemId: "11111111-1111-4111-8111-111111111111",
    chapterId: "ep-1"
  });

  assert.deepEqual(
    manifest.pages.map((page) => page.index),
    [0, 1, 2]
  );
  for (const page of manifest.pages) {
    assert.match(page.imageUrl, /^\/api\/v1\/comic\/image\?/);
    const parsed = new URLSearchParams(manifest.pages[page.index].imageUrl.split("?")[1]);
    assert.equal(parsed.get("itemId"), "11111111-1111-4111-8111-111111111111");
    assert.equal(parsed.get("chapterId"), "ep-1");
    assert.equal(parsed.get("page"), String(page.index));
    assert.equal(parsed.has("source"), false);
    assert.equal(parsed.has("sourceItemId"), false);
  }
});

test("resolveSourcePage returns the source url + headers for the requested page index", async () => {
  const service = createService([copyMangaAdapter()]);

  const page = await service.resolveSourcePage("user-1", {
    source: "copy-manga",
    sourceItemId: "copy-manga-haimiya",
    chapterId: "ep-1",
    page: 1
  });

  assert.equal(page.url, "https://img.example/b/c1500x.webp");
  assert.deepEqual(page.headers, { referer: "https://copymanga.site/" });
});

test("resolveSourcePage throws NotFound when the page index is missing", async () => {
  const service = createService([copyMangaAdapter()]);

  await assert.rejects(
    service.resolveSourcePage("user-1", {
      source: "copy-manga",
      sourceItemId: "copy-manga-haimiya",
      chapterId: "ep-1",
      page: 99
    }),
    (error) => {
      assert.equal(error.getStatus?.(), 404);
      assert.equal(error.message, "COMIC_PAGE_NOT_FOUND");
      return true;
    }
  );
});

test("unsupported source (no loadChapterImages) throws a stable not-supported error", async () => {
  const service = createService([{ source: "baozi" }]);

  await assert.rejects(
    service.getChapterManifest("user-1", {
      source: "baozi",
      sourceItemId: "baozi-foo",
      chapterId: "ep-1"
    }),
    (error) => {
      assert.equal(error.getStatus?.(), 400);
      assert.equal(error.message, "SOURCE_CHAPTER_IMAGES_NOT_SUPPORTED");
      return true;
    }
  );
});

test("unknown source throws the not-supported error", async () => {
  const service = createService([copyMangaAdapter()]);

  await assert.rejects(
    service.getChapterManifest("user-1", {
      source: "does-not-exist",
      sourceItemId: "x",
      chapterId: "ep-1"
    }),
    (error) => {
      assert.equal(error.message, "SOURCE_CHAPTER_IMAGES_NOT_SUPPORTED");
      return true;
    }
  );
});

test("chapter manifest maps stable source image errors to bad request codes", async () => {
  const service = createService([
    {
      source: "copy-manga",
      async loadChapterImages() {
        throw new Error("COPY_MANGA_DEVICE_RESTRICTED");
      }
    }
  ]);

  await assert.rejects(
    service.getChapterManifest("user-1", {
      source: "copy-manga",
      sourceItemId: "copy-manga-haimiya",
      chapterId: "ep-1"
    }),
    (error) => {
      assert.equal(error.getStatus?.(), 400);
      assert.equal(error.message, "COPY_MANGA_DEVICE_RESTRICTED");
      return true;
    }
  );
});

test("resolveSourcePage reuses the chapter manifest pages cached for the reader", async () => {
  let calls = 0;
  const service = createService([
    {
      source: "copy-manga",
      async loadChapterImages() {
        calls += 1;
        if (calls > 1) {
          throw new Error("COPY_MANGA_DEVICE_RESTRICTED");
        }
        return {
          pages: [
            { index: 0, url: "https://img.example/a.webp" },
            { index: 1, url: "https://img.example/b.webp" }
          ]
        };
      }
    }
  ]);
  const input = {
    source: "copy-manga",
    sourceItemId: "copy-manga-haimiya",
    chapterId: "ep-1"
  };

  const manifest = await service.getChapterManifest("user-1", input);
  const page = await service.resolveSourcePage("user-1", { ...input, page: 1 });

  assert.equal(calls, 1);
  assert.equal(manifest.pages.length, 2);
  assert.equal(page.url, "https://img.example/b.webp");
});
