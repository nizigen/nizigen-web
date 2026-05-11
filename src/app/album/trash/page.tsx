import Link from "next/link";
import { AlbumMasonry } from "@/components/album/AlbumGallery";
import { getAlbumTrashAssetsForPage } from "@/modules/album/services/album-service";

export default async function AlbumTrashPage() {
  const items = await getAlbumTrashAssetsForPage();

  return (
    <div className="space-y-6 pb-8">
      <header className="space-y-3 pt-2">
        <h1 className="text-[64px] font-semibold leading-none tracking-tight text-white">回收站</h1>
        <p className="text-2xl text-slate-400">恢复或永久删除已软删除素材</p>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Link href="/album" className="focus-ring rounded-full border border-white/12 px-4 py-2 text-sm text-slate-200 transition hover:bg-white/[0.06]">返回相册</Link>
          <span className="rounded-full bg-white/[0.06] px-4 py-2 text-sm text-slate-300">待恢复 {items.length} 项</span>
        </div>
        <p className="text-sm text-slate-400">这里继续承接 `restore / purge` 相关 API 流程</p>
      </div>
      <AlbumMasonry items={items} />
    </div>
  );
}
