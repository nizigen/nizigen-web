import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { getAlbumAssets } from "@/modules/album/services/album-service";

export default function AlbumPage() {
  const assets = getAlbumAssets();

  return (
    <div className="space-y-5">
      <PageHeader title="相册" subtitle="资产总览（去重 + 引用）" />

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {assets.map((asset) => (
          <article key={asset.id} className="rounded-card border border-slate-200 bg-white p-3">
            <img src={asset.url} alt={asset.title} className="h-36 w-full rounded-lg object-cover" />
            <h2 className="mt-2 text-sm font-semibold">{asset.title}</h2>
            <p className="mt-1 text-xs text-slate-600">hash: {asset.hash}</p>
            <p className="mt-1 text-xs text-slate-600">source: {asset.sourceType}</p>
            <p className="mt-1 text-xs text-slate-600">synced: {asset.synced ? "yes" : "no"}</p>
          </article>
        ))}
      </section>

      <section className="rounded-card border border-slate-200 bg-white p-4 text-sm text-slate-600">
        <p>系统文件夹与自定义文件夹入口：</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Link href="/album/system/anime/a1" className="focus-ring rounded-lg border border-slate-300 px-3 py-2 text-xs hover:bg-slate-100">系统文件夹示例</Link>
          <Link href="/album/custom/f1" className="focus-ring rounded-lg border border-slate-300 px-3 py-2 text-xs hover:bg-slate-100">自定义文件夹示例</Link>
          <Link href="/album/trash" className="focus-ring rounded-lg border border-slate-300 px-3 py-2 text-xs hover:bg-slate-100">回收站</Link>
        </div>
      </section>
    </div>
  );
}
