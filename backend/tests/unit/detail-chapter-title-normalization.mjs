import test from "node:test";
import assert from "node:assert/strict";
import { normalizeChapterTitle } from "../../dist/modules/detail/services/chapter-title-normalization.js";

test("chapter title normalization keeps raw title but derives a stable label", () => {
  const normalized = normalizeChapterTitle({
    title: "Chapter 001: A Beginning",
    sort: 1
  });

  assert.equal(normalized.number, "1");
  assert.equal(normalized.label, "\u7B2C 1 \u8BDD");
  assert.equal(normalized.normalizedTitle, "\u7B2C 1 \u8BDD A Beginning");
  assert.ok(normalized.aliases.includes("Chapter 001: A Beginning"));
  assert.ok(normalized.aliases.includes("Chapter 1"));
});

test("chapter title normalization handles Chinese chapter prefixes", () => {
  const normalized = normalizeChapterTitle({
    title: "\u7B2C2.5\u8BDD\uFF1A\u5E55\u95F4",
    number: "12.5"
  });

  assert.equal(normalized.number, "12.5");
  assert.equal(normalized.label, "\u7B2C 12.5 \u8BDD");
  assert.equal(normalized.normalizedTitle, "\u7B2C 12.5 \u8BDD \u5E55\u95F4");
});
