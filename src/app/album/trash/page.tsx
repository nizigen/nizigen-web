import Link from "next/link";
import { EmptyState } from "@/components/album/EmptyState";
import { SelectableAlbumMasonry } from "@/components/album/SelectableAlbumMasonry";
import { getAlbumTrashAssetsForPage } from "@/modules/album/services/album-service";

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
        <p className="text-sm text-slate-400">这里和手机相册一样，先长按进入多选，再决定恢复还是彻底删掉。</p>
      </div>
      {items.length === 0 ? (
        <EmptyState message="回收站为空" />
      ) : (
        <SelectableAlbumMasonry items={items} returnPath={`/album/trash?page=${page}`} mode="trash" />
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
