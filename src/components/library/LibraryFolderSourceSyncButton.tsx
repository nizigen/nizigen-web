"use client";

import { useActionState } from "react";
import { syncBoundSourceFolderAction, type LibraryActionState } from "@/app/library/actions";
import { AutoDismissToast } from "@/components/ui/AutoDismissToast";
import { FaIcon } from "@/components/ui/FaIcon";
import { ModuleType } from "@/domain/entities/common";

type SourceSync = {
  source: string;
  sourceFolderId: string;
  sourceFolderName: string | null;
  pageLimit: number;
  boundAt: string;
  lastSyncedAt: string | null;
  syncHistory?: Array<{
    syncedAt: string;
    createdCount: number;
    existingCount: number;
    failedCount: number;
    progressSyncedCount: number;
    itemCount: number;
  }>;
};

const sourceLabels: Record<string, string> = {
  "copy-manga": "拷贝漫画",
  baozi: "包子漫画",
  ehentai: "E-Hentai",
  jm: "JM",
  mangadex: "MangaDex",
  nhentai: "nHentai",
  picacg: "Picacg"
};

function formatLastSyncedAt(value: string | null): string {
  if (!value) {
    return "还没有同步过";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "上次同步时间未知";
  }
  const pad = (input: number) => String(input).padStart(2, "0");
  return `上次同步：${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "时间未知";
  }
  const pad = (input: number) => String(input).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function LibraryFolderSourceSyncButton({
  module,
  folderId,
  sourceSync
}: {
  module: ModuleType;
  folderId: string;
  sourceSync: SourceSync;
}) {
  const [state, action, pending] = useActionState<LibraryActionState, FormData>(syncBoundSourceFolderAction, {
    ok: true,
    message: ""
  });
  const folderName = sourceSync.sourceFolderName || sourceSync.sourceFolderId;
  const sourceLabel = sourceLabels[sourceSync.source] ?? sourceSync.source;
  const latestHistory = sourceSync.syncHistory?.[0];

  return (
    <form action={action} className="rounded-2xl border border-cyan-200/15 bg-cyan-200/[0.06] p-3">
      <input type="hidden" name="module" value={module} />
      <input type="hidden" name="folderId" value={folderId} />
      <input type="hidden" name="source" value={sourceSync.source} />
      <input type="hidden" name="sourceFolderId" value={sourceSync.sourceFolderId} />
      <input type="hidden" name="sourceFolderName" value={folderName} />
      <input type="hidden" name="pageLimit" value={sourceSync.pageLimit} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-cyan-100">已绑定来源目录</p>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            {sourceLabel} / {folderName}，同步最近 {sourceSync.pageLimit} 页。
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-500">{formatLastSyncedAt(sourceSync.lastSyncedAt)}</p>
        </div>
        <button
          type="submit"
          disabled={pending}
          className="focus-ring inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-cyan-200 px-4 text-sm font-medium text-[#06121f] transition hover:bg-cyan-100 disabled:cursor-wait disabled:opacity-60"
        >
          <FaIcon name="file-import" className="h-3.5 w-3.5" />
          {pending ? "同步中" : "同步来源目录"}
        </button>
      </div>
      {state.message ? (
        <AutoDismissToast
          kind={state.ok ? "success" : "error"}
          message={state.message}
        />
      ) : null}
      {latestHistory ? (
        <div className="mt-3 grid gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs leading-5 text-slate-300 sm:grid-cols-[1.2fr_1fr]">
          <p className="text-slate-400">最近同步：{formatDateTime(latestHistory.syncedAt)}</p>
          <p className="text-slate-300">
            新增 {latestHistory.createdCount} 项 · 已存在 {latestHistory.existingCount} 项 · 失败 {latestHistory.failedCount} 项 · 进度 {latestHistory.progressSyncedCount} 项
          </p>
        </div>
      ) : null}
      {state.details && state.details.length > 0 ? (
        <div className="mt-3 rounded-xl border border-amber-300/20 bg-amber-300/[0.06] p-3">
          <p className="text-xs font-medium text-amber-100">这几项没有同步成功</p>
          <ul className="mt-2 space-y-1 text-xs leading-5 text-amber-100/80">
            {state.details.map((detail) => (
              <li key={detail}>{detail}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </form>
  );
}
