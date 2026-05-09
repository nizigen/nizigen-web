import Link from "next/link";
import { LibraryCardVm } from "@/modules/library/services/library-service";

export function LibraryCard({ card }: { card: LibraryCardVm }) {
  return (
    <Link
      href={`/detail/${card.module}/${card.id}`}
      className="focus-ring block overflow-hidden rounded-card border border-slate-200 bg-white hover:shadow-card"
    >
      <div className="aspect-[3/4] bg-slate-100">
        {card.coverUrl ? <img src={card.coverUrl} alt={card.title} className="h-full w-full object-cover" /> : null}
      </div>
      <div className="space-y-1 p-3">
        <h3 className="line-clamp-2 text-sm font-semibold">{card.title}</h3>
        <p className="text-xs text-slate-600">进度: {card.progressLabel}</p>
        <p className="text-xs text-slate-600">状态: {card.status}</p>
        <p className="text-xs text-slate-600">评分: {typeof card.score === "number" ? card.score.toFixed(1) : "--"}</p>
      </div>
    </Link>
  );
}
