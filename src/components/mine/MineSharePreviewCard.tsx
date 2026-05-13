"use client";

import Link from "next/link";

export function MineSharePreviewCard() {
  return (
    <section className="surface-base rounded-[30px] p-5 md:p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">公开预览</p>
          <h3 className="mt-2 text-xl font-semibold text-white">看看别人会看到什么</h3>
          <p className="mt-1 text-xs text-slate-500">先在这里确认哪些内容会真正公开，再决定要不要继续对外展示。</p>
        </div>
        <Link href="/mine/share" className="focus-ring btn-secondary inline-flex min-h-11 items-center px-4 py-2 text-sm">
          打开预览
        </Link>
      </div>
    </section>
  );
}
