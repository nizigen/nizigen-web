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
          <span className="text-sm text-slate-400">{`现在一共收了 ${vm.totalAssets} 项素材`}</span>
        </div>
      </header>

      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-2xl bg-[#0b5f98] px-5 py-2.5 text-sm font-medium text-white">现在先看全部</span>
          <span className="rounded-2xl border border-white/18 px-5 py-2.5 text-sm text-slate-200">往下翻相册</span>
          <span className="rounded-2xl border border-white/18 px-5 py-2.5 text-sm text-slate-200">打开回收站</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="text-sm text-slate-500">先按相册入口看，再进单个相册往下翻。</span>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">先看最常用的</p>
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
          <span className="text-sm text-slate-500">按内容类型自动整理，方便从作品回头找图。</span>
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
          <span className="text-sm text-slate-500">你自己命名、自己整理的相册会放在这里。</span>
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
          <h2 className="text-xl font-semibold tracking-tight text-white">其他入口</h2>
          <span className="text-sm text-slate-500">不常用的入口先收在这里，避免打断主视线。</span>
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
