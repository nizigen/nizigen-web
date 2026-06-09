"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { submitComicReadingProgressAction } from "@/app/detail/actions";
import { FaIcon } from "@/components/ui/FaIcon";
import type { ModuleType } from "@/domain/entities/common";
import type { ComicChapterManifest, ComicImageFavoriteApi } from "@/modules/comic/api/comic-api";
import {
  buildReaderImageFavoriteDraft,
  DEFAULT_READER_PREFERENCES,
  READER_PREFERENCES_STORAGE_KEY,
  manifestToReaderPages,
  orderPagesForDisplay,
  parseReaderPreferences,
  toggleReaderDirection,
  toggleReaderMode,
  type ReaderChapterNavigation,
  type ReaderDirection,
  type ReaderMode
} from "@/modules/comic/reader/reader-preferences";

const PROGRESS_DEBOUNCE_MS = 1200;

export function ComicReader({
  itemId,
  chapterId,
  chapterNumber,
  manifest,
  backHref,
  chapterNavigation,
  source,
  sourceItemId,
  initialImageFavorites
}: {
  itemId: string;
  chapterId: string;
  chapterNumber: number;
  manifest: ComicChapterManifest;
  backHref: string;
  chapterNavigation: ReaderChapterNavigation;
  source?: string;
  sourceItemId?: string;
  initialImageFavorites: ComicImageFavoriteApi[];
}) {
  const pages = useMemo(() => manifestToReaderPages(manifest), [manifest]);
  const [mode, setMode] = useState<ReaderMode>(DEFAULT_READER_PREFERENCES.mode);
  const [direction, setDirection] = useState<ReaderDirection>(DEFAULT_READER_PREFERENCES.direction);
  const [activePage, setActivePage] = useState(0);
  const [favoriteByPage, setFavoriteByPage] = useState(() => new Map(initialImageFavorites.map((favorite) => [favorite.pageIndex, favorite])));
  const [favoritePending, setFavoritePending] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSubmittedPageRef = useRef<number | null>(null);

  useEffect(() => {
    const stored = parseReaderPreferences(window.localStorage.getItem(READER_PREFERENCES_STORAGE_KEY));
    setMode(stored.mode);
    setDirection(stored.direction);
  }, []);

  useEffect(() => {
    window.localStorage.setItem(READER_PREFERENCES_STORAGE_KEY, JSON.stringify({ mode, direction }));
  }, [mode, direction]);

  const displayPages = useMemo(() => orderPagesForDisplay(pages, mode, direction), [pages, mode, direction]);
  const maxPage = pages.length;
  const activeReaderPage = pages.find((page) => page.index === activePage) ?? null;
  const activeFavoriteId = favoriteByPage.get(activePage)?.id ?? null;

  const submitProgress = useCallback(
    (page: number) => {
      lastSubmittedPageRef.current = page;
      void submitComicReadingProgressAction({
        module: "comic" as ModuleType,
        id: itemId,
        current: chapterNumber,
        page,
        maxPage,
        chapterId
      });
    },
    [chapterId, chapterNumber, itemId, maxPage]
  );

  useEffect(() => {
    lastSubmittedPageRef.current = null;
    if (maxPage > 0) {
      submitProgress(0);
    }
  }, [chapterId, maxPage, submitProgress]);

  const writeProgress = useCallback(
    (page: number) => {
      if (lastSubmittedPageRef.current === page) {
        return;
      }
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      debounceRef.current = setTimeout(() => {
        submitProgress(page);
      }, PROGRESS_DEBOUNCE_MS);
    },
    [submitProgress]
  );

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const handlePageVisible = useCallback(
    (pageIndex: number) => {
      setActivePage(pageIndex);
      writeProgress(pageIndex);
    },
    [writeProgress]
  );

  const togglePageFavorite = useCallback(async () => {
    const draft = buildReaderImageFavoriteDraft({
      itemId,
      chapterId,
      chapterNumber,
      page: activeReaderPage,
      source,
      sourceItemId
    });
    if (!draft || favoritePending) {
      return;
    }
    setFavoritePending(true);
    try {
      if (activeFavoriteId) {
        const response = await fetch(`/api/v1/comic/image-favorites/${encodeURIComponent(activeFavoriteId)}`, { method: "DELETE" });
        if (!response.ok) {
          return;
        }
        setFavoriteByPage((current) => {
          const next = new Map(current);
          next.delete(draft.pageIndex);
          return next;
        });
        return;
      }
      const response = await fetch("/api/v1/comic/image-favorites", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(draft)
      });
      if (!response.ok) {
        return;
      }
      const payload = (await response.json()) as { data?: ComicImageFavoriteApi };
      if (!payload.data?.id) {
        return;
      }
      const favorite = payload.data;
      setFavoriteByPage((current) => {
        const next = new Map(current);
        next.set(draft.pageIndex, favorite);
        return next;
      });
    } finally {
      setFavoritePending(false);
    }
  }, [activeFavoriteId, activeReaderPage, chapterId, chapterNumber, favoritePending, itemId, source, sourceItemId]);

  return (
    <div className="flex min-h-screen flex-col gap-3 bg-[#05070d] text-slate-100">
      <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#05070d]/95 px-4 py-3 backdrop-blur">
        <Link
          href={backHref}
          className="focus-ring inline-flex min-h-9 items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 text-sm text-slate-100 transition hover:bg-white/[0.09]"
        >
          返回详情
        </Link>
        <span className="text-xs text-slate-400">
          第 {chapterNumber} 章 · {maxPage > 0 ? `${activePage + 1}/${maxPage}` : "无页面"}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePageFavorite}
            disabled={!activeReaderPage || favoritePending}
            className={`focus-ring inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
              activeFavoriteId
                ? "border-amber-300/30 bg-amber-300/15 text-amber-100 hover:bg-amber-300/20"
                : "border-white/10 bg-white/[0.05] text-slate-100 hover:bg-white/[0.1]"
            }`}
            aria-pressed={Boolean(activeFavoriteId)}
          >
            <FaIcon name="bookmark" className="h-3.5 w-3.5" />
            {activeFavoriteId ? "已收藏" : "收藏本页"}
          </button>
          <button
            type="button"
            onClick={() => setMode((value) => toggleReaderMode(value))}
            className="focus-ring rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold transition hover:bg-white/[0.1]"
          >
            {mode === "vertical" ? "竖向滚动" : "横向翻页"}
          </button>
          {mode === "horizontal" ? (
            <button
              type="button"
              onClick={() => setDirection((value) => toggleReaderDirection(value))}
              className="focus-ring rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold transition hover:bg-white/[0.1]"
            >
              {direction === "ltr" ? "从左到右" : "从右到左"}
            </button>
          ) : null}
        </div>
      </header>

      {maxPage === 0 ? (
        <div className="m-4 rounded-2xl border border-white/8 bg-white/[0.03] p-6 text-center text-sm text-slate-300">
          这一章暂时拉不到页面，稍后再试或回到详情重新进入。
        </div>
      ) : mode === "vertical" ? (
        <div className="mx-auto flex w-full max-w-3xl flex-col">
          {displayPages.map((page) => (
            <ComicReaderImage
              key={page.index}
              page={page}
              onVisible={() => handlePageVisible(page.index)}
            />
          ))}
        </div>
      ) : (
        <HorizontalPager pages={displayPages} onPageChange={handlePageVisible} />
      )}
      <ReaderImageFavoriteStrip itemId={itemId} favorites={[...favoriteByPage.values()]} />
      <ReaderChapterFooter navigation={chapterNavigation} backHref={backHref} />
    </div>
  );
}

