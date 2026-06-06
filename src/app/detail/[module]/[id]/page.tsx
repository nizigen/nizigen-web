import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DetailAnchorScroll } from "@/components/detail/DetailAnchorScroll";
import { DetailSharedFrame } from "@/components/detail/DetailSharedFrame";
import { FaIcon } from "@/components/ui/FaIcon";
import { ModuleType } from "@/domain/entities/common";
import { getDetailVm, runDetailWriteAction } from "@/modules/detail/shared/services/detail-service";
import { fetchDiscoverPreviewItem, fetchDiscoverSourceFavoriteFolders } from "@/modules/discover/api/discover-api";
import { fetchLibraryItemFolders } from "@/modules/library/api/library-api";

const modules: ModuleType[] = ["anime", "comic", "novel", "game", "goods"];
type DetailModule = Exclude<ModuleType, "circle">;
type SearchParams = Promise<{ action?: string; target?: string; score?: string }>;

function canSelectSourceFavoriteFolder(module: DetailModule, source?: string): boolean {
  return module === "comic" && (source === "ehentai" || source === "jm");
}

function readSourceFavoriteStatus(meta: unknown): { favorited: boolean } | null {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) {
    return null;
  }
  const sourceFavorite = (meta as { sourceFavorite?: unknown }).sourceFavorite;
  if (!sourceFavorite || typeof sourceFavorite !== "object" || Array.isArray(sourceFavorite)) {
    return null;
  }
  const favorited = (sourceFavorite as { favorited?: unknown }).favorited;
  return typeof favorited === "boolean" ? { favorited } : null;
}

export default async function DetailPage({
  params,
  searchParams
}: {
  params: Promise<{ module: string; id: string }>;
  searchParams: SearchParams;
}) {
  const { module, id } = await params;
  const query = await searchParams;
  if (!modules.includes(module as ModuleType)) {
    notFound();
  }
  const detailModule = module as DetailModule;

  const actionMessage = await runDetailWriteAction("test_user_a", detailModule, id, query.action, {
    target: typeof query.target === "string" ? query.target : undefined,
    score: typeof query.score === "string" ? query.score : undefined
  });
  if (query.action === "set-favorite-false" && actionMessage === "已从内容库移除。") {
    redirect(`/library/${detailModule}`);
  }
  const showConflictGuide = actionMessage?.includes("OPTIMISTIC_LOCK_CONFLICT") ?? false;
  const actionMessageClass = showConflictGuide
    ? "border-amber-300/30 bg-amber-300/10 text-amber-100"
    : actionMessage?.includes("失败")
      ? "border-rose-300/25 bg-rose-500/10 text-rose-100"
      : "border-emerald-300/20 bg-emerald-500/10 text-emerald-100";
  const vm = await getDetailVm("test_user_a", detailModule, id);
  if (!vm) {
    return (
      <div className="surface-base space-y-4 rounded-card p-5">
        <h1 className="text-xl font-semibold">这条内容暂时打不开</h1>
        <p className="text-sm text-slate-300">它可能已经不存在，也可能还没成功收进你的内容库。先回上一层重新找一找。</p>
      </div>
    );
  }
  const [localFolders, sourcePreview, sourceFavoriteFolders] = await Promise.all([
    fetchLibraryItemFolders(detailModule, id).catch(() => []),
    vm.source && vm.sourceItemId
      ? fetchDiscoverPreviewItem({ module: detailModule, source: vm.source, sourceItemId: vm.sourceItemId }).catch(() => null)
      : Promise.resolve(null),
    canSelectSourceFavoriteFolder(detailModule, vm.source) && vm.sourceItemId
      ? fetchDiscoverSourceFavoriteFolders({ module: detailModule, source: vm.source ?? "", sourceItemId: vm.sourceItemId }).catch(() => [])
      : Promise.resolve([])
  ]);
  const sourceFavoriteStatus =
    readSourceFavoriteStatus(sourcePreview?.meta) ??
    (sourceFavoriteFolders.some((folder) => folder.containsCurrent) ? { favorited: true } : null);

  return (
    <div className="space-y-3">
      <DetailAnchorScroll
        id={vm.id}
        module={detailModule}
        title={vm.title}
        snapshot={{
          id: vm.id,
          module: detailModule,
          title: vm.title,
          subtitle: vm.subtitle,
          coverUrl: vm.coverUrl,
          status: vm.status,
          progressSummary: vm.progressSummary,
          score: vm.score,
          favorite: vm.favorite,
          summary: vm.animeDetail?.subject.summary ?? vm.summary
        }}
      />
      <div className="flex justify-end">
        <Link
          href={`/library/${detailModule}`}
          className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 text-sm font-medium text-slate-100 transition hover:bg-white/[0.09]"
        >
          <FaIcon name="chevron-left" className="h-3.5 w-3.5" />
          返回
        </Link>
      </div>
      {actionMessage ? <p className={`rounded-2xl border p-3 text-xs ${actionMessageClass}`}>{actionMessage}</p> : null}
      {showConflictGuide ? (
        <section className="surface-base rounded-card border border-amber-300/30 bg-amber-300/10 p-3 text-xs text-amber-100">
          <h2 className="text-sm font-semibold">刚才的修改没有成功写进去</h2>
          <p className="mt-1">先刷新一下当前内容，再重新提交评分或进度，避免把旧数据覆盖回去。</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <a href={`/detail/${detailModule}/${id}`} className="focus-ring btn-secondary px-2 py-1">
              刷新当前详情
            </a>
            <a href={`/detail/${detailModule}/${id}?action=update-rating`} className="focus-ring btn-secondary px-2 py-1">
              再试一次评分
            </a>
            <a href={`/detail/${detailModule}/${id}?action=update-progress`} className="focus-ring btn-secondary px-2 py-1">
              再试一次进度
            </a>
          </div>
        </section>
      ) : null}
      <DetailSharedFrame
        vm={vm}
        localFolders={localFolders}
        sourceFavoriteFolders={sourceFavoriteFolders}
        sourceFavoriteStatus={sourceFavoriteStatus}
      />
    </div>
  );
}
