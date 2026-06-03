import Link from "next/link";
import { notFound } from "next/navigation";
import { LibraryFolderDeleteButton } from "@/components/library/LibraryFolderDeleteButton";
import { LibraryFolderCreateForm } from "@/components/library/LibraryFolderCreateForm";
import { SelectableLibraryGrid, type LibraryFolderOption } from "@/components/library/LibrarySelectionControls";
import { FaIcon } from "@/components/ui/FaIcon";
import { ModuleType } from "@/domain/entities/common";
import { fetchLibraryFolders } from "@/modules/library/api/library-api";
import { getLibraryFolderCards, LibrarySort } from "@/modules/library/services/library-service";

type SearchParams = Promise<{ sort?: string }>;

const modules: ModuleType[] = ["anime", "comic", "novel", "game", "goods"];

const moduleLabels: Record<ModuleType, string> = {
  anime: "动画",
  comic: "漫画",
  novel: "小说",
  game: "游戏",
  goods: "周边",
  circle: "朋友圈"
};

function parseSort(sort?: string): LibrarySort {
  return sort === "title" || sort === "rating_desc" ? sort : "recent_updated";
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
  const folders = await fetchLibraryFolders(module).catch(() => []);
  const folder = folders.find((entry) => entry.id === folderId);
  if (!folder) {
    notFound();
  }
  const cards = await getLibraryFolderCards(module, folderId, sort, {});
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
            <LibraryFolderDeleteButton module={module} folderId={folder.id} folderName={folder.name} returnTo={`/library/${module}`} />
            <LibraryFolderCreateForm module={module} />
          </div>
        </div>
      </section>

      {cards.length > 0 ? (
        <SelectableLibraryGrid module={module} cards={cards} folders={folderOptions} />
      ) : (
        <section className="rounded-[30px] bg-[#0b1120]/92 p-8 text-center">
          <h2 className="text-lg font-semibold text-white">这个目录还是空的</h2>
          <p className="mt-2 text-sm text-slate-400">回到本地书架选择条目，然后移动到这里。</p>
        </section>
      )}
    </div>
  );
}
