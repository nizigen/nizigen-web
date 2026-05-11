import Link from "next/link";
import { AlbumGlobalForms } from "@/app/album/AlbumWriteForms";
import { AlbumCollectionCard } from "@/components/album/AlbumGallery";
import { getAlbumHomeVm, runAlbumWriteAction } from "@/modules/album/services/album-service";

type SearchParams = Promise<{ action?: string; id?: string }>;

export default async function AlbumPage({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  const actionResult = await runAlbumWriteAction(query.action, query.id);
  const vm = await getAlbumHomeVm();

  return (
    <div className="space-y-8 pb-10">
      <header className="border-b border-white/10 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[42px] font-semibold tracking-tight text-white">相册</h1>
          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-300">
            <Link href="/album?action=create-folder-demo" className="focus-ring inline-flex items-center gap-2 transition hover:text-white">
              <span className="text-xl leading-none">⊞</span>
              <span>创建相册</span>
            </Link>
            <Link href="/album/system/anime/recent-imports" className="focus-ring inline-flex items-center gap-2 transition hover:text-white">
              <span className="text-xl leading-none">↕</span>
              <span>最近的照片</span>
            </Link>
          </div>
        </div>
      </header>
      {actionResult ? <p className="surface-base rounded-card border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{actionResult.message}</p> : null}
      {actionResult?.references?.length ? (
        <section className="rounded-3xl border border-white/10 bg-[#121827]/72 p-4 text-xs text-slate-300 shadow-[0_20px_50px_rgba(0,0,0,0.22)]">
          <h2 className="text-sm font-semibold text-white">引用列表（{actionResult.references.length}）</h2>
          <ul className="mt-3 grid gap-2 lg:grid-cols-2">
            {actionResult.references.map((reference) => (
              <li key={reference.id} className="rounded-2xl border border-white/8 bg-white/[0.04] p-3">
                <p className="text-slate-100">ref: {reference.id}</p>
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
        <div className="grid gap-6 md:grid-cols-2">
          {vm.featuredCollections.map((collection) => (
            <AlbumCollectionCard key={collection.href} collection={collection} />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold tracking-tight text-white">系统相册</h2>
          <span className="text-sm text-slate-500">自动创建为 anime / comic / novel / game / goods</span>
        </div>
        <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
          {vm.systemCollections.map((collection) => (
            <AlbumCollectionCard key={collection.href} collection={collection} />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold tracking-tight text-white">我的相册</h2>
          <span className="text-sm text-slate-500">自定义目录继续走现有 folders API</span>
        </div>
        <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
          {vm.customCollections.map((collection) => (
            <AlbumCollectionCard key={collection.href} collection={collection} />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold tracking-tight text-white">项目操作入口</h2>
          <span className="text-sm text-slate-500">按钮保留，但退到相册流后面</span>
        </div>
        <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
          {vm.apiCollections.map((collection) => (
            <AlbumCollectionCard key={collection.href} collection={collection} />
          ))}
        </div>
      </section>

      <section className="grid gap-4 rounded-[18px] border border-white/6 bg-white/[0.02] p-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-[0.22em] text-slate-500">API Entry</p>
          <h2 className="text-xl font-semibold text-white">保留现有写接口，但把边界弱化成底部工具区</h2>
          <p className="text-sm leading-6 text-slate-400">
            这里继续保留 `POST /album/assets`、`POST /album/assets/folders` 和单资产操作表单，方便你联调，不会抢掉相册主视觉。
          </p>
        </div>
        <div className="rounded-[16px] bg-black/20 p-4">
          <div className="flex flex-wrap gap-2">
            <Link href="/album?action=create-demo-asset" className="focus-ring rounded-full border border-white/12 px-3 py-1.5 text-xs text-slate-100 transition hover:bg-white/[0.06]">GET/POST 快捷入口</Link>
            <Link href="/album?action=create-folder-demo" className="focus-ring rounded-full border border-white/12 px-3 py-1.5 text-xs text-slate-100 transition hover:bg-white/[0.06]">创建目录</Link>
            {vm.sampleAssetId ? (
              <>
                <Link href={`/album?action=show-references&id=${vm.sampleAssetId}`} className="focus-ring rounded-full border border-white/12 px-3 py-1.5 text-xs text-slate-100 transition hover:bg-white/[0.06]">查看引用</Link>
                <Link href={`/album?action=verify-cleanup-demo&id=${vm.sampleAssetId}`} className="focus-ring rounded-full border border-white/12 px-3 py-1.5 text-xs text-slate-100 transition hover:bg-white/[0.06]">校验清理</Link>
              </>
            ) : null}
          </div>
          <AlbumGlobalForms />
        </div>
      </section>
    </div>
  );
}
