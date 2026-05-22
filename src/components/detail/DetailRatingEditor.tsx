"use client";

import { useActionState, useMemo, useState } from "react";
import { submitDetailRatingAction, type DetailFormState } from "@/app/detail/actions";
import { ModuleType } from "@/domain/entities/common";

const initialState: DetailFormState = {
  ok: false,
  message: ""
};

export function DetailRatingEditor({
  module,
  id,
  score,
  expectedUpdatedAt
}: {
  module: ModuleType;
  id: string;
  score?: number;
  expectedUpdatedAt?: string | null;
}) {
  const [value, setValue] = useState(typeof score === "number" ? score.toFixed(1) : "7.5");
  const [state, action] = useActionState(submitDetailRatingAction, initialState);
  const sliderValue = useMemo(() => {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 7.5;
  }, [value]);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="module" value={module} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="expectedUpdatedAt" value={expectedUpdatedAt ?? ""} />
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm text-slate-300">
          <span>我的评分</span>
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
      </div>
      <label className="block">
        <span className="text-sm text-slate-300">精确分数</span>
        <input
          aria-label="score"
          name="score"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="focus-ring mt-2 h-11 w-full rounded-full bg-white/[0.06] px-4 text-base text-slate-100 outline-none"
        />
      </label>
      <div className="flex items-center gap-3">
        <button type="submit" className="focus-ring rounded-full bg-sky-400 px-4 py-2 text-sm font-medium text-slate-950">
          保存评分
        </button>
        {state.message ? <p className={`text-sm ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</p> : null}
      </div>
    </form>
  );
}
