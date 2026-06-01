import { ShareAppEditMaterials } from "@/components/share/ShareAppEditMaterials";
import { ShareLandingActions } from "@/components/share/ShareLandingActions";
import { ShareCopyVariants } from "@/components/share/ShareCopyVariants";
import { revokeShareById } from "@/modules/share/revoke/revoke-service";
import {
  buildPublicCircleShareExpiryStatus,
  buildPublicCircleShareAppEditMaterials,
  buildPublicCircleShareCopyVariants,
  getPublicShareProjectionForPage,
  resetPublicShareStateForTests,
  toPublicCircleShareRaw
} from "@/modules/share/services/share-service";

type ShareCardTemplate = "classic" | "poster" | "text";
type SearchParams = Promise<{ mode?: string; revoke?: string; reset?: string; template?: string }>;

const shareCardTemplates: Array<{ key: ShareCardTemplate; label: string; note: string }> = [
  { key: "classic", label: "经典", note: "图文卡片" },
  { key: "poster", label: "海报", note: "突出作品与图片" },
  { key: "text", label: "纯文", note: "适合复制转发" }
];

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

function resolveShareCardTemplate(value?: string): ShareCardTemplate {
  return value === "poster" || value === "text" ? value : "classic";
}

function ShareExpiryNotice({ label, detail }: { label: string; detail: string }) {
  const detailText = label === "有效期至" ? formatShareDate(detail) : detail;

  return (
    <section className="surface-base rounded-card p-4" aria-label="分享有效期">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-white">分享有效期</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">公开链接到期或撤销后会停止访问，旧链接不会继续展示内容。</p>
        </div>
        <div className="min-w-0 max-w-full rounded-[8px] border border-cyan-200/20 bg-cyan-200/10 px-3 py-2 text-xs text-cyan-100">
          <span className="font-medium">{label}</span>
          <span className="ml-2 break-words text-cyan-50/80">{detailText}</span>
        </div>
      </div>
    </section>
  );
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
  const template = resolveShareCardTemplate(query.template);

  if (!vm) {
    return (
      <div className="surface-base space-y-3 rounded-card p-5">
        <h1 className="text-xl font-semibold">这条分享已经看不到了</h1>
        <p className="text-sm text-slate-600">它可能已经被撤回、过期，或者原内容已经不再对外展示。</p>
      </div>
    );
  }

  const rawProjection = toPublicCircleShareRaw(vm);
  const cardHref = `/share/circle/${shareId}?mode=card&template=${template}`;
  const rawHref = `/share/circle/${shareId}?mode=raw`;
  const templateHref = (nextTemplate: ShareCardTemplate) => `/share/circle/${shareId}?mode=card&template=${nextTemplate}`;
  const shareText = vm.contentText.length > 80 ? `${vm.contentText.slice(0, 80)}...` : vm.contentText;
  const expiryStatus = buildPublicCircleShareExpiryStatus(vm);
  const copyVariants = buildPublicCircleShareCopyVariants(vm);
  const appEditMaterials = buildPublicCircleShareAppEditMaterials(vm);
  const cardShellClass =
    template === "poster"
      ? "surface-base overflow-hidden rounded-[24px] border border-fuchsia-200/[0.12] bg-[#120d1a]"
      : template === "text"
        ? "surface-base overflow-hidden rounded-[18px] border border-white/[0.08] bg-[#0b0f12]"
        : "surface-base overflow-hidden rounded-[24px] border border-white/[0.08] bg-[#0d111a]";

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
      <ShareExpiryNotice label={expiryStatus.label} detail={expiryStatus.detail} />
      <ShareCopyVariants variants={copyVariants} />
      <ShareAppEditMaterials materials={appEditMaterials} />

      {mode === "card" ? (
        <section className="surface-base rounded-card p-4" aria-label="分享卡模板预设">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">分享卡模板预设</h2>
              <p className="mt-1 text-xs text-slate-500">当前只切换公开卡片版式，不生成模板图片。</p>
            </div>
            <div className="flex flex-wrap rounded-full border border-white/10 bg-white/[0.04] p-1">
              {shareCardTemplates.map((item) => (
                <a
                  key={item.key}
                  href={templateHref(item.key)}
                  className={`focus-ring rounded-full px-3 py-1.5 text-xs transition ${
                    template === item.key ? "bg-fuchsia-100 text-slate-950" : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                  }`}
                  title={item.note}
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>
        </section>
      ) : null}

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
        <article className={cardShellClass}>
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

            {template !== "text" && vm.media.length > 0 ? (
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
            <span>template: {shareCardTemplates.find((item) => item.key === template)?.label}</span>
            <span>generated: {formatShareDate(vm.generatedAt)}</span>
          </footer>
        </article>
      )}
    </main>
  );
}
