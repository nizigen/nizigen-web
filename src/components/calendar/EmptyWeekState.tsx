import Link from "next/link";

type Props = {
  module: "anime" | "comic";
  hasAnyTracked: boolean;
  prevWeekKey: string;
};

export function EmptyWeekState({ module, hasAnyTracked, prevWeekKey }: Props) {
  return (
    <section className="surface-base rounded-card flex flex-col items-center gap-3 p-8 text-center">
      <p className="text-sm text-slate-300">
        {hasAnyTracked ? "这周没有新更新" : "你还没有追任何作品"}
      </p>
      {hasAnyTracked ? (
        <Link
          href={`/calendar?module=${module}&week=${prevWeekKey}`}
          className="focus-ring btn-secondary px-3 py-1 text-xs"
        >
          翻翻 ‹ 上周
        </Link>
      ) : (
        <Link
          href={`/discover/${module}`}
          className="focus-ring btn-primary px-3 py-1 text-xs"
        >
          去发现新番
        </Link>
      )}
    </section>
  );
}
