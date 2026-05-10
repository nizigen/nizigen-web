"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { CircleFormState, submitCreateCirclePostAction, submitDeleteCirclePostAction } from "@/app/circle/actions";

const initialState: CircleFormState = {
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

export function CircleCreateForm() {
  const [state, action] = useActionState(submitCreateCirclePostAction, initialState);
  return (
    <form action={action} className="mt-3 space-y-2">
      <label htmlFor="circle-content" className="text-xs">content</label>
      <input id="circle-content" name="contentText" placeholder="输入帖子内容" className="focus-ring h-9 w-full rounded-lg border border-white/20 bg-white/8 px-3 text-sm text-slate-100" />
      <SubmitButton label="表单发布帖子" />
      {state.message ? <p className={`text-xs ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</p> : null}
    </form>
  );
}

export function CircleDeleteForm({ id }: { id: string }) {
  const [state, action] = useActionState(submitDeleteCirclePostAction, initialState);
  return (
    <form action={action} className="inline-flex items-center gap-1">
      <input type="hidden" name="id" value={id} />
      <SubmitButton label="表单删除" />
      {state.message ? <span className={`text-[11px] ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</span> : null}
    </form>
  );
}
