"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { bulkDeleteAlbumFoldersAction } from "@/app/album/actions";
import { AlbumCollectionCardBody } from "@/components/album/AlbumGallery";
import { AlbumCollectionVm } from "@/modules/album/services/album-service";

type SelectableCollection = AlbumCollectionVm & {
  id: string;
};

function SelectIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path d="M9 12.75 11.25 15 15 9.75" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      <rect x="4.5" y="4.5" width="15" height="15" rx="3.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="h-4 w-4">
      <path d="m5 10 3 3 7-7" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

export function SelectableAlbumCollectionGrid({
  collections,
  returnPath
}: {
  collections: SelectableCollection[];
  returnPath: string;
}) {
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selectedIdsJson = useMemo(() => JSON.stringify(selectedIds), [selectedIds]);

  function exitSelection() {
    setSelectionMode(false);
    setSelectedIds([]);
  }

  function toggle(id: string) {
    setSelectedIds((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));
  }

  function selectAll() {
    setSelectedIds(collections.map((collection) => collection.id));
  }

  const allSelected = collections.length > 0 && selectedIds.length === collections.length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {selectionMode ? `已选 ${selectedIds.length} 本相册` : "不需要的自定义相册也可以先进入选择态，再一起删除。"}
        </p>
        <div className="flex items-center gap-2">
          {selectionMode ? (
            <button
              type="button"
              onClick={() => (allSelected ? setSelectedIds([]) : selectAll())}
              className="focus-ring inline-flex min-h-10 items-center rounded-full border border-white/12 bg-white/[0.04] px-4 text-sm text-slate-100 transition hover:bg-white/[0.08]"
            >
              {allSelected ? "取消全选" : "全选"}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => (selectionMode ? exitSelection() : setSelectionMode(true))}
            className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 text-sm text-slate-100 transition hover:bg-white/[0.08]"
          >
            <SelectIcon />
            {selectionMode ? "取消选择" : "选择"}
          </button>
        </div>
      </div>

      <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
        {collections.map((collection) => {
          const selected = selectedIds.includes(collection.id);
          return selectionMode ? (
            <button
              key={collection.id}
              type="button"
              onClick={() => toggle(collection.id)}
              className="group relative block text-left"
            >
              <AlbumCollectionCardBody collection={collection} />
              <div className={`absolute inset-0 rounded-[22px] transition ${selected ? "bg-sky-500/18" : "bg-slate-950/10"}`} />
              <span
                className={`absolute right-4 top-4 inline-flex h-7 w-7 items-center justify-center rounded-full border ${
                  selected ? "border-sky-300 bg-sky-400 text-slate-950" : "border-white/35 bg-slate-950/55 text-transparent"
                }`}
              >
                <CheckIcon />
              </span>
            </button>
          ) : (
            <Link key={collection.id} href={collection.href} className="group block">
              <AlbumCollectionCardBody collection={collection} />
            </Link>
          );
        })}
      </div>

      {selectionMode && selectedIds.length > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0a0d14]/96 px-4 pb-[calc(env(safe-area-inset-bottom)+16px)] pt-3 backdrop-blur-xl">
          <div className="mx-auto flex w-full max-w-5xl items-center gap-3">
            <span className="text-sm text-slate-300">{`已选择 ${selectedIds.length} 本相册`}</span>
            <form action={bulkDeleteAlbumFoldersAction} className="ml-auto">
              <input type="hidden" name="ids" value={selectedIdsJson} />
              <input type="hidden" name="returnPath" value={returnPath} />
              <button
                type="submit"
                className="focus-ring inline-flex min-h-11 items-center justify-center rounded-full bg-rose-500 px-4 text-sm font-medium text-white transition hover:bg-rose-400"
              >
                删除相册
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
