import Link from "next/link";

export function CircleEmptyState() {
  return (
    <section className="surface-base rounded-[28px] p-8 text-center">
      <p className="text-base font-semibold text-slate-100">还没有动态</p>
      <p className="mt-2 text-sm leading-6 text-slate-400">从上方发布入口开始记录第一条，或者先去相册整理素材，再回来发一条更完整的动态。</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <Link href="/album" className="focus-ring btn-secondary inline-flex min-h-11 items-center px-5 py-2 text-sm">
          去相册
        </Link>
      </div>
    </section>
  );
}
