"use client";

import Link from "next/link";

export function MineSharePreviewCard({ shareId }: { shareId: string }) {
  return (
    <section className="surface-base rounded-card p-4">
      <h3 className="text-sm font-semibold text-slate-300">Public Preview</h3>
      <p className="mt-2 text-xs text-slate-500">公开页会使用最新已保存的数据，不展示任何编辑控件。</p>
      <p className="mt-1 text-xs text-slate-500">shareId: {shareId}</p>
      <Link href="/mine/share" className="focus-ring btn-secondary mt-3 inline-block px-3 py-1 text-xs">
        预览公开视图
      </Link>
    </section>
  );
}
