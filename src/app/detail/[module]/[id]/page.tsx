import { notFound } from "next/navigation";
import { DetailSharedFrame } from "@/components/detail/DetailSharedFrame";
import { ModuleType } from "@/domain/entities/common";
import { getDetailVm, runDetailWriteAction } from "@/modules/detail/shared/services/detail-service";

const modules: ModuleType[] = ["anime", "comic", "novel", "game", "goods"];
type SearchParams = Promise<{ action?: string }>;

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

  const actionMessage = await runDetailWriteAction("test_user_a", module as ModuleType, id, query.action);
  const showConflictGuide = actionMessage?.includes("OPTIMISTIC_LOCK_CONFLICT") ?? false;
  const vm = await getDetailVm("test_user_a", module as ModuleType, id);
  if (!vm) {
    return (
      <div className="surface-base space-y-4 rounded-card p-5">
        <h1 className="text-xl font-semibold">详情不存在或无权限访问</h1>
        <p className="text-sm text-slate-600">请返回内容库重新选择条目。</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {actionMessage ? <p className="surface-base rounded-card border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{actionMessage}</p> : null}
      {showConflictGuide ? (
        <section className="surface-base rounded-card border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
          <h2 className="text-sm font-semibold">检测到并发写冲突</h2>
          <p className="mt-1">请先刷新详情数据，再重新提交评分或进度。</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <a href={`/detail/${module}/${id}`} className="focus-ring btn-secondary px-2 py-1">
              刷新当前详情
            </a>
            <a href={`/detail/${module}/${id}?action=update-rating`} className="focus-ring btn-secondary px-2 py-1">
              重试评分写入
            </a>
            <a href={`/detail/${module}/${id}?action=update-progress`} className="focus-ring btn-secondary px-2 py-1">
              重试进度写入
            </a>
          </div>
        </section>
      ) : null}
      <DetailSharedFrame vm={vm} />
    </div>
  );
}
