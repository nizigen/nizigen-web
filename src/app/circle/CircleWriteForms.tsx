"use client";

import Link from "next/link";
import { useState } from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { CircleFormState, submitCreateCirclePostAction, submitDeleteCirclePostAction } from "@/app/circle/actions";
import { CircleAlbumPicker, CircleSelectedAsset } from "@/components/circle/CircleAlbumPicker";

const initialState: CircleFormState = {
  ok: false,
  message: ""
};

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="focus-ring btn-primary min-h-11 px-6 py-2 text-sm disabled:opacity-60">
      {pending ? "提交中..." : label}
    </button>
  );
}

function DeleteSubmitButton({ variant = "inline" }: { variant?: "inline" | "menu" }) {
  const { pending } = useFormStatus();
  if (variant === "menu") {
    return (
      <button
        type="submit"
        disabled={pending}
        className="focus-ring flex min-h-10 w-full cursor-pointer items-center rounded-[14px] px-3 py-2 text-left text-sm text-rose-200 transition-colors duration-200 hover:bg-rose-500/12 disabled:opacity-60"
      >
        {pending ? "删除中..." : "删除动态"}
      </button>
    );
  }

  return (
    <button
      type="submit"
      disabled={pending}
      className="focus-ring min-h-11 rounded-full border border-rose-300/50 bg-rose-500/10 px-4 py-2 text-xs text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-60"
    >
      {pending ? "提交中..." : "表单删除"}
    </button>
  );
}

export function CircleCreateForm({
  onCancel
}: {
  onCancel?: () => void;
}) {
  const [state, action] = useActionState(submitCreateCirclePostAction, initialState);
  const [selectedAssets, setSelectedAssets] = useState<CircleSelectedAsset[]>([]);

  return (
    <form action={action} className="space-y-5">
      <div className="space-y-2">
        <label htmlFor="circle-content" className="text-sm font-medium text-slate-100">
          这一刻的想法
        </label>
        <p className="text-xs leading-5 text-slate-400">目前支持真实文字发帖；图片素材仍通过相册链路管理，更符合现在的后端能力。</p>
      </div>

      <textarea
        id="circle-content"
        name="contentText"
        aria-label="content"
        placeholder="这一刻在想什么？写下来留给未来的自己。"
        rows={5}
        className="focus-ring w-full rounded-[26px] border border-white/12 bg-white/[0.03] px-4 py-4 text-base leading-7 text-slate-100 placeholder:text-slate-500"
      />

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-slate-100">图片</p>
          <Link href="/album" className="focus-ring text-xs text-sky-200 transition-colors duration-200 hover:text-sky-100">
            打开完整相册
          </Link>
        </div>
        <CircleAlbumPicker selectedAssets={selectedAssets} onChange={setSelectedAssets} />
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {onCancel ? (
          <button type="button" onClick={onCancel} className="focus-ring btn-secondary min-h-11 px-6 py-2 text-sm">
            取消
          </button>
        ) : null}
        <SubmitButton label="发布" />
      </div>

      {state.message ? <p className={`text-sm ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</p> : null}
    </form>
  );
}

export function CircleDeleteForm({
  id,
  variant = "inline"
}: {
  id: string;
  variant?: "inline" | "menu";
}) {
  const [state, action] = useActionState(submitDeleteCirclePostAction, initialState);
  return (
    <form action={action} className={variant === "menu" ? "w-full" : "inline-flex items-center gap-1"}>
      <input type="hidden" name="id" value={id} />
      <DeleteSubmitButton variant={variant} />
      {variant === "inline" && state.message ? <span className={`text-[11px] ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</span> : null}
    </form>
  );
}
