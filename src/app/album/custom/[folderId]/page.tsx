import Link from "next/link";
import { EmptyState } from "@/components/album/EmptyState";
import { SelectableAlbumMasonry } from "@/components/album/SelectableAlbumMasonry";
import { fetchAlbumFolders } from "@/modules/album/api/album-api";
import { getAlbumCustomDetailVm } from "@/modules/album/services/album-service";

export default async function AlbumCustomFolderPage({
  params,
  searchParams
}: {
  params: Promise<{ folderId: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { folderId } = await params;
  const query = await searchParams;
  const page = parseInt(query.page ?? "1", 10) || 1;
  const vm = await getAlbumCustomDetailVm({ folderId, title: folderId, page });
  const folders = await fetchAlbumFolders().catch(() => []);
  const customFolders = folders
    .filter((entry) => entry.folderType === "custom" && entry.id !== folderId)
    .map((entry) => ({ id: entry.id, name: entry.name }));

  return (
    <div className="space-y-6 pb-8">
      <header className="space-y-3 pt-2">
        <h1 className="text-[64px] font-semibold leading-none tracking-tight text-white">{vm.title}</h1>
        <p className="text-2xl text-slate-400">{vm.dateRangeLabel}</p>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Link href="/album" className="focus-ring rounded-full border border-white/12 px-4 py-2 text-sm text-slate-200 transition hover:bg-white/[0.06]">返回相册</Link>
          <span className="rounded-full bg-white/[0.06] px-4 py-2 text-sm text-slate-300">{vm.meta.total} 项</span>
        </div>
      </div>
      {vm.items.length > 0 ? (
        <SelectableAlbumMasonry
          items={vm.items}
          returnPath={`/album/custom/${folderId}?page=${page}`}
          mode="active"
          customFolders={customFolders}
        />
      ) : (
        <EmptyState message="暂无内容" />
      )}
      {vm.meta.hasMore ? (
        <div className="flex justify-center">
          <Link
            href={`/album/custom/${folderId}?page=${page + 1}`}
            className="focus-ring rounded-full border border-white/12 px-6 py-3 text-sm text-slate-100 transition hover:bg-white/[0.06]"
          >
            加载更多 (第 {page + 1} 页)
          </Link>
        </div>
      ) : null}
    </div>
  );
}
