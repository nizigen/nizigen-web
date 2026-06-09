import Link from "next/link";
import { ComicReader } from "@/components/comic/ComicReader";
import { ApiClientError } from "@/lib/api/client";
import { fetchComicChapter, fetchComicImageFavorites, fetchLocalComicChapter } from "@/modules/comic/api/comic-api";
import {
  buildLocalReaderChapterNavigation,
  buildReaderChapterNavigation,
  type ReaderChapterNavigation
} from "@/modules/comic/reader/reader-preferences";
import { getDetailVm } from "@/modules/detail/shared/services/detail-service";

type RouteParams = Promise<{ itemId: string; chapterId: string }>;
type RouteSearchParams = Promise<{ source?: string; sourceItemId?: string; chapter?: string }>;
type ReaderDetailVm = Awaited<ReturnType<typeof getDetailVm>>;

function parseChapterNumber(value: string | undefined): number {
  if (!value) {
    return 1;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function inferChapterNumber(vm: ReaderDetailVm, chapterId: string, fallback: number): number {
  const matched = vm?.episodes?.find((chapter) => chapter.sourceChapterId === chapterId);
  return matched?.sort && matched.sort > 0 ? matched.sort : fallback;
}

function readReaderErrorCopy(error: unknown): { title: string; body: string; showSourceSettings: boolean } {
  const code = error instanceof ApiClientError ? error.code ?? error.message : null;
  if (code === "COMIC_CHAPTER_NOT_DOWNLOADED") {
    return {
      title: "这一章还没有下载到本地",
      body: "本地阅读只会打开已经下载完成的章节。请回到下载管理确认这一章已经完成，或从详情页重新进入在线阅读。",
      showSourceSettings: false
    };
  }
  if (code === "COPY_MANGA_DEVICE_RESTRICTED") {
    return {
      title: "拷贝漫画暂时不给这次会话出图",
      body: "来源返回了设备或账号限制，不是前端图片代理 404。请到来源设置里重新登录拷贝漫画账号，或等来源解除当前会话限制后再试。",
      showSourceSettings: true
    };
  }
  if (code === "SOURCE_CHAPTER_IMAGES_UNAVAILABLE") {
    return {
      title: "这一章暂时没有图片列表",
      body: "来源返回了章节入口，但没有给出可读取的页面图片；稍后刷新，或回到详情重新同步章节。",
      showSourceSettings: true
    };
  }
  return {
    title: "这一章暂时读不了",
    body: "来源页面暂时拉不到，可能需要重新登录这个来源账号，稍后再试。",
    showSourceSettings: true
  };
}

async function readChapterNavigation(input: {
  vm: ReaderDetailVm;
  itemId: string;
  source?: string;
  sourceItemId?: string;
  chapterId: string;
  chapterNumber: number;
}): Promise<ReaderChapterNavigation> {
  const vm = input.vm;
  if (!vm?.episodes) {
    return { previous: null, next: null };
  }
  if (!input.source || !input.sourceItemId) {
    return buildLocalReaderChapterNavigation({
      itemId: input.itemId,
      currentChapterId: input.chapterId,
      currentChapterNumber: input.chapterNumber,
      chapters: vm.episodes
    });
  }
  if (vm.source !== input.source || vm.sourceItemId !== input.sourceItemId) {
    return { previous: null, next: null };
  }
  return buildReaderChapterNavigation({
    itemId: input.itemId,
    source: input.source,
    sourceItemId: input.sourceItemId,
    currentChapterId: input.chapterId,
    currentChapterNumber: input.chapterNumber,
    chapters: vm.episodes
  });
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
  const queryChapterNumber = parseChapterNumber(query.chapter);
  const backHref = `/detail/comic/${itemId}`;

  if (!chapterId) {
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

  const detailVm = await getDetailVm("test_user_a", "comic", itemId).catch(() => null);
  const chapterNumber = inferChapterNumber(detailVm, chapterId, queryChapterNumber);
  let manifest: Awaited<ReturnType<typeof fetchComicChapter>>;
  try {
    manifest = source && sourceItemId ? await fetchComicChapter(source, sourceItemId, chapterId, itemId) : await fetchLocalComicChapter(itemId, chapterId);
  } catch (error) {
    const errorCopy = readReaderErrorCopy(error);
    return (
      <div className="surface-base m-4 space-y-3 rounded-card p-5">
        <h1 className="text-lg font-semibold">{errorCopy.title}</h1>
        <p className="text-sm text-slate-300">{errorCopy.body}</p>
        {errorCopy.showSourceSettings ? (
          <Link href="/settings?tab=discoverSources" className="focus-ring btn-secondary inline-flex px-3 py-1.5 text-sm">
            去来源设置
          </Link>
        ) : null}
        <Link href={backHref} className="focus-ring btn-secondary inline-flex px-3 py-1.5 text-sm">
          返回详情
        </Link>
      </div>
    );
  }
  const chapterNavigation = await readChapterNavigation({ vm: detailVm, itemId, source, sourceItemId, chapterId, chapterNumber });
  const imageFavorites = await fetchComicImageFavorites({ itemId, chapterId }).catch(() => []);

  return (
    <ComicReader
      itemId={itemId}
      chapterId={chapterId}
      chapterNumber={chapterNumber}
      manifest={manifest}
      backHref={backHref}
      chapterNavigation={chapterNavigation}
      source={source || undefined}
      sourceItemId={sourceItemId || undefined}
      initialImageFavorites={imageFavorites}
    />
  );
}
