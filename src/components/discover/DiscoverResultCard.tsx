import { DiscoverItem } from "@/modules/discover/core/types";

export function DiscoverResultCard({ item }: { item: DiscoverItem }) {
  return (
    <article className="rounded-card border border-slate-200 bg-white p-3">
      <div className="aspect-[3/4] overflow-hidden rounded-lg bg-slate-100">
        {item.coverUrl ? <img src={item.coverUrl} alt={item.title} className="h-full w-full object-cover" /> : null}
      </div>
      <h3 className="mt-3 text-sm font-semibold">{item.title}</h3>
      <p className="mt-1 text-xs text-slate-600">来源: {item.source}</p>
      <p className="mt-1 text-xs text-slate-600">评分: {item.score?.toFixed(1) ?? "--"}</p>
      <p className="mt-1 line-clamp-2 text-xs text-slate-500">{item.summary}</p>
      <div className="mt-3 flex gap-2">
        <button type="button" className="focus-ring rounded-lg border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100">
          预览
        </button>
        <button type="button" className="focus-ring rounded-lg bg-primary px-2 py-1 text-xs text-white hover:opacity-90">
          导入
        </button>
      </div>
    </article>
  );
}
