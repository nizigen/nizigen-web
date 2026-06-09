import { describe, expect, it } from "vitest";
import {
  buildReaderImageFavoriteDraft,
  buildLocalReaderChapterNavigation,
  buildLocalReaderHref,
  buildReaderChapterNavigation,
  DEFAULT_READER_PREFERENCES,
  manifestToReaderPages,
  orderPagesForDisplay,
  parseReaderPreferences,
  toggleReaderDirection,
  toggleReaderMode
} from "@/modules/comic/reader/reader-preferences";

describe("manifestToReaderPages", () => {
  it("maps a chapter manifest into ordered image urls by page index", () => {
    const pages = manifestToReaderPages({
      pages: [
        { index: 2, imageUrl: "/api/v1/comic/image?page=2" },
        { index: 0, imageUrl: "/api/v1/comic/image?page=0" },
        { index: 1, imageUrl: "/api/v1/comic/image?page=1" }
      ]
    });

    expect(pages.map((page) => page.index)).toEqual([0, 1, 2]);
    expect(pages.map((page) => page.imageUrl)).toEqual([
      "/api/v1/comic/image?page=0",
      "/api/v1/comic/image?page=1",
      "/api/v1/comic/image?page=2"
    ]);
  });

  it("returns an empty list for an empty manifest", () => {
    expect(manifestToReaderPages({ pages: [] })).toEqual([]);
  });
});

describe("orderPagesForDisplay", () => {
  const pages = [
    { index: 0, imageUrl: "a" },
    { index: 1, imageUrl: "b" },
    { index: 2, imageUrl: "c" }
  ];

  it("keeps source order for vertical mode regardless of direction", () => {
    expect(orderPagesForDisplay(pages, "vertical", "rtl").map((page) => page.imageUrl)).toEqual(["a", "b", "c"]);
    expect(orderPagesForDisplay(pages, "vertical", "ltr").map((page) => page.imageUrl)).toEqual(["a", "b", "c"]);
  });

  it("keeps source order for horizontal LTR", () => {
    expect(orderPagesForDisplay(pages, "horizontal", "ltr").map((page) => page.imageUrl)).toEqual(["a", "b", "c"]);
  });

  it("reverses page order for horizontal RTL (right-to-left manga)", () => {
    expect(orderPagesForDisplay(pages, "horizontal", "rtl").map((page) => page.imageUrl)).toEqual(["c", "b", "a"]);
  });
});

describe("buildReaderImageFavoriteDraft", () => {
  it("captures the current proxy image page without mutating source page data", () => {
    const page = { index: 2, imageUrl: "/api/v1/comic/image?itemId=item-1&chapterId=ep-1&page=2" };

    expect(
      buildReaderImageFavoriteDraft({
        itemId: "item-1",
        chapterId: "ep-1",
        chapterNumber: 7,
        page,
        source: "copy-manga",
        sourceItemId: "copy-demo"
      })
    ).toEqual({
      itemId: "item-1",
      chapterId: "ep-1",
      chapterNumber: 7,
      pageIndex: 2,
      imageUrl: "/api/v1/comic/image?itemId=item-1&chapterId=ep-1&page=2",
      source: "copy-manga",
      sourceItemId: "copy-demo"
    });
    expect(page).toEqual({ index: 2, imageUrl: "/api/v1/comic/image?itemId=item-1&chapterId=ep-1&page=2" });
  });

  it("returns null when there is no visible page", () => {
    expect(buildReaderImageFavoriteDraft({ itemId: "item-1", chapterId: "ep-1", chapterNumber: 1, page: null })).toBeNull();
  });
});

describe("buildReaderChapterNavigation", () => {
  const chapters = [
    { sort: 3, title: "第 3 话", sourceChapterId: "chapter-3" },
    { sort: 1, title: "第 1 话", sourceChapterId: "chapter-1" },
    { sort: 2, title: "第 2 话", sourceChapterId: "chapter-2" }
  ];

  it("builds previous and next reader links from source chapter ids", () => {
    const nav = buildReaderChapterNavigation({
      itemId: "item-1",
      source: "copy-manga",
      sourceItemId: "copy-manga-demo",
      currentChapterId: "chapter-2",
      currentChapterNumber: 2,
      chapters
    });

    expect(nav.previous?.title).toBe("第 1 话");
    expect(nav.previous?.href).toBe("/reader/comic/item-1/chapter-1?source=copy-manga&sourceItemId=copy-manga-demo&chapter=1");
    expect(nav.next?.title).toBe("第 3 话");
    expect(nav.next?.href).toBe("/reader/comic/item-1/chapter-3?source=copy-manga&sourceItemId=copy-manga-demo&chapter=3");
  });

  it("falls back to the chapter number when the current source id is not in the list", () => {
    const nav = buildReaderChapterNavigation({
      itemId: "item-1",
      source: "copy-manga",
      sourceItemId: "copy-manga-demo",
      currentChapterId: "stale-id",
      currentChapterNumber: 2,
      chapters
    });

    expect(nav.previous?.chapterNumber).toBe(1);
    expect(nav.next?.chapterNumber).toBe(3);
  });
});

describe("local reader navigation", () => {
  const chapters = [
    { sort: 3, title: "第 3 话", sourceChapterId: "chapter-3" },
    { sort: 1, title: "第 1 话", sourceChapterId: "chapter-1" },
    { sort: 2, title: "第 2 话", sourceChapterId: "chapter-2" }
  ];

  it("builds source-free local reader links", () => {
    expect(buildLocalReaderHref({ itemId: "item-1", chapterId: "chapter-2", chapterNumber: 2 })).toBe(
      "/reader/comic/item-1/chapter-2?chapter=2"
    );
  });

  it("builds previous and next local reader links without source params", () => {
    const nav = buildLocalReaderChapterNavigation({
      itemId: "item-1",
      currentChapterId: "chapter-2",
      currentChapterNumber: 2,
      chapters
    });

    expect(nav.previous?.href).toBe("/reader/comic/item-1/chapter-1?chapter=1");
    expect(nav.next?.href).toBe("/reader/comic/item-1/chapter-3?chapter=3");
  });
});

describe("reader preference toggles", () => {
  it("toggles mode between vertical and horizontal", () => {
    expect(toggleReaderMode("vertical")).toBe("horizontal");
    expect(toggleReaderMode("horizontal")).toBe("vertical");
  });

  it("toggles direction between ltr and rtl", () => {
    expect(toggleReaderDirection("ltr")).toBe("rtl");
    expect(toggleReaderDirection("rtl")).toBe("ltr");
  });
});

describe("parseReaderPreferences", () => {
  it("falls back to defaults for null or malformed storage", () => {
    expect(parseReaderPreferences(null)).toEqual(DEFAULT_READER_PREFERENCES);
    expect(parseReaderPreferences("not-json")).toEqual(DEFAULT_READER_PREFERENCES);
    expect(parseReaderPreferences(JSON.stringify({ mode: "weird", direction: 9 }))).toEqual(DEFAULT_READER_PREFERENCES);
  });

  it("restores persisted mode and direction", () => {
    expect(parseReaderPreferences(JSON.stringify({ mode: "horizontal", direction: "rtl" }))).toEqual({
      mode: "horizontal",
      direction: "rtl"
    });
  });
});
