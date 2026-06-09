import Link from "next/link";
import { notFound } from "next/navigation";
import { LibraryFolderDeleteButton } from "@/components/library/LibraryFolderDeleteButton";
import { LibraryFolderCreateForm } from "@/components/library/LibraryFolderCreateForm";
import { LibraryFolderJsonControls } from "@/components/library/LibraryFolderJsonControls";
import { LibraryFolderManualOrderGrid } from "@/components/library/LibraryFolderManualOrderGrid";
import { LibraryFolderSourceSyncButton } from "@/components/library/LibraryFolderSourceSyncButton";
import { SelectableLibraryGrid, type LibraryFolderOption } from "@/components/library/LibrarySelectionControls";
import { FaIcon } from "@/components/ui/FaIcon";
import { ModuleType } from "@/domain/entities/common";
import { fetchLibraryFolders } from "@/modules/library/api/library-api";
import { getLibraryFolderCards, LibrarySort } from "@/modules/library/services/library-service";

type SearchParams = Promise<{ sort?: string; q?: string }>;

const modules: ModuleType[] = ["anime", "comic", "novel", "game", "goods"];

const moduleLabels: Record<ModuleType, string> = {
  anime: "动画",
  comic: "漫画",
  novel: "小说",
  game: "游戏",
  goods: "周边",
  circle: "朋友圈"
};

const sortOptions: Array<{ value: LibrarySort; label: string }> = [
  { value: "recent_updated", label: "新到旧" },
  { value: "oldest_updated", label: "旧到新" },
  { value: "manual", label: "手动" },
  { value: "title", label: "标题" },
  { value: "rating_desc", label: "高分" }
];

function parseSort(sort?: string): LibrarySort {
  return sort === "oldest_updated" || sort === "manual" || sort === "title" || sort === "rating_desc" ? sort : "recent_updated";
}

function normalizeSearchQuery(q?: string): string | undefined {
  const value = q?.replace(/\s+/g, " ").trim();
  return value ? value.slice(0, 80) : undefined;
}

function buildFolderHref(module: ModuleType, folderId: string, input: { sort?: LibrarySort; q?: string }) {
  const params = new URLSearchParams();
  if (input.sort && input.sort !== "recent_updated") {
    params.set("sort", input.sort);
  }
  if (input.q) {
    params.set("q", input.q);
  }
  const query = params.toString();
  return `/library/${module}/folder/${folderId}${query ? `?${query}` : ""}`;
}

export default async function LibraryFolderPage({
  params,
  searchParams
}: {
  params: Promise<{ category: string; folderId: string }>;
  searchParams: SearchParams;
}) {
  const { category, folderId } = await params;
  if (!modules.includes(category as ModuleType)) {
    notFound();
  }
  const module = category as ModuleType;
  const query = await searchParams;
  const sort = parseSort(query.sort);
  const searchQuery = normalizeSearchQuery(query.q);
  const folders = await fetchLibraryFolders(module).catch(() => []);
  const folder = folders.find((entry) => entry.id === folderId);
  if (!folder) {
    notFound();
  }
  const cards = await getLibraryFolderCards(module, folderId, sort, { q: searchQuery });
  const folderOptions: LibraryFolderOption[] = folders.filter((entry) => entry.id !== folderId);

  return (
    <div className="space-y-6">
      <section className="rounded-[34px] bg-[#09101d]/96 p-5 shadow-[0_24px_90px_-48px_rgba(15,23,42,0.95)] sm:p-6">
        <Link href={`/library/${module}`} className="inline-flex items-center gap-2 text-xs text-sky-300 hover:text-sky-200">
          <FaIcon name="chevron-left" className="h-3 w-3" />
          {moduleLabels[module]}书架
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">{folder.name}</h1>
            <p className="mt-2 text-sm text-slate-400">{folder.itemCount} 个本地条目</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <LibraryFolderJsonControls module={module} folderId={folder.id} />
            <LibraryFolderDeleteButton module={module} folderId={folder.id} folderName={folder.name} returnTo={`/library/${module}`} />
            <LibraryFolderCreateForm module={module} />
          </div>
        </div>
        <form action={`/library/${module}/folder/${folder.id}`} className="mt-5 flex flex-wrap gap-2">
          {sort !== "recent_updated" ? <input type="hidden" name="sort" value={sort} /> : null}
          <input
            name="q"
            defaultValue={searchQuery}
            className="focus-ring min-h-10 min-w-0 flex-1 rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm text-slate-100 placeholder:text-slate-600"
            placeholder="搜标题、作者或标签"
          />
          <button type="submit" className="focus-ring inline-flex min-h-10 items-center rounded-full bg-white px-4 text-sm font-medium text-slate-950 hover:bg-slate-200">
            搜索
          </button>
          {searchQuery ? (
            <Link href={`/library/${module}/folder/${folder.id}`} className="focus-ring inline-flex min-h-10 items-center rounded-full px-4 text-sm text-slate-400 hover:bg-white/[0.06]">
              清空
            </Link>
          ) : null}
        </form>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          {sortOptions.map((option) => (
            <Link
              key={option.value}
              href={buildFolderHref(module, folder.id, { sort: option.value, q: searchQuery })}
              className={`focus-ring inline-flex min-h-9 items-center rounded-full px-3 transition ${
                sort === option.value
                  ? "bg-cyan-200 text-[#06121f]"
                  : "border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
              }`}
            >
              {option.label}
            </Link>
          ))}
        </div>
      </section>

      {folder.sourceSync ? (
        <LibraryFolderSourceSyncButton module={module} folderId={folder.id} sourceSync={folder.sourceSync} />
      ) : null}

      {cards.length > 0 ? (
        sort === "manual" ? (
          <LibraryFolderManualOrderGrid module={module} folderId={folder.id} cards={cards} />
        ) : (
          <SelectableLibraryGrid module={module} cards={cards} folders={folderOptions} />
        )
      ) : (
        <section className="rounded-[30px] bg-[#0b1120]/92 p-8 text-center">
          <h2 className="text-lg font-semibold text-white">这个目录还是空的</h2>
          <p className="mt-2 text-sm text-slate-400">{searchQuery ? "换个关键词再试试。" : "回到本地书架选择条目，然后加入这个目录。"}</p>
        </section>
      )}
    </div>
  );
}
