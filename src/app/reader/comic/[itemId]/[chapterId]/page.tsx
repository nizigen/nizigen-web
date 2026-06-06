import Link from "next/link";
import { ComicReader } from "@/components/comic/ComicReader";
import { fetchComicChapter } from "@/modules/comic/api/comic-api";

type RouteParams = Promise<{ itemId: string; chapterId: string }>;
type RouteSearchParams = Promise<{ source?: string; sourceItemId?: string; chapter?: string }>;

function parseChapterNumber(value: string | undefined): number {
  if (!value) {
    return 1;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export default async function ComicReaderPage({
  params,
  searchParams
}: {
  params: RouteParams;
  searchParams: RouteSearchParams;
}) {
  const { itemId, chapterId } = await params;
  const query = await searchParams;
  const source = typeof query.source === "string" ? query.source : "";
  const sourceItemId = typeof query.sourceItemId === "string" ? query.sourceItemId : "";
  const chapterNumber = parseChapterNumber(query.chapter);
  const backHref = `/detail/comic/${itemId}`;

  if (!source || !sourceItemId || !chapterId) {
    return (
      <div className="surface-base m-4 space-y-3 rounded-card p-5">
        <h1 className="text-lg font-semibold">这一章打不开</h1>
        <p className="text-sm text-slate-300">缺少来源信息，请回到详情页重新进入阅读。</p>
        <Link href={backHref} className="focus-ring btn-secondary inline-flex px-3 py-1.5 text-sm">
          返回详情
        </Link>
      </div>
    );
  }

  let manifest: Awaited<ReturnType<typeof fetchComicChapter>>;
  try {
    manifest = await fetchComicChapter(source, sourceItemId, chapterId);
  } catch {
    return (
      <div className="surface-base m-4 space-y-3 rounded-card p-5">
        <h1 className="text-lg font-semibold">这一章暂时读不了</h1>
        <p className="text-sm text-slate-300">来源页面暂时拉不到，可能需要重新登录这个来源账号，稍后再试。</p>
        <Link href={backHref} className="focus-ring btn-secondary inline-flex px-3 py-1.5 text-sm">
          返回详情
        </Link>
      </div>
    );
  }

  return (
    <ComicReader
      itemId={itemId}
      chapterId={chapterId}
      chapterNumber={chapterNumber}
      manifest={manifest}
      backHref={backHref}
    />
  );
}
