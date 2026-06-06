"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { enqueueWholeComicAction } from "@/app/library/[category]/downloads/actions";
import { AutoDismissToast } from "@/components/ui/AutoDismissToast";
import { FaIcon } from "@/components/ui/FaIcon";

type ToastState = { kind: "success" | "error"; message: string };

export function ComicDownloadButton({ itemId }: { itemId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [toast, setToast] = useState<ToastState | null>(null);

  function onDownload() {
    startTransition(async () => {
      const result = await enqueueWholeComicAction(itemId);
      setToast({ kind: result.ok ? "success" : "error", message: result.message ?? "" });
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onDownload}
        disabled={pending}
        className="focus-ring inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-white px-4 text-sm font-medium text-slate-950 transition hover:bg-slate-200 active:scale-[0.98] disabled:opacity-50"
      >
        <FaIcon name="download" className="h-4 w-4" />
        {pending ? "正在加入…" : "下载整本"}
      </button>
      <Link
        href="/library/comic/downloads"
        className="focus-ring btn-secondary inline-flex min-h-10 items-center px-3 text-sm"
      >
        下载管理
      </Link>
      {toast ? <AutoDismissToast kind={toast.kind} message={toast.message} onDismiss={() => setToast(null)} /> : null}
    </div>
  );
}
