import Link from "next/link";
import { AlbumFolderCreatePanel } from "@/app/album/AlbumWriteForms";
import { AlbumCollectionCard } from "@/components/album/AlbumGallery";
import { EmptyState } from "@/components/album/EmptyState";
import { FabMenu } from "@/components/album/FabMenu";
import { SelectableAlbumCollectionGrid } from "@/components/album/SelectableAlbumCollectionGrid";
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

      <section id="album-source-guide" className="grid gap-5 border-b border-white/8 pb-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-2">
          <h2 className="text-xl font-semibold tracking-tight text-white">素材从记录里来</h2>
          <p className="max-w-2xl text-sm leading-7 text-slate-400">
            Detail 感想、Circle 图片动态和 Mine 展示图上传后会自动进入 Album。这里先负责查看、归档、回收和复用，不把没有文件上传链路的入口伪装成上传完成态。
          </p>
        </div>
        <AlbumFolderCreatePanel />
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-white">置顶相册</h2>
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
        </div>
        {vm.customCollections.length > 0 ? (
          <SelectableAlbumCollectionGrid
            collections={vm.customCollections.map((collection) => ({
              ...collection,
              id: collection.href.split("/").pop() ?? collection.href
            }))}
            returnPath="/album"
          />
        ) : (
          <EmptyState message="还没有自定义相册" />
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold tracking-tight text-white">其他入口</h2>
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
