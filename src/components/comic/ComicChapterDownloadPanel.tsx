"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { enqueueDownloadAction } from "@/app/library/[category]/downloads/actions";
import { AutoDismissToast } from "@/components/ui/AutoDismissToast";
import { FaIcon } from "@/components/ui/FaIcon";
import type { DownloadableChapterOption } from "@/modules/comic/download/chapter-selection";

type ToastState = { kind: "success" | "error"; message: string };

export function ComicChapterDownloadPanel({
  itemId,
  chapters
}: {
  itemId: string;
  chapters: DownloadableChapterOption[];
}) {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const [toast, setToast] = useState<ToastState | null>(null);

  if (chapters.length === 0) {
    return null;
  }

  const allSelected = selectedIds.length === chapters.length;

  function toggleChapter(id: string) {
    setSelectedIds((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));
  }

  function toggleAll() {
    setSelectedIds(allSelected ? [] : chapters.map((chapter) => chapter.id));
  }

  function submitSelection() {
    startTransition(async () => {
      const result = await enqueueDownloadAction(itemId, selectedIds);
      setToast({ kind: result.ok ? "success" : "error", message: result.message ?? "" });
      if (result.ok) {
        setSelectedIds([]);
      }
      router.refresh();
    });
  }

  return (
    <details className="rounded-2xl border border-white/10 bg-white/[0.035] p-3">
      <summary className="focus-ring flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-1 text-sm text-slate-100 [&::-webkit-details-marker]:hidden">
        <span className="inline-flex min-w-0 items-center gap-2 font-medium">
          <FaIcon name="square-check" className="h-4 w-4 text-sky-300" />
          <span>选择章节下载</span>
        </span>
        <span className="shrink-0 text-xs text-slate-500">可选 {chapters.length} 章</span>
      </summary>
      <div className="mt-3 space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-400">{selectedIds.length > 0 ? `已选择 ${selectedIds.length} 章` : "未选择章节"}</p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleAll}
              className="focus-ring inline-flex min-h-9 items-center justify-center gap-2 rounded-full bg-white/[0.07] px-3 text-xs font-medium text-slate-100 transition hover:bg-white/[0.12]"
            >
              <FaIcon name={allSelected ? "xmark" : "check"} className="h-3.5 w-3.5" />
              {allSelected ? "清空" : "全选"}
            </button>
            {selectedIds.length > 0 && !allSelected ? (
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="focus-ring inline-flex min-h-9 items-center justify-center rounded-full bg-white/[0.04] px-3 text-xs font-medium text-slate-300 transition hover:bg-white/[0.09]"
              >
                清空
              </button>
            ) : null}
            <button
              type="button"
              onClick={submitSelection}
              disabled={pending || selectedIds.length === 0}
              className="focus-ring inline-flex min-h-9 items-center justify-center gap-2 rounded-full bg-sky-300 px-3 text-xs font-semibold text-[#06121f] transition hover:bg-sky-200 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <FaIcon name="download" className="h-3.5 w-3.5" />
              {pending ? "加入中…" : "加入下载队列"}
            </button>
          </div>
        </div>
        <div className="max-h-56 overflow-y-auto pr-1 [scrollbar-color:rgba(210,214,224,0.44)_rgba(255,255,255,0.08)] [scrollbar-width:thin]">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {chapters.map((chapter) => {
              const selected = selectedIds.includes(chapter.id);
              return (
                <label
                  key={chapter.id}
                  className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border px-3 text-xs transition ${
                    selected ? "border-sky-300/60 bg-sky-300/15 text-sky-50" : "border-white/8 bg-black/10 text-slate-200 hover:bg-white/[0.06]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggleChapter(chapter.id)}
                    className="h-4 w-4 rounded border-white/20 bg-slate-900 text-sky-300"
                  />
                  <span className="min-w-0 truncate">{chapter.label}</span>
                </label>
              );
            })}
          </div>
        </div>
      </div>
      {toast ? <AutoDismissToast kind={toast.kind} message={toast.message} onDismiss={() => setToast(null)} /> : null}
    </details>
  );
}
