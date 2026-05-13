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
        <h1 className="text-xl font-semibold">这条分享已经看不到了</h1>
        <p className="text-sm text-slate-600">它可能已经被撤回，或者原内容已经不再对外展示。</p>
      </div>
    );
  }

  return (
    <div className="surface-base space-y-4 rounded-[28px] p-5 md:p-6">
      <div className="space-y-1">
        <p className="text-[11px] uppercase tracking-[0.22em] text-slate-400">公开动态</p>
        <h1 className="text-xl font-semibold text-white">一条来自 Nizigen 的分享</h1>
      </div>
      <p className="text-sm leading-7 text-slate-100">{vm.contentText}</p>
      {vm.boundItem ? <p className="text-xs text-slate-400">{`提到的作品：${vm.boundItem.itemTitleSnapshot}`}</p> : null}
      <div className="grid gap-2 sm:grid-cols-2">
        {vm.media.map((entry, index) => (
          <img key={`${entry.url}-${index}`} src={entry.url} alt="分享配图" className="h-40 w-full rounded-[18px] object-cover" />
        ))}
      </div>
    </div>
  );
}
