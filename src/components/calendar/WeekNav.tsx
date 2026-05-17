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
    <nav className="flex items-center gap-2 text-sm">
      <Link
        href={`/calendar?module=${module}&week=${prevWeekKey}`}
        className="focus-ring btn-secondary px-2 py-1"
        aria-label="上周"
      >
        ‹ 上周
      </Link>
      <Link
        href={`/calendar?module=${module}`}
        className="focus-ring rounded-md px-3 py-1 hover:bg-white/5"
        aria-label="回到本周"
      >
        {label}
        {isCurrentWeek ? " · 本周" : ""}
      </Link>
      <Link
        href={`/calendar?module=${module}&week=${nextWeekKey}`}
        className="focus-ring btn-secondary px-2 py-1"
        aria-label="下周"
      >
        下周 ›
      </Link>
    </nav>
  );
}
