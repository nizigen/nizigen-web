"use client";

import { useMemo, useRef, useState } from "react";
import {
  bulkAddAlbumReferencesAction,
  bulkPurgeAlbumAssetsAction,
  bulkRestoreAlbumAssetsAction,
  bulkTrashAlbumAssetsAction
} from "@/app/album/actions";
import { AlbumAssetVm } from "@/modules/album/services/album-service";

type CustomFolderOption = {
  id: string;
  name: string;
};

function pickAspect(index: number): string {
  const aspects = [
    "aspect-[4/5]",
    "aspect-[1/1.28]",
    "aspect-[4/4.8]",
    "aspect-[1/1.18]",
    "aspect-[4/4.2]"
  ];
  return aspects[index % aspects.length] ?? "aspect-[4/5]";
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="h-4 w-4">
      <path d="m5 10 3 3 7-7" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function SelectIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path d="M9 12.75 11.25 15 15 9.75" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      <rect x="4.5" y="4.5" width="15" height="15" rx="3.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function AlbumActionButton({
  children,
  tone = "default",
  type = "button",
  onClick
}: {
  children: React.ReactNode;
  tone?: "default" | "danger";
  type?: "button" | "submit";
  onClick?: () => void;
}) {
  const toneClass =
    tone === "danger"
      ? "bg-rose-500 text-white hover:bg-rose-400"
      : "bg-white text-slate-950 hover:bg-slate-200";
  return (
    <button
      type={type}
      onClick={onClick}
      className={`focus-ring inline-flex min-h-11 items-center justify-center rounded-full px-4 text-sm font-medium transition ${toneClass}`}
    >
      {children}
    </button>
  );
}

