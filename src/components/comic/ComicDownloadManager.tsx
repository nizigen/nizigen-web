"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  cancelDownloadAction,
  moveDownloadToFrontAction,
  pauseDownloadAction,
  resumeDownloadAction,
  retryDownloadAction,
  type DownloadActionState
} from "@/app/library/[category]/downloads/actions";
import { FaIcon, type FaIconName } from "@/components/ui/FaIcon";
import { AutoDismissToast } from "@/components/ui/AutoDismissToast";
import type { ComicDownloadTaskApi } from "@/modules/comic/api/comic-api";
import { downloadRowVm, type DownloadAccent, type DownloadRowAction } from "@/modules/comic/download/download-view";

const ACCENT_COLOR: Record<DownloadAccent, string> = {
  slate: "#94a3b8",
  sky: "var(--acgn-sky)",
  lemon: "var(--acgn-lemon)",
  mint: "var(--acgn-mint)",
  danger: "var(--acgn-danger)"
};

const ACTION_META: Record<DownloadRowAction, { icon: FaIconName; label: string; run: (id: string) => Promise<DownloadActionState> }> = {
  pause: { icon: "pause", label: "暂停", run: pauseDownloadAction },
  resume: { icon: "play", label: "继续", run: resumeDownloadAction },
  moveToFront: { icon: "grip-lines", label: "移到最前", run: moveDownloadToFrontAction },
  retry: { icon: "arrows-rotate", label: "重试", run: retryDownloadAction },
  cancel: { icon: "xmark", label: "取消", run: cancelDownloadAction }
};

function DownloadRow({
  task,
  onAction,
  pending
}: {
  task: ComicDownloadTaskApi;
  onAction: (run: (id: string) => Promise<DownloadActionState>, id: string) => void;
  pending: boolean;
}) {
  const vm = downloadRowVm(task);
  const accent = ACCENT_COLOR[vm.accent];
  return (
    <div className={`flex items-center gap-3 py-3 transition-opacity ${pending ? "opacity-60" : ""}`}>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm text-slate-100">{task.chapterTitle ?? task.chapterId}</p>
          <span className="shrink-0 rounded-full bg-white/5 px-2 py-0.5 text-xs" style={{ color: accent }}>
            {vm.label}
          </span>
        </div>
        {vm.showProgress ? (
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none"
                style={{ width: `${Math.round(vm.progressRatio * 100)}%`, backgroundColor: accent }}
              />
            </div>
            <span className="shrink-0 text-xs text-slate-400">{vm.progressText}</span>
          </div>
        ) : task.status === "failed" && task.error ? (
          <p className="mt-1 text-xs" style={{ color: ACCENT_COLOR.danger }}>{task.error}</p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {vm.actions.map((action) => {
          const meta = ACTION_META[action];
          return (
            <button
              key={action}
              type="button"
              title={meta.label}
              aria-label={meta.label}
              disabled={pending}
              onClick={() => onAction(meta.run, task.id)}
              className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 active:scale-[0.96] disabled:opacity-50"
              style={action === "cancel" ? { color: ACCENT_COLOR.danger } : undefined}
            >
              <FaIcon name={meta.icon} className="h-4 w-4" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ComicDownloadManager({ tasks }: { tasks: ComicDownloadTaskApi[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [toast, setToast] = useState<string | null>(null);

  function onAction(run: (id: string) => Promise<DownloadActionState>, id: string) {
    startTransition(async () => {
      const result = await run(id);
      if (!result.ok && result.message) {
        setToast(result.message);
      }
      router.refresh();
    });
  }

  if (tasks.length === 0) {
    return (
      <div className="surface-soft rounded-card p-8 text-center">
        <FaIcon name="download" className="mx-auto h-6 w-6 text-slate-500" />
        <p className="mt-3 text-sm text-slate-300">还没有下载任务</p>
        <p className="mt-1 text-xs text-slate-500">在漫画详情里选择章节，加入下载队列。</p>
      </div>
    );
  }

  return (
    <div className="surface-base rounded-card px-4">
      <div className="divide-y divide-white/5">
        {tasks.map((task) => (
          <DownloadRow key={task.id} task={task} onAction={onAction} pending={pending} />
        ))}
      </div>
      {toast ? <AutoDismissToast kind="error" message={toast} onDismiss={() => setToast(null)} /> : null}
    </div>
  );
}
