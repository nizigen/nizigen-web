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

  const cards = getCategoryCards("test_user_a", category as ModuleType, sort, {
    status: query.status as never,
    tag: query.tag,
    minScore: query.minScore ? Number(query.minScore) : undefined,
    maxScore: query.maxScore ? Number(query.maxScore) : undefined
  });

  const ranking = getRanking("test_user_a", category as ModuleType);

  return (
    <div className="space-y-6">
      <PageHeader title={`内容库 / ${category}`} subtitle="筛选、排序、评分榜单" />

      <section className="flex flex-wrap gap-2 text-xs">
        <a className="focus-ring rounded-full border border-slate-300 px-3 py-1 hover:bg-slate-100" href={`?sort=recent_updated`}>
          最近更新
        </a>
        <a className="focus-ring rounded-full border border-slate-300 px-3 py-1 hover:bg-slate-100" href={`?sort=title`}>
          标题排序
        </a>
        <a className="focus-ring rounded-full border border-slate-300 px-3 py-1 hover:bg-slate-100" href={`?sort=rating_desc`}>
          评分排序
        </a>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <LibraryCard key={card.id} card={card} />
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-card border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold">红榜 Top 10</h2>
          <ol className="mt-2 space-y-1 text-sm text-slate-700">
            {ranking.top10.map((item) => (
              <li key={item.id}>{item.title} · {item.score?.toFixed(1)}</li>
            ))}
          </ol>
        </article>
        <article className="rounded-card border border-slate-200 bg-white p-4">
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
