export const CAREER_SCORE_DIMENSIONS = [
  { key: "story", label: "剧情" },
  { key: "character", label: "角色" },
  { key: "craft", label: "表现" },
  { key: "soundMood", label: "音乐或氛围" },
  { key: "personalAffinity", label: "个人喜爱度" }
] as const;

export type CareerScoreDimensionKey = (typeof CAREER_SCORE_DIMENSIONS)[number]["key"];

export type CareerScoreInput = {
  legacyScore?: number | null;
  dimensions?: Partial<Record<CareerScoreDimensionKey, number | null>>;
};

export type CareerScoreDimensionVm = {
  key: CareerScoreDimensionKey;
  label: string;
  score: number | null;
};

export type CareerScoreVm = {
  totalScore: number | null;
  source: "dimension_average" | "legacy_score" | "empty";
  completedDimensionCount: number;
  dimensions: CareerScoreDimensionVm[];
};

function normalizeScore(score: number | null | undefined): number | null {
  if (typeof score !== "number" || !Number.isFinite(score)) {
    return null;
  }
  return Math.min(10, Math.max(0, Number(score.toFixed(1))));
}

function averageScores(scores: number[]): number | null {
  if (scores.length === 0) {
    return null;
  }
  const total = scores.reduce((sum, score) => sum + score, 0);
  return normalizeScore(total / scores.length);
}

export function buildCareerScore(input: CareerScoreInput): CareerScoreVm {
  const dimensions = CAREER_SCORE_DIMENSIONS.map((dimension) => ({
    ...dimension,
    score: normalizeScore(input.dimensions?.[dimension.key])
  }));
  const filledScores = dimensions
    .map((dimension) => dimension.score)
    .filter((score): score is number => typeof score === "number");
  const dimensionAverage = averageScores(filledScores);
  const legacyScore = normalizeScore(input.legacyScore);

  return {
    totalScore: dimensionAverage ?? legacyScore,
    source: dimensionAverage !== null ? "dimension_average" : legacyScore !== null ? "legacy_score" : "empty",
    completedDimensionCount: filledScores.length,
    dimensions
  };
}
