import { describe, expect, it } from "vitest";
import { buildCareerScore } from "@/modules/detail/shared/services/career-score";

describe("detail career score", () => {
  it("keeps the old single score as the total when dimensions are empty", () => {
    const result = buildCareerScore({ legacyScore: 8.6 });

    expect(result).toMatchObject({
      totalScore: 8.6,
      source: "legacy_score",
      completedDimensionCount: 0
    });
  });

  it("uses completed dimensions for the total without requiring every dimension", () => {
    const result = buildCareerScore({
      legacyScore: 6,
      dimensions: {
        story: 8,
        character: 9,
        personalAffinity: 10
      }
    });

    expect(result.totalScore).toBe(9);
    expect(result.source).toBe("dimension_average");
    expect(result.completedDimensionCount).toBe(3);
    expect(result.dimensions.find((dimension) => dimension.key === "craft")?.score).toBeNull();
  });

  it("clamps invalid scores and does not mutate the input", () => {
    const dimensions = {
      story: 11,
      character: -1,
      craft: Number.NaN
    };

    const result = buildCareerScore({ legacyScore: 12, dimensions });

    expect(result.totalScore).toBe(5);
    expect(result.dimensions.map((dimension) => dimension.score)).toEqual([10, 0, null, null, null]);
    expect(dimensions).toEqual({ story: 11, character: -1, craft: Number.NaN });
  });
});
