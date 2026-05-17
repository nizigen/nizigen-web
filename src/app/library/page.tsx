import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { getCategoryPreviewCounts } from "@/modules/library/services/library-service";

const moduleLabels: Record<string, string> = {
  anime: "动画",
  comic: "漫画",
  novel: "小说",
  game: "游戏",
  goods: "周边"
};

const moduleAccents: Record<string, string> = {
  anime: "from-rose-500/30 to-violet-500/20",
  comic: "from-amber-400/25 to-rose-500/20",
  novel: "from-sky-500/25 to-violet-500/20",
  game: "from-emerald-500/25 to-sky-500/20",
  goods: "from-yellow-400/25 to-rose-500/15"
};

const moduleHints: Record<string, string> = {
  anime: "正在追的、补番的、想刷分的,从这里翻。",
  comic: "连载漫画、单本短篇、收藏向作品都收在这里。",
  novel: "轻小说、长篇、视觉小说一锅端,继续上次的章节。",
  game: "在玩的、想玩的、打通关的,一眼看到进度。",
  goods: "买过的周边、想入的手办,留个清单别忘了。"
};

const CONTENT_MODULES = ["anime", "comic", "novel", "game", "goods"] as const;

export default function LibraryPage() {
  const preview = getCategoryPreviewCounts("test_user_a");

  return (
    <div>
      <PageHeader title="内容库" subtitle="按类型查看已经收进来的作品,继续翻、继续看、继续整理。" />
      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {CONTENT_MODULES.map((module) => {
          const count = preview[module] ?? 0;
          return (
            <Link
              key={module}
              href={`/library/${module}`}
              className="surface-base focus-ring relative overflow-hidden rounded-card p-5 transition hover:-translate-y-0.5 hover:shadow-[0_12px_36px_-16px_rgba(244,63,94,0.4)]"
            >
              <div
                className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${moduleAccents[module] ?? "from-slate-500/10 to-slate-700/10"} opacity-60`}
              />
              <div className="relative">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-xl font-semibold tracking-tight text-white">{moduleLabels[module] ?? module}</h2>
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-white">{count}</span>
                </div>
                <p className="mt-3 text-xs text-slate-300/85">{moduleHints[module]}</p>
              </div>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
