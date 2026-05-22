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
  return `focus-ring rounded-full px-4 py-2 text-sm transition ${
    active ? "bg-cyan-200 text-slate-950 shadow-[0_10px_24px_rgba(34,211,238,0.18)]" : "text-slate-300 hover:bg-white/7"
  }`;
}

export function ModuleTab({ current, weekKey }: Props) {
  return (
    <div
      role="tablist"
      className="inline-flex gap-1 rounded-full bg-white/[0.04] p-1"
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
