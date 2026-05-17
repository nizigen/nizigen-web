import { notFound } from "next/navigation";
import { LibraryCard } from "@/components/library/LibraryCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { ModuleType } from "@/domain/entities/common";
import { getCategoryCards, getRanking, LibrarySort } from "@/modules/library/services/library-service";

type SearchParams = Promise<{ sort?: string; status?: string; tag?: string; minScore?: string; maxScore?: string }>;

const modules: ModuleType[] = ["anime", "comic", "novel", "game", "goods"];

function parseSort(sort?: string): LibrarySort {
  if (sort === "title" || sort === "rating_desc") {
    return sort;
  }
  return "recent_updated";
}

export default async function LibraryCategoryPage({
  params,
  searchParams
}: {
  params: Promise<{ category: string }>;
  searchParams: SearchParams;
}) {
  const { category } = await params;
  if (!modules.includes(category as ModuleType)) {
    notFound();
  }

  const query = await searchParams;
  const sort = parseSort(query.sort);

  const cards = await getCategoryCards("test_user_a", category as ModuleType, sort, {
    status: query.status as never,
    tag: query.tag,
    minScore: query.minScore ? Number(query.minScore) : undefined,
    maxScore: query.maxScore ? Number(query.maxScore) : undefined
  });

  const ranking = await getRanking("test_user_a", category as ModuleType);

  return (
    <div className="space-y-6">
      <PageHeader title={`${category} 内容库`} subtitle="从最近更新、高分条目和当前状态里找到下一条想继续的内容。" />

      <section className="surface-base flex flex-wrap gap-2 rounded-card p-3 text-xs">
        <a className="focus-ring chip" href={`?sort=recent_updated`}>
          最近翻到这里
        </a>
        <a className="focus-ring chip" href={`?sort=title`}>
          按标题找
        </a>
        <a className="focus-ring chip" href={`?sort=rating_desc`}>
          先看高分
        </a>
      </section>

      <section className="surface-base flex flex-wrap gap-2 rounded-card p-3 text-xs">
        <span className="chip-active">按状态看</span>
        <a className="focus-ring chip" href="?status=in_progress">正在追 / 正在看</a>
        <a className="focus-ring chip" href="?status=completed">已经看完</a>
        <span className="chip-active">按风格看</span>
        <a className="focus-ring chip" href="?tag=热血">热血</a>
        <a className="focus-ring chip" href="?tag=剧情">剧情</a>
        <span className="chip-active">按评分看</span>
        <a className="focus-ring chip" href="?minScore=8">8 分以上</a>
        <a className="focus-ring chip" href="?maxScore=7.5">7.5 分以下</a>
        <span className="chip-active">按年份看</span>
        <a className="focus-ring chip" href="?year=2025">2025</a>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <LibraryCard key={card.id} card={card} />
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        {ranking.top10.length > 0 ? (
          <article className="surface-base rounded-card p-4">
            <h2 className="text-sm font-semibold">这类里我最喜欢的 10 项</h2>
            <ol className="mt-2 space-y-1 text-sm text-slate-700">
              {ranking.top10.map((item) => (
                <li key={item.id}>{item.title} · {item.score?.toFixed(1)}</li>
              ))}
            </ol>
          </article>
        ) : null}
        {ranking.bottom10.length > 0 ? (
          <article className="surface-base rounded-card p-4">
            <h2 className="text-sm font-semibold">这类里评分靠后的 10 项</h2>
            <ol className="mt-2 space-y-1 text-sm text-slate-700">
              {ranking.bottom10.map((item) => (
                <li key={item.id}>{item.title} · {item.score?.toFixed(1)}</li>
              ))}
            </ol>
          </article>
        ) : null}
      </section>
    </div>
  );
}
