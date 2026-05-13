import Link from "next/link";
import { LibraryCardVm } from "@/modules/library/services/library-service";

export function LibraryCard({ card }: { card: LibraryCardVm }) {
  return (
    <Link
      href={`/detail/${card.module}/${card.id}`}
      className="surface-base focus-ring block overflow-hidden rounded-card transition hover:-translate-y-0.5"
    >
      <div className="aspect-[3/4] bg-slate-100">
        {card.coverUrl ? <img src={card.coverUrl} alt={card.title} className="h-full w-full object-cover" /> : null}
      </div>
      <div className="space-y-1 p-3">
        <h3 className="line-clamp-2 text-sm font-semibold">{card.title}</h3>
        <p className="text-xs text-slate-600">看到这里：{card.progressLabel}</p>
        <p className="text-xs text-slate-600">当前状态：{card.status}</p>
        <p className="text-xs text-slate-600">我的评分：{typeof card.score === "number" ? card.score.toFixed(1) : "--"}</p>
      </div>
    </Link>
  );
}
