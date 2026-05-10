import { getPublicShareProjectionForPage, resetPublicShareStateForTests } from "@/modules/share/services/share-service";
import { revokeShareById } from "@/modules/share/revoke/revoke-service";

type SearchParams = Promise<{ revoke?: string; reset?: string }>;

export default async function CircleSharePage({
  params,
  searchParams
}: {
  params: Promise<{ shareId: string }>;
  searchParams: SearchParams;
}) {
  const { shareId } = await params;
  const query = await searchParams;
  if (query.reset === "1") {
    resetPublicShareStateForTests(shareId);
  }
  if (query.revoke === "1") {
    revokeShareById(shareId);
  }
  const vm = await getPublicShareProjectionForPage(shareId, {
    preferLocal: query.revoke === "1" || query.reset === "1"
  });

  if (!vm) {
    return (
      <div className="surface-base space-y-3 rounded-card p-5">
        <h1 className="text-xl font-semibold">分享内容不存在或已撤销</h1>
        <p className="text-sm text-slate-600">该页面只提供白名单字段的只读展示。</p>
      </div>
    );
  }

  return (
    <div className="surface-base space-y-4 rounded-card p-5">
      <h1 className="text-xl font-semibold">圈子公开分享</h1>
      <p className="text-sm text-slate-600">shareId: {vm.shareId} · generatedAt: {vm.generatedAt}</p>
      <p className="text-sm">{vm.contentText}</p>
      {vm.boundItem ? <p className="text-xs text-slate-600">关联条目: {vm.boundItem.module} / {vm.boundItem.itemTitleSnapshot}</p> : null}
      <div className="grid gap-2 sm:grid-cols-2">
        {vm.media.map((entry, index) => (
          <img key={`${entry.url}-${index}`} src={entry.url} alt="shared media" className="h-40 w-full rounded-lg object-cover" />
        ))}
      </div>
      <p className="text-xs text-slate-500">白名单字段展示中（未暴露 ownerUserId/storageKey/hash/internal ids）。</p>
    </div>
  );
}
