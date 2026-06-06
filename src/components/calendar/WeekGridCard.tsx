import Link from "next/link";
import type { WeekGridItem } from "@/modules/calendar/types/week-grid";

type Props = {
  item: WeekGridItem;
  kebabSlot?: React.ReactNode;
};

function pad(n: number) {
  return n < 10 ? `0${n}` : `${n}`;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function WeekGridCard({ item, kebabSlot }: Props) {
  const hasDetailTarget = Boolean(item.mappedDetailPath);
  const href = item.mappedDetailPath ? `${item.mappedDetailPath}#record-progress` : `/discover/${item.module}`;
  const provider = item.scheduleProvider ?? item.source;
  const providerMark = provider.slice(0, 2).toUpperCase();
  const moduleTone =
    item.module === "comic"
      ? "bg-pink-300/12 text-pink-100"
      : "bg-cyan-300/12 text-cyan-100";
  return (
    <article
      data-testid="week-grid-card"
      data-event-id={item.eventId}
      className="group relative border-b border-white/10 pb-5 last:border-b-0 last:pb-0"
    >
      <Link href={href} className="focus-ring grid min-h-[142px] grid-cols-[92px_minmax(0,1fr)] gap-4 rounded-[18px] p-2 transition hover:bg-white/[0.04] sm:grid-cols-[112px_minmax(0,1fr)]">
        <div className="relative aspect-[2/3] w-full overflow-hidden rounded-[14px] bg-slate-800/50">
          {item.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.coverUrl}
              alt=""
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,rgba(91,111,255,0.20),rgba(33,197,255,0.08))] text-xs font-semibold text-cyan-100/70">
              {providerMark}
            </div>
          )}
        </div>
        <div className="min-w-0 py-1">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-2xl font-semibold leading-none text-cyan-100">{formatTime(item.occurAt)}</p>
            {item.isUserAdjusted ? (
              <span className="shrink-0 rounded-full bg-amber-300/14 px-2 py-1 text-xs text-amber-200">已调整</span>
            ) : null}
          </div>
          <p className="mt-3 line-clamp-2 text-xl font-semibold leading-7 text-white">{item.title}</p>
          {item.episodeLabel ? (
            <p className="mt-2 line-clamp-1 text-sm text-slate-300">{item.episodeLabel}</p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2 py-1 text-xs ${moduleTone}`}>
              {item.module === "comic" ? "漫画更新" : "动画更新"}
            </span>
            <span className="rounded-full bg-white/[0.04] px-2 py-1 text-xs text-slate-400">
              {item.collectionState ? `${item.collectionState.label} · ` : ""}{provider}
            </span>
          </div>
          <p className="mt-4 text-sm font-medium text-cyan-100">
            {hasDetailTarget ? "记录进度" : "先收进生涯记录"}
          </p>
        </div>
      </Link>
      {kebabSlot ? <div className="absolute right-1 top-1">{kebabSlot}</div> : null}
    </article>
  );
}