export function SelectableAlbumMasonry({
  items,
  returnPath,
  mode,
  customFolders = []
}: {
  items: AlbumAssetVm[];
  returnPath: string;
  mode: "active" | "trash";
  customFolders?: CustomFolderOption[];
}) {
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [folderPickerOpen, setFolderPickerOpen] = useState(false);
  const timerRef = useRef<number | null>(null);

  const selectedIdsJson = useMemo(() => JSON.stringify(selectedIds), [selectedIds]);
  const selectedCount = selectedIds.length;
  const allSelected = items.length > 0 && selectedIds.length === items.length;

  function cancelPressTimer() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  function toggleSelect(id: string) {
    setSelectedIds((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));
  }

  function enterSelection(id?: string) {
    setSelectionMode(true);
    if (id) {
      setSelectedIds((current) => (current.includes(id) ? current : [...current, id]));
    }
  }

  function exitSelection() {
    setSelectionMode(false);
    setSelectedIds([]);
    setFolderPickerOpen(false);
  }

  function toggleSelectAll() {
    setSelectedIds((current) => (current.length === items.length ? [] : items.map((item) => item.id)));
  }

  function handlePointerDown(id: string) {
    if (selectionMode) {
      return;
    }
    cancelPressTimer();
    timerRef.current = window.setTimeout(() => {
      enterSelection(id);
    }, 320);
  }

  function handlePointerUp() {
    cancelPressTimer();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {selectionMode ? `已选 ${selectedCount} 项` : "长按图片进入选择，也可以点右侧“选择”开始多选。"}
        </p>
        <div className="flex items-center gap-2">
          {selectionMode ? (
            <button
              type="button"
              onClick={toggleSelectAll}
              className="focus-ring inline-flex min-h-10 items-center rounded-full border border-white/12 bg-white/[0.04] px-4 text-sm text-slate-100 transition hover:bg-white/[0.08]"
            >
              {allSelected ? "取消全选" : "全选"}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => (selectionMode ? exitSelection() : enterSelection())}
            className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 text-sm text-slate-100 transition hover:bg-white/[0.08]"
          >
            <SelectIcon />
            {selectionMode ? "取消选择" : "选择"}
          </button>
        </div>
      </div>

      <section className="columns-2 gap-1 md:columns-3 xl:columns-5">
        {items.map((item, index) => {
          const selected = selectedIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              data-testid="album-masonry-item"
              aria-pressed={selected}
              onContextMenu={(event) => {
                event.preventDefault();
                enterSelection(item.id);
              }}
              onPointerDown={() => handlePointerDown(item.id)}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              onClick={() => {
                if (selectionMode) {
                  toggleSelect(item.id);
                }
              }}
              className={`group relative mb-1 block w-full break-inside-avoid overflow-hidden rounded-[2px] bg-[#111318] text-left ${
                selectionMode ? "cursor-pointer" : "cursor-default"
              }`}
            >
              <div className={`${pickAspect(index)} overflow-hidden`}>
                {item.url ? (
                  <img src={item.url} alt={item.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="h-full w-full bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.12),_transparent_55%),linear-gradient(180deg,#1b2130,#10141d)]" />
                )}
              </div>
              {selectionMode ? (
                <>
                  <div className={`absolute inset-0 transition ${selected ? "bg-sky-500/18" : "bg-slate-950/16"}`} />
                  <span
                    className={`absolute right-3 top-3 inline-flex h-6 w-6 items-center justify-center rounded-full border ${
                      selected ? "border-sky-300 bg-sky-400 text-slate-950" : "border-white/35 bg-slate-950/55 text-transparent"
                    }`}
                  >
                    <CheckIcon />
                  </span>
                </>
              ) : null}
            </button>
          );
        })}
      </section>

      {selectionMode && selectedCount > 0 ? (
        <>
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0a0d14]/96 px-4 pb-[calc(env(safe-area-inset-bottom)+16px)] pt-3 backdrop-blur-xl">
            <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-3">
              <span className="text-sm text-slate-300">{`已选择 ${selectedCount} 张`}</span>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                {mode === "active" ? (
                  <>
                    <AlbumActionButton onClick={() => setFolderPickerOpen(true)}>加入相册</AlbumActionButton>
                    <form action={bulkTrashAlbumAssetsAction}>
                      <input type="hidden" name="ids" value={selectedIdsJson} />
                      <input type="hidden" name="returnPath" value={returnPath} />
                      <AlbumActionButton type="submit" tone="danger">
                        移到回收站
                      </AlbumActionButton>
                    </form>
                  </>
                ) : (
                  <>
                    <form action={bulkRestoreAlbumAssetsAction}>
                      <input type="hidden" name="ids" value={selectedIdsJson} />
                      <input type="hidden" name="returnPath" value={returnPath} />
                      <AlbumActionButton type="submit">恢复</AlbumActionButton>
                    </form>
                    <form action={bulkPurgeAlbumAssetsAction}>
                      <input type="hidden" name="ids" value={selectedIdsJson} />
                      <input type="hidden" name="returnPath" value={returnPath} />
                      <AlbumActionButton type="submit" tone="danger">
                        永久删除
                      </AlbumActionButton>
                    </form>
                  </>
                )}
              </div>
            </div>
          </div>

          {mode === "active" && folderPickerOpen ? (
            <div className="fixed inset-0 z-50 flex items-end bg-slate-950/60 p-3 sm:items-center sm:justify-center sm:p-6">
              <div className="w-full max-w-md rounded-[28px] bg-[#0b1120] p-4 shadow-[0_24px_80px_-36px_rgba(15,23,42,0.95)]">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-white">加入到相册</h3>
                    <p className="mt-1 text-sm text-slate-400">把选中的图片放进你的自定义相册里。</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFolderPickerOpen(false)}
                    className="focus-ring rounded-full bg-white/[0.06] px-3 py-2 text-sm text-slate-300"
                  >
                    关闭
                  </button>
                </div>
                <div className="mt-4 space-y-2">
                  {customFolders.length > 0 ? (
                    customFolders.map((folder) => (
                      <form key={folder.id} action={bulkAddAlbumReferencesAction}>
                        <input type="hidden" name="ids" value={selectedIdsJson} />
                        <input type="hidden" name="folderId" value={folder.id} />
                        <input type="hidden" name="returnPath" value={returnPath} />
                        <button
                          type="submit"
                          className="focus-ring flex min-h-12 w-full items-center justify-between rounded-2xl bg-white/[0.04] px-4 text-left text-sm text-slate-100 transition hover:bg-white/[0.08]"
                        >
                          <span>{folder.name}</span>
                          <span className="text-slate-500">加入</span>
                        </button>
                      </form>
                    ))
                  ) : (
                    <div className="rounded-2xl bg-white/[0.04] px-4 py-5 text-sm text-slate-400">还没有自定义相册，先回相册首页新建一个吧。</div>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
