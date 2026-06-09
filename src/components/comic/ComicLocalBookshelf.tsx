"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteLocalComicAction } from "@/app/library/[category]/downloads/actions";
import { AutoDismissToast } from "@/components/ui/AutoDismissToast";
import { FaIcon } from "@/components/ui/FaIcon";
import type { ComicLocalComicApi } from "@/modules/comic/api/comic-api";
import { buildLocalReaderHref } from "@/modules/comic/reader/reader-preferences";

type ConfirmState = { itemId: string; title: string; cascade: boolean };
type ToastState = { kind: "success" | "error"; message: string };

function CoverThumb({ title, coverUrl }: { title: string | null; coverUrl: string | null }) {
  if (coverUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={coverUrl} alt={title ?? "封面"} loading="lazy" className="h-full w-full object-cover" />
    );
  }
  return (
    <div className="flex h-full w-full items-center justify-center bg-white/5 text-lg text-slate-400">
      {(title ?? "?").slice(0, 1)}
    </div>
  );
}

export function ComicLocalBookshelf({ items }: { items: ComicLocalComicApi[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [toast, setToast] = useState<ToastState | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);

  function runDelete() {
    if (!confirm) {
      return;
    }
    const { itemId, cascade } = confirm;
    startTransition(async () => {
      const result = await deleteLocalComicAction(itemId, cascade);
      setToast({ kind: result.ok ? "success" : "error", message: result.message ?? "" });
      setConfirm(null);
      router.refresh();
    });
  }

  if (items.length === 0) {
    return (
      <div className="surface-soft rounded-card p-8 text-center">
        <FaIcon name="book" className="mx-auto h-6 w-6 text-slate-500" />
        <p className="mt-3 text-sm text-slate-300">还没有下载的漫画</p>
        <p className="mt-1 text-xs text-slate-500">下载完成的章节会出现在这里，离线也能看。</p>
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {items.map((item) => (
          <div key={item.itemId} className="space-y-2">
            <Link
              href={item.chapterIds[0] ? buildLocalReaderHref({ itemId: item.itemId, chapterId: item.chapterIds[0] }) : `/detail/comic/${item.itemId}`}
              className="focus-ring block aspect-[3/4] overflow-hidden rounded-card"
            >
              <CoverThumb title={item.title} coverUrl={item.coverUrl} />
            </Link>
            <p className="truncate text-sm text-slate-100">{item.title ?? "未命名作品"}</p>
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white/5 px-2 py-0.5 text-xs" style={{ color: "var(--acgn-mint)" }}>
                已下载 {item.chapterCount} 章
              </span>
              <span className="flex items-center gap-1">
                {item.chapterIds[0] ? (
                  <Link
                    href={buildLocalReaderHref({ itemId: item.itemId, chapterId: item.chapterIds[0] })}
                    className="focus-ring inline-flex h-8 items-center gap-1 rounded-full px-2 text-xs text-sky-200 transition hover:bg-white/10"
                  >
                    <FaIcon name="book" className="h-3.5 w-3.5" />
                    离线阅读
                  </Link>
                ) : null}
                <button
                  type="button"
                  title="删除本地"
                  aria-label="删除本地"
                  onClick={() => setConfirm({ itemId: item.itemId, title: item.title ?? "未命名作品", cascade: false })}
                  className="focus-ring inline-flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-white/10 active:scale-[0.96]"
                  style={{ color: "var(--acgn-danger)" }}
                >
                  <FaIcon name="trash" className="h-4 w-4" />
                </button>
              </span>
            </div>
          </div>
        ))}
      </div>

      {confirm ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="surface-base w-full max-w-sm space-y-4 rounded-card p-5">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-100">删除本地下载</h2>
              <p className="text-sm text-slate-400">将删除「{confirm.title}」已下载的章节页面，释放本地空间。</p>
            </div>
            <label className="flex items-start gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={confirm.cascade}
                onChange={(event) => setConfirm({ ...confirm, cascade: event.target.checked })}
                className="mt-1"
              />
              <span>
                同时移除收藏和阅读历史
                <span className="mt-0.5 block text-xs text-slate-500">默认只删本地文件，保留收藏与阅读进度。</span>
              </span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirm(null)}
                disabled={pending}
                className="focus-ring btn-secondary px-3 py-1.5 text-sm disabled:opacity-50"
              >
                取消
              </button>
              <button
                type="button"
                onClick={runDelete}
                disabled={pending}
                className="focus-ring inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium text-[#06121f] disabled:opacity-50"
                style={{ backgroundColor: "var(--acgn-danger)" }}
              >
                <FaIcon name="trash" className="h-3.5 w-3.5" />
                删除
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {toast ? <AutoDismissToast kind={toast.kind} message={toast.message} onDismiss={() => setToast(null)} /> : null}
    </div>
  );
}
