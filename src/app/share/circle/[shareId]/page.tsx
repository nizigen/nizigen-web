import { ShareLandingActions } from "@/components/share/ShareLandingActions";
import { ShareCopyVariants } from "@/components/share/ShareCopyVariants";
import { revokeShareById } from "@/modules/share/revoke/revoke-service";
import {
  buildPublicCircleShareCopyVariants,
  getPublicShareProjectionForPage,
  resetPublicShareStateForTests,
  toPublicCircleShareRaw
} from "@/modules/share/services/share-service";

type SearchParams = Promise<{ mode?: string; revoke?: string; reset?: string }>;

function formatShareDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(parsed);
}

function moduleLabel(module?: string): string {
  if (module === "anime") return "动画";
  if (module === "comic") return "漫画";
  if (module === "novel") return "小说";
  if (module === "game") return "游戏";
  if (module === "goods") return "周边";
  return "作品";
}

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
  const mode = query.mode === "raw" ? "raw" : "card";

  if (!vm) {
    return (
      <div className="surface-base space-y-3 rounded-card p-5">
        <h1 className="text-xl font-semibold">这条分享已经看不到了</h1>
        <p className="text-sm text-slate-600">它可能已经被撤回，或者原内容已经不再对外展示。</p>
      </div>
    );
  }

  const rawProjection = toPublicCircleShareRaw(vm);
  const cardHref = `/share/circle/${shareId}?mode=card`;
  const rawHref = `/share/circle/${shareId}?mode=raw`;
  const shareText = vm.contentText.length > 80 ? `${vm.contentText.slice(0, 80)}...` : vm.contentText;
  const copyVariants = buildPublicCircleShareCopyVariants(vm);

  return (
    <main className="mx-auto max-w-3xl space-y-4 px-3 py-4 md:px-0">
      <nav className="flex flex-wrap items-center justify-between gap-3 text-sm" aria-label="分享呈现方式">
        <div className="flex rounded-full border border-white/10 bg-white/[0.04] p-1">
          <a
            href={cardHref}
            className={`focus-ring rounded-full px-3 py-1.5 transition ${mode === "card" ? "bg-cyan-200 text-slate-950" : "text-slate-300 hover:bg-white/[0.06] hover:text-white"}`}
          >
            分享卡
          </a>
          <a
            href={rawHref}
            className={`focus-ring rounded-full px-3 py-1.5 transition ${mode === "raw" ? "bg-cyan-200 text-slate-950" : "text-slate-300 hover:bg-white/[0.06] hover:text-white"}`}
          >
            Raw 数据
          </a>
        </div>
        <p className="text-xs text-slate-500">公开白名单：正文、标签、作品标题和公开图片</p>
      </nav>

      <ShareLandingActions title="一条来自 Nizigen 的分享" text={shareText} path={cardHref} />
      <ShareCopyVariants variants={copyVariants} />

      {mode === "raw" ? (
        <section className="surface-base overflow-hidden rounded-card p-5" aria-label="公开 Raw 数据">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-lg font-semibold text-white">公开 Raw 数据</h1>
            <span className="text-xs text-slate-500">{formatShareDate(vm.generatedAt)}</span>
          </div>
          <pre className="mt-4 max-h-[68vh] overflow-auto whitespace-pre-wrap break-words rounded-lg bg-black/30 p-4 text-xs leading-6 text-slate-200">
            {JSON.stringify(rawProjection, null, 2)}
          </pre>
        </section>
      ) : (
        <article className="surface-base overflow-hidden rounded-[24px] border border-white/[0.08] bg-[#0d111a]">
          <div className="border-b border-white/[0.06] px-5 py-4 md:px-6">
            <p className="text-[11px] uppercase tracking-[0.22em] text-slate-400">Nizigen Share Card</p>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
              <h1 className="text-xl font-semibold text-white">一条来自 Nizigen 的分享</h1>
              <span className="text-xs text-slate-500">{formatShareDate(vm.createdAt)}</span>
            </div>
          </div>

          <div className="space-y-4 px-5 py-5 md:px-6">
            {vm.boundItem ? (
              <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-cyan-200/20 bg-cyan-200/10 px-3 py-1 text-xs text-cyan-100">
                <span>{moduleLabel(vm.boundItem.module)}</span>
                <span className="min-w-0 truncate">{vm.boundItem.itemTitleSnapshot}</span>
              </div>
            ) : null}

            <p className="whitespace-pre-wrap text-[15px] leading-7 text-slate-100">{vm.contentText}</p>

            {vm.tags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {vm.tags.map((tag) => (
                  <span key={tag} className="text-xs text-sky-200/85">
                    #{tag}
                  </span>
                ))}
              </div>
            ) : null}

            {vm.media.length > 0 ? (
              <div className={`grid gap-2.5 ${vm.media.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
                {vm.media.map((entry, index) => (
                  <figure key={`${entry.url}-${index}`} className="overflow-hidden rounded-[8px] bg-black/30">
                    <img
                      src={entry.thumbnailUrl || entry.url}
                      alt={entry.caption || `分享配图 ${index + 1}`}
                      className="aspect-[4/3] w-full object-cover"
                    />
                    {entry.caption ? <figcaption className="px-3 py-2 text-xs text-slate-400">{entry.caption}</figcaption> : null}
                  </figure>
                ))}
              </div>
            ) : null}
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] px-5 py-3 text-xs text-slate-500 md:px-6">
            <span>shareId: {vm.shareId}</span>
            <span>generated: {formatShareDate(vm.generatedAt)}</span>
          </footer>
        </article>
      )}
    </main>
  );
}
