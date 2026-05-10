import Link from "next/link";
import { AlbumAssetForms, AlbumGlobalForms } from "@/app/album/AlbumWriteForms";
import { PageHeader } from "@/components/ui/PageHeader";
import { getAlbumAssetsForPage, runAlbumWriteAction } from "@/modules/album/services/album-service";

type SearchParams = Promise<{ action?: string; id?: string }>;

export default async function AlbumPage({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  const actionResult = await runAlbumWriteAction(query.action, query.id);
  const assets = await getAlbumAssetsForPage();

  return (
    <div className="space-y-5">
      <PageHeader title="相册" subtitle="资产总览（去重 + 引用）" />
      {actionResult ? <p className="surface-base rounded-card border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{actionResult.message}</p> : null}
      {actionResult?.references?.length ? (
        <section className="surface-base rounded-card border border-slate-200 p-3 text-xs text-slate-700">
          <h2 className="text-sm font-semibold text-slate-900">引用列表（{actionResult.references.length}）</h2>
          <ul className="mt-2 space-y-2">
            {actionResult.references.map((reference) => (
              <li key={reference.id} className="rounded-lg border border-slate-200 p-2">
                <p>ref: {reference.id}</p>
                <p>folder: {reference.folderName} ({reference.folderId})</p>
                <p>type: {reference.refType}</p>
                <p>
                  target: {reference.module}/{reference.itemId}
                </p>
                <p>created: {reference.createdAt}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {assets.map((asset) => (
          <article key={asset.id} className="surface-base rounded-card p-3">
            <img src={asset.url} alt={asset.title} className="h-36 w-full rounded-lg object-cover" />
            <h2 className="mt-2 text-sm font-semibold">{asset.title}</h2>
            <p className="mt-1 text-xs text-slate-600">hash: {asset.hash}</p>
            <p className="mt-1 text-xs text-slate-600">source: {asset.sourceType}</p>
            <p className="mt-1 text-xs text-slate-600">synced: {asset.synced ? "yes" : "no"}</p>
            <div className="mt-2 flex flex-wrap gap-1">
              <Link href={`/album?action=trash-asset&id=${asset.id}`} className="focus-ring btn-secondary px-2 py-1 text-xs">
                trash
              </Link>
              <Link href={`/album?action=restore-asset&id=${asset.id}`} className="focus-ring btn-secondary px-2 py-1 text-xs">
                restore
              </Link>
              <Link href={`/album?action=purge-asset&id=${asset.id}`} className="focus-ring rounded-full border border-rose-300 bg-rose-50/70 px-2 py-1 text-xs text-rose-700 hover:bg-rose-100">
                purge
              </Link>
              <Link href={`/album?action=create-reference-demo&id=${asset.id}`} className="focus-ring btn-secondary px-2 py-1 text-xs">
                ref+
              </Link>
              <Link href={`/album?action=verify-cleanup-demo&id=${asset.id}`} className="focus-ring btn-secondary px-2 py-1 text-xs">
                verify
              </Link>
              <Link href={`/album?action=show-references&id=${asset.id}`} className="focus-ring btn-secondary px-2 py-1 text-xs">
                refs
              </Link>
            </div>
            <AlbumAssetForms id={asset.id} />
          </article>
        ))}
      </section>

      <section className="surface-base rounded-card p-4 text-sm text-slate-600">
        <p>系统文件夹与自定义文件夹入口：</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Link href="/album?action=create-demo-asset" className="focus-ring btn-secondary px-3 py-2 text-xs">上传示例资产（POST）</Link>
          <Link href="/album?action=create-folder-demo" className="focus-ring btn-secondary px-3 py-2 text-xs">创建示例目录（POST）</Link>
        </div>
        <AlbumGlobalForms />
        <div className="mt-2 flex flex-wrap gap-2">
          <Link href="/album/system/anime/11111111-1111-4111-8111-111111111111" className="focus-ring btn-secondary px-3 py-2 text-xs">系统文件夹示例</Link>
          <Link href="/album/custom/11111111-1111-4111-8111-111111111114" className="focus-ring btn-secondary px-3 py-2 text-xs">自定义文件夹示例</Link>
          <Link href="/album/trash" className="focus-ring btn-secondary px-3 py-2 text-xs">回收站</Link>
        </div>
      </section>
    </div>
  );
}
