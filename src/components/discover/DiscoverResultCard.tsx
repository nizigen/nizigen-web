import Link from "next/link";
import { DiscoverItem } from "@/modules/discover/core/types";

export function DiscoverResultCard({ item, href }: { item: DiscoverItem; href: string }) {
  const hasCover = Boolean(item.coverUrl);

  return (
    <Link
      href={href}
      className="group focus-ring block overflow-hidden rounded-[28px] bg-[#09101d] shadow-[0_18px_48px_-34px_rgba(14,165,233,0.45)] transition hover:-translate-y-1"
    >
      <article>
        {hasCover ? (
          <div className="aspect-[3/4] overflow-hidden rounded-t-[28px] bg-slate-900/40 transition duration-300 group-hover:scale-[1.015]">
            <img src={item.coverUrl} alt={item.title} loading="lazy" decoding="async" className="h-full w-full object-cover" />
          </div>
        ) : (
          <div className="grid min-h-32 place-items-center rounded-t-[28px] bg-white/[0.035] px-4 text-center">
            <span className="text-xs font-medium text-slate-400">暂时还未开放哦</span>
          </div>
        )}
        <div className="space-y-2 p-3.5">
          <h3 className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-white md:text-base">{item.title}</h3>
          <p className="text-[11px] text-slate-400">
            {item.releaseDate ?? "时间待补充"} · {item.source}
          </p>
          {item.summary ? (
            <p className="line-clamp-2 text-[11px] leading-5 text-slate-500">{item.summary}</p>
          ) : (
            <p className="text-[11px] text-slate-500">点进去看看这部是不是你接下来想收的。</p>
          )}
        </div>
      </article>
    </Link>
  );
}
