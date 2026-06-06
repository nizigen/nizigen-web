import test from "node:test";
import assert from "node:assert/strict";
import { ComicService } from "../../dist/modules/comic/services/comic.service.js";

function createService(adapters) {
  const registry = Object.fromEntries(adapters.map((adapter) => [adapter.source, adapter]));
  return new ComicService(registry);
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