function ReaderImageFavoriteStrip({ itemId, favorites }: { itemId: string; favorites: ComicImageFavoriteApi[] }) {
  if (favorites.length === 0) {
    return null;
  }
  const rows = [...favorites].sort((left, right) => left.pageIndex - right.pageIndex);
  return (
    <section className="mx-auto w-full max-w-3xl px-4 pt-4">
      <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4">
        <h2 className="text-sm font-semibold text-slate-100">本章收藏</h2>
        <Link href={`/library/comic/image-favorites/${itemId}`} className="focus-ring rounded-full px-3 py-1 text-xs text-slate-300 hover:bg-white/[0.06]">
          查看本作收藏
        </Link>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
        {rows.map((favorite) => (
          <a
            key={favorite.id}
            href={favorite.imageUrl}
            className="focus-ring overflow-hidden rounded-lg border border-white/10 bg-white/[0.04]"
            aria-label={`打开第 ${favorite.pageIndex + 1} 页收藏图`}
          >
            <img src={favorite.imageUrl} alt={`第 ${favorite.pageIndex + 1} 页收藏`} className="aspect-[3/4] w-full object-cover" loading="lazy" />
          </a>
        ))}
      </div>
    </section>
  );
}

function ReaderChapterFooter({
  navigation,
  backHref
}: {
  navigation: ReaderChapterNavigation;
  backHref: string;
}) {
  return (
    <footer className="mx-auto grid w-full max-w-3xl grid-cols-2 gap-2 px-4 pb-8 pt-4 sm:grid-cols-[1fr_auto_1fr]">
      <ReaderChapterLink direction="previous" item={navigation.previous} />
      <Link
        href={backHref}
        className="focus-ring col-span-2 inline-flex min-h-11 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] px-3 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.08] sm:col-span-1"
      >
        返回详情
      </Link>
      <ReaderChapterLink direction="next" item={navigation.next} />
    </footer>
  );
}

