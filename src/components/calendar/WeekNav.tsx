import Link from "next/link";

type Props = {
  prevWeekKey: string;
  nextWeekKey: string;
  isCurrentWeek: boolean;
  startDate: string;
  endDate: string;
  module: "anime" | "comic";
};

function shortDate(date: string): string {
  return date.slice(5).replace("-", "/");
}

export function WeekNav({
  prevWeekKey,
  nextWeekKey,
  isCurrentWeek,
  startDate,
  endDate,
  module
}: Props) {
  const label = `${shortDate(startDate)}–${shortDate(endDate)}`;
  return (
    <nav className="flex flex-wrap items-center gap-2 text-sm">
      <Link
        href={`/calendar?module=${module}&week=${prevWeekKey}`}
        className="focus-ring rounded-full px-3 py-2 text-slate-300 transition hover:bg-white/[0.07]"
        aria-label="上周"
        data-testid="week-nav-prev"
      >
        ‹ 上周
      </Link>
      <Link
        href={`/calendar?module=${module}`}
        className="focus-ring rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-slate-100 transition hover:bg-white/[0.08]"
        aria-label="回到本周"
        data-testid="week-nav-today"
      >
        {label}
        {isCurrentWeek ? " · 本周" : ""}
      </Link>
      <Link
        href={`/calendar?module=${module}&week=${nextWeekKey}`}
        className="focus-ring rounded-full px-3 py-2 text-slate-300 transition hover:bg-white/[0.07]"
        aria-label="下周"
        data-testid="week-nav-next"
      >
        下周 ›
      </Link>
    </nav>
  );
}
