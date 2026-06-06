"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { submitComicReadingProgressAction } from "@/app/detail/actions";
import type { ModuleType } from "@/domain/entities/common";
import type { ComicChapterManifest } from "@/modules/comic/api/comic-api";
import {
  DEFAULT_READER_PREFERENCES,
  READER_PREFERENCES_STORAGE_KEY,
  manifestToReaderPages,
  orderPagesForDisplay,
  parseReaderPreferences,
  toggleReaderDirection,
  toggleReaderMode,
  type ReaderDirection,
  type ReaderMode
} from "@/modules/comic/reader/reader-preferences";

const PROGRESS_DEBOUNCE_MS = 1200;

export function ComicReader({
  itemId,
  chapterId,
  chapterNumber,
  manifest,
  backHref
}: {
  itemId: string;
  chapterId: string;
  chapterNumber: number;
  manifest: ComicChapterManifest;
  backHref: string;
}) {
  const router = useRouter();
  const pages = useMemo(() => manifestToReaderPages(manifest), [manifest]);
  const [mode, setMode] = useState<ReaderMode>(DEFAULT_READER_PREFERENCES.mode);
  const [direction, setDirection] = useState<ReaderDirection>(DEFAULT_READER_PREFERENCES.direction);
  const [activePage, setActivePage] = useState(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const writeProgress = useCallback(
    (page: number) => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      debounceRef.current = setTimeout(() => {
        void submitComicReadingProgressAction({
          module: "comic" as ModuleType,
          id: itemId,
          current: chapterNumber,
          page,
          maxPage,
          chapterId
        });
      }, PROGRESS_DEBOUNCE_MS);
    },
    [chapterId, chapterNumber, itemId, maxPage]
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

  return (
    <div className="flex min-h-screen flex-col gap-3 bg-[#05070d] text-slate-100">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/10 bg-[#05070d]/95 px-4 py-3 backdrop-blur">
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
          <button
            type="button"
            onClick={() => router.refresh()}
            className="focus-ring rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold transition hover:bg-white/[0.1]"
          >
            刷新
          </button>
        </div>
      </header>

      {maxPage === 0 ? (
        <div className="m-4 rounded-2xl border border-white/8 bg-white/[0.03] p-6 text-center text-sm text-slate-300">
          这一章暂时拉不到页面，稍后再试或回到详情重新进入。
        </div>
      ) : mode === "vertical" ? (
        <div className="mx-auto flex w-full max-w-3xl flex-col">
          {displayPages.map((page, position) => (
            <ComicReaderImage
              key={page.index}
              page={page}
              nextImageUrl={displayPages[position + 1]?.imageUrl}
              onVisible={() => handlePageVisible(page.index)}
            />
          ))}
        </div>
      ) : (
        <HorizontalPager pages={displayPages} onPageChange={handlePageVisible} />
      )}
    </div>
  );
}

function ComicReaderImage({
  page,
  nextImageUrl,
  onVisible
}: {
  page: { index: number; imageUrl: string };
  nextImageUrl?: string;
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
      {nextImageUrl ? <link rel="preload" as="image" href={nextImageUrl} /> : null}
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
