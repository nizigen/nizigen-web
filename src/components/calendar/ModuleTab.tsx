import Link from "next/link";
import type { CalendarModule } from "@/modules/calendar/types/week-grid";

type Props = {
  current: CalendarModule;
  weekKey?: string;
};

function buildHref(module: CalendarModule, weekKey?: string): string {
  const params = new URLSearchParams({ module });
  if (weekKey) {
    params.set("week", weekKey);
  }
  return `/calendar?${params.toString()}`;
}

function tabClass(active: boolean): string {
  return `focus-ring rounded-full px-3 py-1 text-sm ${
    active ? "bg-white/15 text-white" : "text-slate-300 hover:bg-white/5"
  }`;
}

export function ModuleTab({ current, weekKey }: Props) {
  return (
    <div
      role="tablist"
      className="surface-base inline-flex gap-1 rounded-full border border-white/10 p-1"
    >
      <Link
        href={buildHref("anime", weekKey)}
        role="tab"
        aria-selected={current === "anime"}
        className={tabClass(current === "anime")}
      >
        动画
      </Link>
      <Link
        href={buildHref("comic", weekKey)}
        role="tab"
        aria-selected={current === "comic"}
        className={tabClass(current === "comic")}
      >
        漫画
      </Link>
    </div>
  );
}
