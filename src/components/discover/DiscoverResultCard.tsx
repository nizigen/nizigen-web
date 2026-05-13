import Link from "next/link";
import { DiscoverItem } from "@/modules/discover/core/types";

export function DiscoverResultCard({ item, href }: { item: DiscoverItem; href: string }) {
  return (
    <Link href={href} className="group block rounded-2xl bg-transparent p-0.5">
      <article>
        <div className="aspect-[3/4] overflow-hidden rounded-lg bg-slate-900/40 shadow-[0_8px_20px_rgba(0,0,0,0.3)] transition duration-200 group-hover:scale-[1.01] group-hover:shadow-[0_14px_30px_rgba(0,0,0,0.38)]">
          {item.coverUrl ? <img src={item.coverUrl} alt={item.title} className="h-full w-full object-cover" /> : null}
        </div>
        <h3 className="mt-2 line-clamp-1 text-sm font-semibold tracking-tight text-slate-100 md:text-base">{item.title}</h3>
        <p className="mt-1 text-[11px] text-slate-400">
          {item.releaseDate ?? "时间待补充"} · {item.source}
        </p>
        {item.summary ? <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-slate-500">{item.summary}</p> : <p className="mt-1 text-[11px] text-slate-500">点进去看看这部是不是你接下来想收的。</p>}
      </article>
    </Link>
  );
}
