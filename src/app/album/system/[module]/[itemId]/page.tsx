import Link from "next/link";
import { notFound } from "next/navigation";
import { AlbumMasonry } from "@/components/album/AlbumGallery";
import { ModuleType } from "@/domain/entities/common";
import { getAlbumDetailVm } from "@/modules/album/services/album-service";

const moduleLabels: Record<ModuleType, string> = {
  anime: "动画",
  comic: "漫画",
  novel: "小说",
  game: "游戏",
  goods: "周边"
};

export default async function AlbumSystemFolderPage({
  params
}: {
  params: Promise<{ module: string; itemId: string }>;
}) {
  const { module, itemId } = await params;
  if (!Object.keys(moduleLabels).includes(module)) {
    notFound();
  }
  const vm = await getAlbumDetailVm({
    title: itemId === module ? moduleLabels[module as ModuleType] : itemId,
    subtitle: `系统相册 · ${module}`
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
          <Link href="/album?action=create-demo-asset" className="focus-ring rounded-full border border-white/12 px-4 py-2 text-sm text-slate-200 transition hover:bg-white/[0.06]">上传示例资产</Link>
          <Link href="/album?action=create-folder-demo" className="focus-ring rounded-full border border-white/12 px-4 py-2 text-sm text-slate-200 transition hover:bg-white/[0.06]">创建相册</Link>
        </div>
      </div>
      <AlbumMasonry items={vm.items} />
    </div>
  );
}
