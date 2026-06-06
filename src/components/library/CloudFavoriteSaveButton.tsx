"use client";

import { useActionState, useEffect, useState } from "react";
import {
  removeSourceFavoriteAction,
  saveCloudFavoriteToLibraryAction,
  type LibraryActionState
} from "@/app/library/actions";
import { AutoDismissToast } from "@/components/ui/AutoDismissToast";
import { FaIcon } from "@/components/ui/FaIcon";
import { ModuleType } from "@/domain/entities/common";
import { DiscoverItem } from "@/modules/discover/core/types";
import { getSourceProgressSummaryFromMeta } from "@/modules/library/services/source-progress-summary";

export function CloudFavoriteSaveButton({ module, item }: { module: ModuleType; item: DiscoverItem }) {
  const [state, action, pending] = useActionState<LibraryActionState, FormData>(saveCloudFavoriteToLibraryAction, {
    ok: true,
    message: ""
  });
  const [toast, setToast] = useState<{ id: number; ok: boolean; message: string } | null>(null);
  const hasSourceProgress = Boolean(getSourceProgressSummaryFromMeta(item.meta));

  useEffect(() => {
    if (state.message) {
      setToast({ id: Date.now(), ok: state.ok, message: state.message });
    }
  }, [state]);

  return (
    <form action={action} className="mt-2 space-y-1">
      <input type="hidden" name="module" value={module} />
      <input type="hidden" name="source" value={item.source} />
      <input type="hidden" name="sourceItemId" value={item.sourceItemId} />
      <input type="hidden" name="title" value={item.title} />
      <input type="hidden" name="subtitle" value={item.subtitle ?? ""} />
      <input type="hidden" name="coverUrl" value={item.coverUrl ?? ""} />
      <input type="hidden" name="summary" value={item.summary ?? ""} />
      <input type="hidden" name="tags" value={(item.tags ?? []).join("\n")} />
      <input type="hidden" name="meta" value={JSON.stringify(item.meta ?? {})} />
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-8 w-full items-center justify-center gap-2 rounded-xl border border-sky-300/25 bg-sky-300/12 px-3 py-1.5 text-xs font-medium text-sky-100 transition hover:bg-sky-300/18 disabled:cursor-wait disabled:opacity-60"
      >
        <FaIcon name="file-import" className="h-3.5 w-3.5" />
        {pending ? "保存中" : hasSourceProgress ? "保存并同步进度" : "保存到本地"}
      </button>
      {toast ? (
        <AutoDismissToast
          key={toast.id}
          kind={toast.ok ? "success" : "error"}
          message={toast.message}
          onDismiss={() => setToast(null)}
        />
      ) : null}
    </form>
  );
}

export function SourceFavoriteRemoveButton({ module, item }: { module: ModuleType; item: DiscoverItem }) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState<LibraryActionState, FormData>(removeSourceFavoriteAction, {
    ok: true,
    message: ""
  });
  const [toast, setToast] = useState<{ id: number; ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (!state.message) {
      return;
    }
    setToast({ id: Date.now(), ok: state.ok, message: state.message });
    if (state.ok) {
      setConfirming(false);
    }
  }, [state]);

  return (
    <form action={action} className="mt-2 space-y-1">
      <input type="hidden" name="module" value={module} />
      <input type="hidden" name="source" value={item.source} />
      <input type="hidden" name="sourceItemId" value={item.sourceItemId} />
      <input type="hidden" name="title" value={item.title} />
      {confirming ? (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="inline-flex min-h-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/[0.08]"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex min-h-8 items-center justify-center gap-2 rounded-xl border border-rose-300/25 bg-rose-300/12 px-3 py-1.5 text-xs font-medium text-rose-100 transition hover:bg-rose-300/18 disabled:cursor-wait disabled:opacity-60"
          >
            <FaIcon name="xmark" className="h-3.5 w-3.5" />
            {pending ? "移除中" : "确认移除"}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="inline-flex min-h-8 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/[0.07]"
        >
          <FaIcon name="xmark" className="h-3.5 w-3.5" />
          从来源移除
        </button>
      )}
      {toast ? (
        <AutoDismissToast
          key={toast.id}
          kind={toast.ok ? "success" : "error"}
          message={toast.message}
          onDismiss={() => setToast(null)}
        />
      ) : null}
    </form>
  );
}
