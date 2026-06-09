import { describe, expect, it } from "vitest";
import { getDownloadableChapterOptions } from "@/modules/comic/download/chapter-selection";

describe("comic chapter download selection", () => {
  it("keeps only real source chapters and preserves their order", () => {
    const rows = [
      { sort: 3, title: "Bonus", sourceChapterId: "chapter-3" },
      { sort: 1, title: "missing id", sourceChapterId: " " },
      { sort: 2, title: "fallback", sourceChapterId: "fallback-2", synthetic: true },
      { sort: 1, title: "", sourceChapterId: "chapter-1" },
      { sort: 1, title: "duplicate", sourceChapterId: "chapter-1" }
    ];

    const options = getDownloadableChapterOptions(rows, "话");

    expect(options).toEqual([
      { id: "chapter-3", sort: 3, label: "第 3 话 · Bonus" },
      { id: "chapter-1", sort: 1, label: "第 1 话" }
    ]);
    expect(rows.map((row) => row.sourceChapterId)).toEqual(["chapter-3", " ", "fallback-2", "chapter-1", "chapter-1"]);
  });

  it("returns an empty list when detail only has synthetic chapter numbers", () => {
    expect(
      getDownloadableChapterOptions([
        { sort: 1, title: "", sourceChapterId: null, synthetic: true },
        { sort: 2, title: "", sourceChapterId: null, synthetic: true }
      ])
    ).toEqual([]);
  });
});
