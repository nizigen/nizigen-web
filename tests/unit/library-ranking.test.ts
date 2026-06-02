import { describe, expect, it } from "vitest";
import { buildLibraryRanking, type LibraryCardVm } from "@/modules/library/services/library-service";

function card(id: string, score?: number): LibraryCardVm {
  return {
    id,
    module: "anime",
    title: `Anime ${id}`,
    status: "completed",
    statusLabel: "看完了",
    progressLabel: "12/12 episode",
    score,
    updatedAt: "2026-06-01T00:00:00.000Z"
  };
}

describe("library ranking", () => {
  it("hides ranking lists when rated sample is too small", () => {
    const ranking = buildLibraryRanking([card("a", 9), card("b", 6), card("c")]);

    expect(ranking).toMatchObject({
      scoredCount: 2,
      minimumRatedCount: 3,
      enoughRatedData: false,
      top10: [],
      bottom10: []
    });
  });

  it("returns top and bottom lists when enough ratings exist", () => {
    const ranking = buildLibraryRanking([card("a", 9), card("b", 6), card("c", 8)]);

    expect(ranking.enoughRatedData).toBe(true);
    expect(ranking.top10.map((item) => item.id)).toEqual(["a", "c", "b"]);
    expect(ranking.bottom10.map((item) => item.id)).toEqual(["b", "c", "a"]);
  });

  it("does not mutate the incoming card order", () => {
    const cards = [card("a", 9), card("b", 6), card("c", 8)];

    buildLibraryRanking(cards);

    expect(cards.map((item) => item.id)).toEqual(["a", "b", "c"]);
  });
});
