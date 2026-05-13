"use client";

import { useState, useTransition } from "react";

export function PurgeButton({
  assetId,
  onPurge
}: {
  assetId: string;
  onPurge: (id: string) => Promise<void>;
}) {
  const [confirm, setConfirm] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!confirm) {
    return (
      <button
        type="button"
        onClick={() => setConfirm(true)}
        className="rounded-full border border-rose-400/50 px-3 py-1.5 text-xs text-rose-300 transition hover:bg-rose-500/10"
      >
        永久删除
      </button>
    );
  }

  return (
    <span className="flex items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await onPurge(assetId);
            setConfirm(false);
          })
        }
        className="rounded-full border border-rose-700 px-3 py-1.5 text-xs font-semibold text-rose-500 transition hover:bg-rose-500/10 disabled:opacity-60"
      >
        {pending ? "删除中..." : "确认删除"}
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => setConfirm(false)}
        className="rounded-full border border-white/20 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/[0.06]"
      >
        取消
      </button>
    </span>
  );
}
