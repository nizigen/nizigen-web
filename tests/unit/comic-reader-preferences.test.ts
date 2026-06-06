import { describe, expect, it } from "vitest";
import {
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
