import Link from "next/link";
import { AlbumCollectionCard } from "@/components/album/AlbumGallery";
import { EmptyState } from "@/components/album/EmptyState";
import { FabMenu } from "@/components/album/FabMenu";
import { getAlbumHomeVm } from "@/modules/album/services/album-service";

export default async function AlbumPage() {
  const vm = await getAlbumHomeVm();

  return (
    <div className="space-y-8 pb-10">
      <header className="border-b border-white/10 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[42px] font-semibold tracking-tight text-white">相册</h1>
          <span className="text-sm text-slate-400">{vm.totalAssets} 项</span>
        </div>
      </header>

      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-2xl bg-[#0b5f98] px-5 py-2.5 text-sm font-medium text-white">✓ 全部</span>
          <span className="rounded-2xl border border-white/18 px-5 py-2.5 text-sm text-slate-200">我的相册</span>
          <span className="rounded-2xl border border-white/18 px-5 py-2.5 text-sm text-slate-200">与我共享</span>
          <span className="rounded-2xl border border-white/18 px-4 py-2.5 text-lg text-slate-200">⌕</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="text-sm text-slate-500">共 {vm.totalAssets} 项</span>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">Albums</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">置顶相册</h2>
        </div>
        {vm.featuredCollections.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2">
            {vm.featuredCollections.map((collection) => (
              <AlbumCollectionCard key={collection.href} collection={collection} />
            ))}
          </div>
        ) : (
          <EmptyState message="暂无置顶相册" />
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold tracking-tight text-white">系统相册</h2>
          <span className="text-sm text-slate-500">自动创建为 anime / comic / novel / game / goods</span>
        </div>
        {vm.systemCollections.length > 0 ? (
          <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
            {vm.systemCollections.map((collection) => (
              <AlbumCollectionCard key={collection.href} collection={collection} />
            ))}
          </div>
        ) : (
          <EmptyState message="暂无系统相册数据" />
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold tracking-tight text-white">我的相册</h2>
          <span className="text-sm text-slate-500">自定义目录继续走现有 folders API</span>
        </div>
        {vm.customCollections.length > 0 ? (
          <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
            {vm.customCollections.map((collection) => (
              <AlbumCollectionCard key={collection.href} collection={collection} />
            ))}
          </div>
        ) : (
          <EmptyState message="还没有自定义相册" />
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold tracking-tight text-white">辅助入口</h2>
          <span className="text-sm text-slate-500">回收站与次级操作</span>
        </div>
        <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
          {vm.apiCollections.map((collection) => (
            <AlbumCollectionCard key={collection.href} collection={collection} />
          ))}
        </div>
      </section>
      <FabMenu />
    </div>
  );
}
