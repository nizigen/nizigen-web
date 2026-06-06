import { describe, expect, it } from "vitest";
import { buildSeasonalBoardVm, type SeasonalBoardInput } from "@/modules/calendar/services/seasonal-board";

function item(overrides: Partial<SeasonalBoardInput>): SeasonalBoardInput {
  return {
    id: "seasonal-1",
    module: "anime",
    title: "作品",
    ...overrides
  };
}

describe("calendar seasonal board", () => {
  it("keeps an honest empty state when no real seasonal items exist", () => {
    const vm = buildSeasonalBoardVm([]);

    expect(vm.items).toEqual([]);
    expect(vm.empty).toBe(true);
  });

  it("normalizes the display fields without mutating source items", () => {
    const input = [
      item({
        id: "a",
        title: "  动画 A  ",
        coverUrl: " ",
        airDate: "2026-07-02",
        platform: "  TV  ",
        sourceItemId: "bangumi-1",
        importedItemId: "detail-a"
      })
    ];

    const vm = buildSeasonalBoardVm(input);

    expect(vm.items[0]).toEqual({
      id: "a",
      module: "anime",
      title: "动画 A",
      coverUrl: null,
      airDate: "2026-07-02",
      platform: "TV",
      sourceItemId: "bangumi-1",
      importedItemId: "detail-a",
      inLibrary: true
    });
    expect(input[0].title).toBe("  动画 A  ");
  });

  it("sorts by air date, then title, while leaving undated items last", () => {
    const vm = buildSeasonalBoardVm([
      item({ id: "late", title: "晚", airDate: "2026-07-12" }),
      item({ id: "none", title: "未定", airDate: null }),
      item({ id: "early-b", title: "乙", airDate: "2026-07-01" }),
      item({ id: "early-a", title: "甲", airDate: "2026-07-01" })
    ]);

    expect(vm.items.map((entry) => entry.id)).toEqual(["early-a", "early-b", "late", "none"]);
  });
});
