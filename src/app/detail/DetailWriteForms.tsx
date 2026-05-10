"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { DetailFormState, submitDetailMomentAction, submitDetailProgressAction, submitDetailRatingAction } from "@/app/detail/actions";
import { ModuleType } from "@/domain/entities/common";

const initialState: DetailFormState = {
  ok: false,
  message: ""
};

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="focus-ring btn-secondary px-3 py-1 text-xs disabled:opacity-60">
      {pending ? "提交中..." : label}
    </button>
  );
}

export function DetailWriteForms({
  module,
  id,
  status,
  current,
  total,
  unit,
  score
}: {
  module: ModuleType;
  id: string;
  status: string;
  current: number;
  total?: number;
  unit: string;
  score: number;
}) {
  const [progressState, progressAction] = useActionState(submitDetailProgressAction, initialState);
  const [ratingState, ratingAction] = useActionState(submitDetailRatingAction, initialState);
  const [momentState, momentAction] = useActionState(submitDetailMomentAction, initialState);

  return (
    <section className="surface-base rounded-card p-4 text-sm text-slate-600">
      <h3 className="font-semibold">写入表单（Phase 5.1）</h3>

      <form action={progressAction} className="mt-3 space-y-2">
        <input type="hidden" name="module" value={module} />
        <input type="hidden" name="id" value={id} />
        <label className="text-xs" htmlFor="progress-current">current</label>
        <input id="progress-current" name="current" type="number" min={0} defaultValue={current} className="focus-ring h-9 w-full rounded-lg border border-white/20 bg-white/8 px-3 text-sm text-slate-100" />
        <label className="text-xs" htmlFor="progress-total">total</label>
        <input id="progress-total" name="total" type="number" min={0} defaultValue={total ?? ""} className="focus-ring h-9 w-full rounded-lg border border-white/20 bg-white/8 px-3 text-sm text-slate-100" />
        <label className="text-xs" htmlFor="progress-unit">unit</label>
        <input id="progress-unit" name="unit" defaultValue={unit} className="focus-ring h-9 w-full rounded-lg border border-white/20 bg-white/8 px-3 text-sm text-slate-100" />
        <label className="text-xs" htmlFor="progress-status">status</label>
        <input id="progress-status" name="status" defaultValue={status} className="focus-ring h-9 w-full rounded-lg border border-white/20 bg-white/8 px-3 text-sm text-slate-100" />
        <SubmitButton label="保存 Progress" />
        {progressState.message ? <p className={`text-xs ${progressState.ok ? "text-emerald-300" : "text-rose-300"}`}>{progressState.message}</p> : null}
      </form>

      <form action={ratingAction} className="mt-4 space-y-2">
        <input type="hidden" name="module" value={module} />
        <input type="hidden" name="id" value={id} />
        <label className="text-xs" htmlFor="rating-score">score</label>
        <input id="rating-score" name="score" type="number" min={0} max={10} step={0.1} defaultValue={score} className="focus-ring h-9 w-full rounded-lg border border-white/20 bg-white/8 px-3 text-sm text-slate-100" />
        <SubmitButton label="保存 Rating" />
        {ratingState.message ? <p className={`text-xs ${ratingState.ok ? "text-emerald-300" : "text-rose-300"}`}>{ratingState.message}</p> : null}
      </form>

      <form action={momentAction} className="mt-4 space-y-2">
        <input type="hidden" name="module" value={module} />
        <input type="hidden" name="id" value={id} />
        <label className="text-xs" htmlFor="moment-content">content</label>
        <input id="moment-content" name="contentText" placeholder="输入 moment 文本" className="focus-ring h-9 w-full rounded-lg border border-white/20 bg-white/8 px-3 text-sm text-slate-100" />
        <SubmitButton label="保存 Moment" />
        {momentState.message ? <p className={`text-xs ${momentState.ok ? "text-emerald-300" : "text-rose-300"}`}>{momentState.message}</p> : null}
      </form>
    </section>
  );
}
