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
      <PageHeader title={`内容库 / ${category}`} subtitle="筛选、排序、评分榜单" />

      <section className="surface-base flex flex-wrap gap-2 rounded-card p-3 text-xs">
        <a className="focus-ring chip" href={`?sort=recent_updated`}>
          最近更新
        </a>
        <a className="focus-ring chip" href={`?sort=title`}>
          标题排序
        </a>
        <a className="focus-ring chip" href={`?sort=rating_desc`}>
          评分排序
        </a>
      </section>

      <section className="surface-base flex flex-wrap gap-2 rounded-card p-3 text-xs">
        <span className="chip-active">status</span>
        <a className="focus-ring chip" href="?status=in_progress">in_progress</a>
        <a className="focus-ring chip" href="?status=completed">completed</a>
        <span className="chip-active">tags</span>
        <a className="focus-ring chip" href="?tag=热血">热血</a>
        <a className="focus-ring chip" href="?tag=剧情">剧情</a>
        <span className="chip-active">score range</span>
        <a className="focus-ring chip" href="?minScore=8">{">= 8.0"}</a>
        <a className="focus-ring chip" href="?maxScore=7.5">{"<= 7.5"}</a>
        <span className="chip-active">year</span>
        <a className="focus-ring chip" href="?year=2025">2025</a>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <LibraryCard key={card.id} card={card} />
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="surface-base rounded-card p-4">
          <h2 className="text-sm font-semibold">红榜 Top 10</h2>
          <ol className="mt-2 space-y-1 text-sm text-slate-700">
            {ranking.top10.map((item) => (
              <li key={item.id}>{item.title} · {item.score?.toFixed(1)}</li>
            ))}
          </ol>
        </article>
        <article className="surface-base rounded-card p-4">
          <h2 className="text-sm font-semibold">黑榜 Bottom 10</h2>
          <ol className="mt-2 space-y-1 text-sm text-slate-700">
            {ranking.bottom10.map((item) => (
              <li key={item.id}>{item.title} · {item.score?.toFixed(1)}</li>
            ))}
          </ol>
        </article>
      </section>
    </div>
  );
}
