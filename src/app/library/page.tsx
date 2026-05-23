import Link from "next/link";
import { getCategoryCards } from "@/modules/library/services/library-service";

const moduleLabels = {
  anime: "动画",
  comic: "漫画",
  novel: "小说",
  game: "游戏",
  goods: "周边"
} as const;

const moduleSubtitles = {
  anime: "追更、补番、回刷都从这里继续",
  comic: "连载、单行本和收藏页放在一起",
  novel: "轻小说、长篇和阅读记录都在这层",
  game: "在玩、想玩和通关进度一起整理",
  goods: "周边、手办和购物清单统一归档"
} as const;

const moduleEyebrows = {
  anime: "Anime shelf",
  comic: "Comic shelf",
  novel: "Novel shelf",
  game: "Game shelf",
  goods: "Goods shelf"
} as const;

const moduleMarks = {
  anime: "A",
  comic: "C",
  novel: "N",
  game: "G",
  goods: "O"
} as const;

const moduleGradients = {
  anime: "from-cyan-300/16 via-sky-400/10 to-transparent",
  comic: "from-emerald-300/14 via-cyan-300/10 to-transparent",
  novel: "from-indigo-300/18 via-sky-400/8 to-transparent",
  game: "from-violet-300/16 via-cyan-300/10 to-transparent",
  goods: "from-amber-200/16 via-sky-300/10 to-transparent"
} as const;

const CONTENT_MODULES = ["anime", "comic", "novel", "game", "goods"] as const;

function pickCardImage(images: Array<string | undefined>) {
  return images.find((image) => typeof image === "string" && image.length > 0) ?? "/hero.png";
}

export default async function LibraryPage() {
  const moduleCards = await Promise.all(
    CONTENT_MODULES.map(async (module) => [module, await getCategoryCards("test_user_a", module, "recent_updated", {})] as const)
  );

  return (
    <div className="space-y-4">
      <section className="space-y-4">
        {moduleCards.map(([module, cards], index) => {
          const coverImage = pickCardImage([cards[0]?.coverUrl, cards[1]?.coverUrl, cards[2]?.coverUrl]);
          const count = cards.length;

          return (
            <Link
              key={module}
              href={`/library/${module}`}
              className="group focus-ring block overflow-hidden rounded-[28px] border border-white/10 bg-[#0b1120]/92 shadow-[0_22px_60px_-40px_rgba(15,23,42,0.95)] transition duration-200 hover:-translate-y-0.5 hover:border-cyan-200/18 hover:bg-[#0d1527]/96"
            >
              <div className="grid min-h-[152px] grid-cols-1 md:grid-cols-[minmax(280px,0.92fr)_1.28fr]">
                <div className="relative flex min-h-[152px] flex-col justify-center overflow-hidden border-b border-white/8 px-6 py-6 md:border-b-0 md:border-r md:px-8">
                  <div className={`absolute inset-0 bg-gradient-to-r ${moduleGradients[module]}`} />
                  <div className="absolute inset-y-6 right-0 hidden w-10 rounded-l-full bg-[linear-gradient(90deg,rgba(11,17,32,1)_0%,rgba(11,17,32,0.82)_58%,rgba(11,17,32,0)_100%)] md:block" />

                  <div className="relative z-10">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-sm font-semibold tracking-[0.18em] text-cyan-100">
                        {moduleMarks[module]}
                      </span>
                      <span className="text-[11px] uppercase tracking-[0.26em] text-slate-400">{moduleEyebrows[module]}</span>
                    </div>

                    <div className="mt-4 flex items-end justify-between gap-4">
                      <div>
                        <h2 className="text-[30px] font-semibold tracking-[0.04em] text-white md:text-[34px]">{moduleLabels[module]}</h2>
                        <p className="mt-2 max-w-md text-sm leading-6 text-slate-300">{moduleSubtitles[module]}</p>
                      </div>
                      <div className="shrink-0 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs tracking-[0.16em] text-slate-300">
                        {String(index + 1).padStart(2, "0")}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-3 text-xs text-slate-400">
                      <span className="rounded-full bg-white/[0.06] px-3 py-1">
                        {count > 0 ? `${count} 条内容` : "空书架"}
                      </span>
                      <span className="text-slate-500">进入模块继续整理</span>
                    </div>
                  </div>
                </div>

                <div className="relative min-h-[152px] overflow-hidden">
                  <img
                    src={coverImage}
                    alt=""
                    className="h-full w-full object-cover opacity-78 transition duration-300 group-hover:scale-[1.04] group-hover:opacity-84"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,12,24,0.78)_0%,rgba(8,12,24,0.24)_36%,rgba(8,12,24,0.46)_100%)]" />
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_82%_24%,rgba(255,255,255,0.18),transparent_18%)]" />
                </div>
              </div>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