function ReaderChapterLink({
  direction,
  item
}: {
  direction: "previous" | "next";
  item: ReaderChapterNavigation["previous"];
}) {
  const isPrevious = direction === "previous";
  const label = isPrevious ? "上一话" : "下一话";
  const icon = <FaIcon name={isPrevious ? "chevron-left" : "chevron-right"} className="h-3.5 w-3.5 shrink-0" />;
  const content = (
    <>
      {isPrevious ? icon : null}
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block truncate text-xs text-slate-400">{item ? item.title : "没有更多章节"}</span>
      </span>
      {isPrevious ? null : icon}
    </>
  );
  const className = `focus-ring inline-flex min-h-14 min-w-0 items-center gap-2 rounded-lg border px-3 text-slate-100 transition ${
    isPrevious ? "justify-start" : "justify-end text-right"
  }`;

  if (!item) {
    return (
      <span className={`${className} border-white/[0.04] bg-white/[0.02] text-slate-600`}>
        {content}
      </span>
    );
  }
  return (
    <Link href={item.href} className={`${className} border-white/10 bg-white/[0.05] hover:bg-white/[0.1]`}>
      {content}
    </Link>
  );
}

function ComicReaderImage({
  page,
  onVisible
}: {
  page: { index: number; imageUrl: string };
  onVisible: () => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            onVisible();
          }
        }
      },
      { threshold: 0.5 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [onVisible]);

  return (
    <div ref={ref}>
      <img src={page.imageUrl} alt={`第 ${page.index + 1} 页`} className="block w-full" loading="lazy" decoding="async" />
    </div>
  );
}

function HorizontalPager({
  pages,
  onPageChange
}: {
  pages: Array<{ index: number; imageUrl: string }>;
  onPageChange: (pageIndex: number) => void;
}) {
  const [position, setPosition] = useState(0);
  const clamped = Math.min(position, pages.length - 1);
  const current = pages[clamped];
  const nextImageUrl = pages[clamped + 1]?.imageUrl;

  useEffect(() => {
    if (current) {
      onPageChange(current.index);
    }
  }, [current, onPageChange]);

  if (!current) {
    return null;
  }

  return (
    <div className="relative mx-auto flex w-full max-w-3xl flex-1 items-center justify-center">
      <button
        type="button"
        aria-label="上一页"
        onClick={() => setPosition((value) => Math.max(0, value - 1))}
        className="focus-ring absolute left-0 top-0 z-10 h-full w-1/3 cursor-w-resize"
      />
      <img src={current.imageUrl} alt={`第 ${current.index + 1} 页`} className="max-h-screen w-auto object-contain" decoding="async" />
      {nextImageUrl ? <link rel="preload" as="image" href={nextImageUrl} /> : null}
      <button
        type="button"
        aria-label="下一页"
        onClick={() => setPosition((value) => Math.min(pages.length - 1, value + 1))}
        className="focus-ring absolute right-0 top-0 z-10 h-full w-1/3 cursor-e-resize"
      />
    </div>
  );
}
