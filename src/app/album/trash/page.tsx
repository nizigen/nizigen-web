import Link from "next/link";
import { EmptyState } from "@/components/album/EmptyState";
import { getAlbumTrashAssetsForPage } from "@/modules/album/services/album-service";
import { purgeAction, restoreAction } from "@/app/album/trash/actions";
import { PurgeButton } from "@/app/album/trash/PurgeButton";

export default async function AlbumTrashPage({
  searchParams
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const query = await searchParams;
  const page = parseInt(query.page ?? "1", 10) || 1;
  const { items, meta } = await getAlbumTrashAssetsForPage({ page, pageSize: 24 });

  return (
    <div className="space-y-6 pb-8">
      <header className="space-y-3 pt-2">
        <h1 className="text-[64px] font-semibold leading-none tracking-tight text-white">回收站</h1>
        <p className="text-2xl text-slate-400">恢复或永久删除已软删除素材</p>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Link href="/album" className="focus-ring rounded-full border border-white/12 px-4 py-2 text-sm text-slate-200 transition hover:bg-white/[0.06]">返回相册</Link>
          <span className="rounded-full bg-white/[0.06] px-4 py-2 text-sm text-slate-300">待恢复 {meta.total} 项</span>
        </div>
        <p className="text-sm text-slate-400">这里继续承接 `restore / purge` 相关 API 流程</p>
      </div>
      {items.length === 0 ? (
        <EmptyState message="回收站为空" />
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <article key={item.id} className="overflow-hidden rounded-2xl border border-white/8 bg-white/[0.03]">
              <div className="aspect-[4/5] bg-[#111318]">
                {item.url ? (
                  <img src={item.url} alt={item.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="h-full w-full bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.12),_transparent_55%),linear-gradient(180deg,#1b2130,#10141d)]" />
                )}
              </div>
              <div className="space-y-2 p-3">
                <p className="truncate text-sm text-slate-100">{item.title}</p>
                <div className="flex flex-wrap gap-2">
                  <form action={restoreAction}>
                    <input type="hidden" name="id" value={item.id} />
                    <button
                      type="submit"
                      className="rounded-full border border-emerald-300/40 px-3 py-1.5 text-xs text-emerald-300 transition hover:bg-emerald-500/10"
                    >
                      恢复
                    </button>
                  </form>
                  <PurgeButton assetId={item.id} onPurge={purgeAction} />
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
      {meta.hasMore ? (
        <div className="flex justify-center">
          <Link
            href={`/album/trash?page=${page + 1}`}
            className="focus-ring rounded-full border border-white/12 px-6 py-3 text-sm text-slate-100 transition hover:bg-white/[0.06]"
          >
            加载更多 (第 {page + 1} 页)
          </Link>
        </div>
      ) : null}
    </div>
  );
}
