"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { submitDetailRatingAction, type DetailFormState } from "@/app/detail/actions";
import { ModuleType } from "@/domain/entities/common";
import {
  buildCareerScore,
  CAREER_SCORE_DIMENSIONS,
  type CareerScoreDimensionKey
} from "@/modules/detail/shared/services/career-score";

const initialState: DetailFormState = {
  ok: false,
  message: ""
};

function SaveIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path
        d="M5 5.75A1.75 1.75 0 0 1 6.75 4h8.88c.46 0 .9.18 1.23.51l2.63 2.63c.33.33.51.77.51 1.23v8.88A1.75 1.75 0 0 1 18.25 19H6.75A1.75 1.75 0 0 1 5 17.25V5.75Zm3.5 0v4h7v-4"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

type DimensionValues = Record<CareerScoreDimensionKey, string>;

function toInitialDimensionValues(dimensions?: Partial<Record<CareerScoreDimensionKey, number | null>>): DimensionValues {
  return Object.fromEntries(
    CAREER_SCORE_DIMENSIONS.map((dimension) => {
      const score = dimensions?.[dimension.key];
      return [dimension.key, typeof score === "number" ? score.toFixed(1) : ""];
    })
  ) as DimensionValues;
}

function toDimensionPayload(values: DimensionValues): Partial<Record<CareerScoreDimensionKey, number | null>> {
  return Object.fromEntries(
    CAREER_SCORE_DIMENSIONS.map((dimension) => {
      const parsed = Number.parseFloat(values[dimension.key]);
      return [dimension.key, Number.isFinite(parsed) ? parsed : null];
    }).filter(([, score]) => typeof score === "number")
  ) as Partial<Record<CareerScoreDimensionKey, number | null>>;
}

export function DetailRatingEditor({
  module,
  id,
  score,
  dimensions,
  expectedUpdatedAt
}: {
  module: ModuleType;
  id: string;
  score?: number;
  dimensions?: Partial<Record<CareerScoreDimensionKey, number | null>>;
  expectedUpdatedAt?: string | null;
}) {
  const initialScore = buildCareerScore({ legacyScore: score, dimensions }).totalScore ?? 7.5;
  const [value, setValue] = useState(initialScore.toFixed(1));
  const [dimensionValues, setDimensionValues] = useState<DimensionValues>(() => toInitialDimensionValues(dimensions));
  const [hydrated, setHydrated] = useState(false);
  const [state, action] = useActionState(submitDetailRatingAction, initialState);
  const dimensionPayload = useMemo(() => toDimensionPayload(dimensionValues), [dimensionValues]);
  const careerScore = useMemo(
    () =>
      buildCareerScore({
        legacyScore: Number.parseFloat(value),
        dimensions: dimensionPayload
      }),
    [dimensionPayload, value]
  );
  const sliderValue = useMemo(() => {
    return careerScore.totalScore ?? 7.5;
  }, [careerScore.totalScore]);
  const scoreSourceText = careerScore.source === "dimension_average" ? `维度平均 · 已填 ${careerScore.completedDimensionCount} 项` : "总分快速保存";

  useEffect(() => {
    setHydrated(true);
  }, []);

  return (
    <form action={action} className="space-y-3" data-hydrated={hydrated ? "true" : "false"} data-testid="detail-rating-editor">
      <input type="hidden" name="module" value={module} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="expectedUpdatedAt" value={expectedUpdatedAt ?? ""} />
      <input type="hidden" name="scoreDimensions" value={JSON.stringify(dimensionPayload)} />

      <div className="flex items-center justify-between text-sm text-slate-300">
        <span>{scoreSourceText}</span>
        <span className="text-base font-semibold text-amber-300">{sliderValue.toFixed(1)}</span>
      </div>
      <input
        type="range"
        min="0"
        max="10"
        step="0.1"
        value={sliderValue}
        onChange={(event) => setValue(event.target.value)}
        className="w-full accent-sky-400"
      />

      <div className="flex flex-wrap items-center gap-3">
        <input
          aria-label="score"
          name="score"
          value={sliderValue.toFixed(1)}
          onChange={(event) => setValue(event.target.value)}
          className="focus-ring h-11 min-w-[160px] flex-1 rounded-full border border-white/10 bg-[#111827] px-4 text-base text-slate-100 outline-none transition hover:border-white/18"
        />
        <button type="submit" className="focus-ring inline-flex items-center gap-2 rounded-full bg-sky-400 px-4 py-2 text-sm font-medium text-[#06121f]">
          <SaveIcon />
          保存评分
        </button>
      </div>

      <details className="rounded-2xl bg-white/[0.03] p-3">
        <summary className="cursor-pointer text-sm font-medium text-slate-200">填写维度分</summary>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {CAREER_SCORE_DIMENSIONS.map((dimension) => (
            <label key={dimension.key} className="block text-xs text-slate-400">
              <span>{dimension.label}</span>
              <input
                aria-label={`${dimension.label}维度评分`}
                inputMode="decimal"
                value={dimensionValues[dimension.key]}
                onChange={(event) =>
                  setDimensionValues((current) => ({
                    ...current,
                    [dimension.key]: event.target.value
                  }))
                }
                placeholder="0-10"
                className="focus-ring mt-1 h-10 w-full rounded-xl border border-white/10 bg-[#111827] px-3 text-sm text-slate-100 outline-none transition hover:border-white/18"
              />
            </label>
          ))}
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500">填写维度后，总分按已填写维度平均；只想快速打分时，保持这里为空即可。</p>
      </details>

      {state.message ? <p className={`text-sm ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</p> : null}
    </form>
  );
}
