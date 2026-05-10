import Link from "next/link";
import { DiscoverItem } from "@/modules/discover/core/types";

export function DiscoverResultCard({ item, importHref }: { item: DiscoverItem; importHref?: string }) {
  return (
    <article className="rounded-2xl bg-transparent p-0.5">
      <div className="aspect-[3/4] overflow-hidden rounded-xl bg-slate-900/40 shadow-[0_10px_24px_rgba(0,0,0,0.35)]">
        {item.coverUrl ? <img src={item.coverUrl} alt={item.title} className="h-full w-full object-cover" /> : null}
      </div>
      <h3 className="mt-2 line-clamp-1 text-[22px] font-medium tracking-tight text-slate-100">{item.title}</h3>
      <p className="mt-0.5 text-xs text-slate-400">
        {item.releaseDate ?? "每周六23:45更"} · {item.source}
      </p>
      <div className="mt-2 flex gap-1">
        <button type="button" className="focus-ring rounded-full bg-white/8 px-2 py-1 text-[10px] text-slate-300">
          预览
        </button>
        {importHref ? (
          <Link href={importHref} className="focus-ring rounded-full bg-rose-500/85 px-2 py-1 text-[10px] text-white">
            导入
          </Link>
        ) : (
          <button
            type="button"
            className="focus-ring rounded-full bg-rose-500/85 px-2 py-1 text-[10px] text-white"
          >
            导入
          </button>
        )}
      </div>
    </article>
  );
}
