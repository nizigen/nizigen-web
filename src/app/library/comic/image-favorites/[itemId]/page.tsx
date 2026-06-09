import Link from "next/link";
import { fetchComicImageFavorites } from "@/modules/comic/api/comic-api";
import { groupImageFavoritesByChapter } from "@/modules/comic/reader/image-favorites";

type RouteParams = Promise<{ itemId: string }>;

function chapterLabel(chapterNumber: number | null, chapterId: string): string {
  if (chapterNumber && chapterNumber > 0) {
    return `第 ${chapterNumber} 章`;
  }
  return `章节 ${chapterId}`;
}

export default async function ComicImageFavoritesPage({ params }: { params: RouteParams }) {
  const { itemId } = await params;
  const favorites = await fetchComicImageFavorites({ itemId }).catch(() => []);
  const groups = groupImageFavoritesByChapter(favorites);

  return (
    <main className="min-h-screen bg-[#05070d] px-4 py-6 text-slate-100">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">本作收藏图</h1>
            <p className="mt-1 text-sm text-slate-400">{favorites.length > 0 ? `${favorites.length} 张收藏页` : "还没有收藏过单页图片。"}</p>
          </div>
          <Link href={`/detail/comic/${itemId}`} className="focus-ring rounded-full border border-white/10 bg-white/[0.05] px-3 py-2 text-sm hover:bg-white/[0.09]">
            返回详情
          </Link>
        </div>

        {groups.length === 0 ? (
          <div className="rounded-lg border border-white/10 bg-white/[0.04] p-5 text-sm text-slate-300">在阅读器里打开漫画页，点「收藏本页」后会出现在这里。</div>
        ) : (
          groups.map((group) => (
            <section key={group.chapterId} className="border-t border-white/10 pt-5">
              <h2 className="text-sm font-semibold text-slate-200">{chapterLabel(group.chapterNumber, group.chapterId)}</h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {group.favorites.map((favorite) => (
                  <a key={favorite.id} href={favorite.imageUrl} className="focus-ring overflow-hidden rounded-lg border border-white/10 bg-white/[0.04]">
                    <img src={favorite.imageUrl} alt={`第 ${favorite.pageIndex + 1} 页收藏`} className="aspect-[3/4] w-full object-cover" loading="lazy" />
                    <span className="block px-2 py-2 text-xs text-slate-300">第 {favorite.pageIndex + 1} 页</span>
                  </a>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </main>
  );
}
