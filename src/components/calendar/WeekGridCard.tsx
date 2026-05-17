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
  const href = item.mappedDetailPath ?? "#";
  return (
    <article
      data-testid="week-grid-card"
      data-event-id={item.eventId}
      className="surface-base rounded-card relative overflow-hidden"
    >
      <Link href={href} className="focus-ring block">
        <div className="aspect-[2/3] w-full bg-slate-800/40">
          {item.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.coverUrl}
              alt=""
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : null}
        </div>
        <div className="space-y-1 p-2">
          <p className="line-clamp-1 text-sm font-semibold">{item.title}</p>
          <p className="text-xs text-slate-400">
            <span>{formatTime(item.occurAt)}</span>
            {item.isUserAdjusted ? (
              <span className="ml-1 text-amber-300/80">· 已调整</span>
            ) : null}
          </p>
          {item.episodeLabel ? (
            <p className="text-xs text-slate-500">{item.episodeLabel}</p>
          ) : null}
        </div>
      </Link>
      {kebabSlot ? (
        <div className="absolute right-1 top-1" onClick={(e) => e.stopPropagation()}>
          {kebabSlot}
        </div>
      ) : null}
    </article>
  );
}
