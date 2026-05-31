"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { submitDetailRatingAction, type DetailFormState } from "@/app/detail/actions";
import { ModuleType } from "@/domain/entities/common";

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
  const [hydrated, setHydrated] = useState(false);
  const [state, action] = useActionState(submitDetailRatingAction, initialState);
  const sliderValue = useMemo(() => {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 7.5;
  }, [value]);

  useEffect(() => {
    setHydrated(true);
  }, []);

  return (
    <form action={action} className="space-y-3" data-hydrated={hydrated ? "true" : "false"} data-testid="detail-rating-editor">
      <input type="hidden" name="module" value={module} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="expectedUpdatedAt" value={expectedUpdatedAt ?? ""} />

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

      <div className="flex flex-wrap items-center gap-3">
        <input
          aria-label="score"
          name="score"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="focus-ring h-11 min-w-[160px] flex-1 rounded-full border border-white/10 bg-[#111827] px-4 text-base text-slate-100 outline-none transition hover:border-white/18"
        />
        <button type="submit" className="focus-ring inline-flex items-center gap-2 rounded-full bg-sky-400 px-4 py-2 text-sm font-medium text-slate-950">
          <SaveIcon />
          保存评分
        </button>
      </div>

      {state.message ? <p className={`text-sm ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</p> : null}
    </form>
  );
}
