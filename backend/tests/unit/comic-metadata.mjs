import test from "node:test";
import assert from "node:assert/strict";
import { hasGenericComicChapterPlaceholder, readComicSourceProgressCurrent, readComicTotalChapters } from "../../dist/modules/detail/services/comic-metadata.js";

test("readComicTotalChapters reads synced chapter cache and source metadata", () => {
  assert.equal(readComicTotalChapters({ chapters: { total: 20 } }), 20);
  assert.equal(readComicTotalChapters({ chapterCount: 2425 }), 2425);
  assert.equal(readComicTotalChapters({ totalChapters: 12 }), 12);
  assert.equal(readComicTotalChapters({ sourceProgress: { current: 106 } }), null);
  assert.equal(readComicSourceProgressCurrent({ sourceProgress: { current: 106 } }), 106);
});

test("readComicTotalChapters ignores missing or invalid chapter totals", () => {
  assert.equal(readComicTotalChapters(null), null);
  assert.equal(readComicTotalChapters({ chapters: { total: 0 } }), null);
  assert.equal(readComicTotalChapters({ chapterCount: "20" }), null);
});

test("readComicTotalChapters falls back when empty chapter sync cache exists", () => {
  assert.equal(readComicTotalChapters({
    chapters: {
      source: "copy-manga",
      total: 0,
      items: []
    },
    chapterCount: 150,
    totalChapters: 150
  }), 150);
});

test("readComicTotalChapters ignores stale one-chapter cache with source progress", () => {
  const metadata = {
    chapters: {
      source: "copy-manga",
      total: 1,
      items: [{ title: "開始閱讀" }]
    },
    sourceProgress: {
      current: 106
    }
  };
  assert.equal(hasGenericComicChapterPlaceholder(metadata), true);
  assert.equal(readComicTotalChapters(metadata), null);
});

test("readComicTotalChapters ignores generic one-chapter placeholders without source progress", () => {
  assert.equal(readComicTotalChapters({
    chapters: {
      source: "copy-manga",
      total: 1,
      items: [{ title: "開始閱讀" }]
    }
  }), null);
});

test("readComicTotalChapters ignores source-progress-only empty chapter totals", () => {
  assert.equal(readComicTotalChapters({
    chapters: {
      source: "copy-manga",
      total: 106,
      items: []
    },
    sourceProgress: {
      current: 106
    }
  }), null);
});
