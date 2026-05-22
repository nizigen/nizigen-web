import Link from "next/link";
import { LibraryCardVm } from "@/modules/library/services/library-service";

function formatAiringTime(occurAt?: string): string | null {
  if (!occurAt) {
    return null;
  }
  const date = new Date(occurAt);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);
}

export function LibraryCard({ card }: { card: LibraryCardVm }) {
  const stateLabel = card.collectionStateLabel ?? card.statusLabel;
  const airingTime = formatAiringTime(card.nextAiringEpisode?.occurAt);
  const progressText =
    typeof card.progressCurrent === "number" && typeof card.progressTotal === "number" && card.progressTotal > 0
      ? `${card.progressCurrent}/${card.progressTotal}`
      : card.progressLabel;

  return (
    <Link
      href={`/detail/${card.module}/${card.id}`}
      className="group focus-ring block overflow-hidden rounded-[28px] bg-[#09101d] shadow-[0_18px_48px_-34px_rgba(14,165,233,0.65)] transition hover:-translate-y-1"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-slate-900">
        {card.coverUrl ? (
          <img src={card.coverUrl} alt={card.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.035]" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-500/30 via-sky-400/20 to-violet-500/25 text-4xl font-bold text-white/35">
            {card.title.charAt(0)}
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#09101d] via-[#09101d]/78 to-transparent p-3 pt-16">
          <span className="inline-flex rounded-full bg-sky-400 px-3 py-1 text-[11px] font-semibold text-slate-950">{stateLabel}</span>
        </div>
      </div>

      <div className="space-y-3 p-3.5">
        <h3 className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-white">{card.title}</h3>
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
          <span className="rounded-full bg-white/[0.06] px-2.5 py-1">{progressText}</span>
          <span className="rounded-full bg-amber-300/12 px-2.5 py-1 text-amber-200">{typeof card.score === "number" ? card.score.toFixed(1) : "未评分"}</span>
        </div>
        {airingTime ? (
          <p className="line-clamp-1 text-[11px] text-sky-200">下一次更新 {airingTime}</p>
        ) : (
          <p className="line-clamp-1 text-[11px] text-slate-500">{card.statusLabel}</p>
        )}
      </div>
    </Link>
  );
}
