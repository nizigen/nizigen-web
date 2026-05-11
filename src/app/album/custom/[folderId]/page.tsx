import Link from "next/link";
import { AlbumMasonry } from "@/components/album/AlbumGallery";
import { getAlbumDetailVm } from "@/modules/album/services/album-service";

export default async function AlbumCustomFolderPage({ params }: { params: Promise<{ folderId: string }> }) {
  const { folderId } = await params;
  const vm = await getAlbumDetailVm({
    title: folderId,
    subtitle: "自定义相册"
  });

  return (
    <div className="space-y-6 pb-8">
      <header className="space-y-3 pt-2">
        <h1 className="text-[64px] font-semibold leading-none tracking-tight text-white">{vm.title}</h1>
        <p className="text-2xl text-slate-400">{vm.dateRangeLabel}</p>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Link href="/album" className="focus-ring rounded-full border border-white/12 px-4 py-2 text-sm text-slate-200 transition hover:bg-white/[0.06]">返回相册</Link>
          <span className="rounded-full bg-white/[0.06] px-4 py-2 text-sm text-slate-300">{vm.items.length} 项</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {vm.items[0]?.id ? (
            <Link href={`/album?action=create-reference-demo&id=${vm.items[0].id}`} className="focus-ring rounded-full border border-white/12 px-4 py-2 text-sm text-slate-200 transition hover:bg-white/[0.06]">创建引用</Link>
          ) : null}
          <Link href="/album?action=create-folder-demo" className="focus-ring rounded-full border border-white/12 px-4 py-2 text-sm text-slate-200 transition hover:bg-white/[0.06]">创建相册</Link>
        </div>
      </div>
      <AlbumMasonry items={vm.items} />
    </div>
  );
}
