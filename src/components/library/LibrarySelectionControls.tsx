"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { bulkImportCloudFavoritesAction, moveLibraryItemsAction } from "@/app/library/actions";
import { CloudFavoriteSaveButton } from "@/components/library/CloudFavoriteSaveButton";
import { LibraryCard } from "@/components/library/LibraryCard";
import { FaIcon, type FaIconName } from "@/components/ui/FaIcon";
import { ModuleType } from "@/domain/entities/common";
import { DiscoverItem } from "@/modules/discover/core/types";
import { LibraryCardVm } from "@/modules/library/services/library-service";

export type LibraryFolderOption = {
  id: string;
  name: string;
  itemCount: number;
};

type BulkAction = {
  label: string;
  icon: FaIconName;
  onClick: () => void;
};

function LibraryActionButton({
  children,
  type = "button",
  onClick
}: {
  children: React.ReactNode;
  type?: "button" | "submit";
  onClick?: () => void;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      className="focus-ring inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-white px-4 text-sm font-medium text-slate-950 transition hover:bg-slate-200"
    >
      {children}
    </button>
  );
}

function FolderPickerDialog({
  open,
  selectedCount,
  title,
  description,
  emptyText,
  folders,
  onClose,
  renderFolderForm
}: {
  open: boolean;
  selectedCount: number;
  title: string;
  description: string;
  emptyText: string;
  folders: LibraryFolderOption[];
  onClose: () => void;
  renderFolderForm: (folder: LibraryFolderOption) => React.ReactNode;
}) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-slate-950/60 p-3 sm:items-center sm:justify-center sm:p-6">
      <div className="w-full max-w-md rounded-[28px] bg-[#0b1120] p-4 shadow-[0_24px_80px_-36px_rgba(15,23,42,0.95)]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-slate-100">
              <FaIcon name="folder" className="h-4 w-4 text-sky-300" />
              <h3 className="text-lg font-semibold text-white">{title}</h3>
            </div>
            <p className="mt-1 text-sm text-slate-400">{`${description} 已选择 ${selectedCount} 项。`}</p>
          </div>
          <button
            type="button"
            aria-label="关闭"
            onClick={onClose}
            className="focus-ring inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-slate-300 transition hover:bg-white/[0.1]"
          >
            <FaIcon name="xmark" />
          </button>
        </div>
        <div className="mt-4 space-y-2">
          {folders.length > 0 ? (
            folders.map((folder) => renderFolderForm(folder))
          ) : (
            <div className="rounded-2xl bg-white/[0.04] px-4 py-5 text-sm text-slate-400">{emptyText}</div>
          )}
        </div>
      </div>
    </div>
  );
}

export function SelectableLibraryGrid({
  module,
  cards,
  folders
}: {
  module: ModuleType;
  cards: LibraryCardVm[];
  folders: LibraryFolderOption[];
}) {
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [folderPickerOpen, setFolderPickerOpen] = useState(false);
  const selectedIdsJson = useMemo(() => JSON.stringify(selectedIds), [selectedIds]);
  const allSelected = cards.length > 0 && selectedIds.length === cards.length;

  function exitSelection() {
    setSelectionMode(false);
    setSelectedIds([]);
    setFolderPickerOpen(false);
  }

  function toggle(id: string) {
    setSelectedIds((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));
  }

  return (
    <div className="space-y-4">
      <SelectionHeader
        selectionMode={selectionMode}
        selectedCount={selectedIds.length}
        allSelected={allSelected}
        hint="进入选择态后可以批量移动到本地目录。"
        bulkAction={
          selectedIds.length > 0
            ? {
                label: "移到目录",
                icon: "object-group",
                onClick: () => setFolderPickerOpen(true)
              }
            : undefined
        }
        onToggleMode={() => (selectionMode ? exitSelection() : setSelectionMode(true))}
        onToggleAll={() => setSelectedIds(allSelected ? [] : cards.map((card) => card.id))}
      />
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6">
        {cards.map((card) => {
          const selected = selectedIds.includes(card.id);
          return selectionMode ? (
            <button key={card.id} type="button" onClick={() => toggle(card.id)} className="group relative block text-left">
              <LibraryCard card={card} inert />
              <SelectionOverlay selected={selected} />
            </button>
          ) : (
            <LibraryCard key={card.id} card={card} />
          );
        })}
      </section>

      <FolderPickerDialog
        open={selectionMode && selectedIds.length > 0 && folderPickerOpen}
        selectedCount={selectedIds.length}
        title="移动到目录"
        description="把选中的内容移动进本地内容库目录。"
        emptyText="还没有本地目录，先在本地页顶部创建一个。"
        folders={folders}
        onClose={() => setFolderPickerOpen(false)}
        renderFolderForm={(folder) => (
          <form key={folder.id} action={moveLibraryItemsAction}>
            <input type="hidden" name="module" value={module} />
            <input type="hidden" name="ids" value={selectedIdsJson} />
            <input type="hidden" name="folderId" value={folder.id} />
            <FolderSubmit folder={folder} actionLabel="移动" icon="object-group" />
          </form>
        )}
      />
    </div>
  );
}

function SelectionHeader({
  selectionMode,
  selectedCount,
  allSelected,
  hint,
  bulkAction,
  onToggleMode,
  onToggleAll
}: {
  selectionMode: boolean;
  selectedCount: number;
  allSelected: boolean;
  hint: string;
  bulkAction?: BulkAction;
  onToggleMode: () => void;
  onToggleAll: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-slate-500">{selectionMode ? `已选择 ${selectedCount} 项` : hint}</p>
      <div className="flex flex-wrap items-center gap-2">
        {selectionMode && bulkAction ? (
          <LibraryActionButton onClick={bulkAction.onClick}>
            <FaIcon name={bulkAction.icon} />
            {bulkAction.label}
          </LibraryActionButton>
        ) : null}
        {selectionMode ? (
          <button
            type="button"
            onClick={onToggleAll}
            className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 text-sm text-slate-100 transition hover:bg-white/[0.08]"
          >
            <FaIcon name={allSelected ? "xmark" : "square-check"} />
            {allSelected ? "取消全选" : "全选"}
          </button>
        ) : null}
        <button
          type="button"
          onClick={onToggleMode}
          className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 text-sm text-slate-100 transition hover:bg-white/[0.08]"
        >
          <FaIcon name={selectionMode ? "xmark" : "square-check"} />
          {selectionMode ? "取消选择" : "选择"}
        </button>
      </div>
    </div>
  );
}

function SelectionOverlay({ selected }: { selected: boolean }) {
  return (
    <>
      <div className={`absolute inset-0 rounded-[28px] transition ${selected ? "bg-sky-500/18" : "bg-slate-950/10"}`} />
      <span
        className={`absolute right-4 top-4 inline-flex h-7 w-7 items-center justify-center rounded-full border ${
          selected ? "border-sky-300 bg-sky-400 text-slate-950" : "border-white/35 bg-slate-950/55 text-transparent"
        }`}
      >
        <FaIcon name="check" className="h-3.5 w-3.5" />
      </span>
    </>
  );
}

function FolderSubmit({ folder, actionLabel, icon }: { folder: LibraryFolderOption; actionLabel: string; icon: FaIconName }) {
  return (
    <button
      type="submit"
      className="focus-ring flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl bg-white/[0.04] px-4 text-left text-sm text-slate-100 transition hover:bg-white/[0.08]"
    >
      <span className="flex min-w-0 items-center gap-3">
        <FaIcon name="folder" className="h-4 w-4 shrink-0 text-sky-300" />
        <span className="truncate">{folder.name}</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-2 text-slate-400">
        <FaIcon name={icon} className="h-3.5 w-3.5" />
        {actionLabel}
      </span>
    </button>
  );
}

export function SelectableCloudFavoriteGrid({
  module,
  items,
  folders
}: {
  module: ModuleType;
  items: DiscoverItem[];
  folders: LibraryFolderOption[];
}) {
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [folderPickerOpen, setFolderPickerOpen] = useState(false);
  const selectedItems = items.filter((item) => selectedIds.includes(item.sourceItemId));
  const selectedItemsJson = useMemo(
    () =>
      JSON.stringify(
        selectedItems.map((item) => ({
          source: item.source,
          sourceItemId: item.sourceItemId,
          title: item.title,
          subtitle: item.subtitle,
          coverUrl: item.coverUrl,
          summary: item.summary,
          tags: item.tags
        }))
      ),
    [selectedItems]
  );
  const allSelected = items.length > 0 && selectedIds.length === items.length;

  function exitSelection() {
    setSelectionMode(false);
    setSelectedIds([]);
    setFolderPickerOpen(false);
  }

  function toggle(id: string) {
    setSelectedIds((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));
  }

  return (
    <div className="space-y-4">
      <SelectionHeader
        selectionMode={selectionMode}
        selectedCount={selectedIds.length}
        allSelected={allSelected}
        hint="进入选择态后可以批量导入到本地目录。"
        bulkAction={
          selectedItems.length > 0
            ? {
                label: "导入到目录",
                icon: "file-import",
                onClick: () => setFolderPickerOpen(true)
              }
            : undefined
        }
        onToggleMode={() => (selectionMode ? exitSelection() : setSelectionMode(true))}
        onToggleAll={() => setSelectedIds(allSelected ? [] : items.map((item) => item.sourceItemId))}
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {items.map((item) => {
          const selected = selectedIds.includes(item.sourceItemId);
          return (
            <article key={item.sourceItemId} className="relative overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.025]">
              {selectionMode ? (
                <button type="button" onClick={() => toggle(item.sourceItemId)} className="block w-full text-left">
                  <CloudFavoriteCardBody item={item} />
                  <SelectionOverlay selected={selected} />
                </button>
              ) : (
                <>
                  <Link href={`/discover/comic/preview?source=${item.source}&sourceItemId=${encodeURIComponent(item.sourceItemId)}`} className="block hover:bg-white/[0.04]">
                    <CloudFavoriteCardBody item={item} />
                  </Link>
                  <div className="p-2 pt-0">
                    <CloudFavoriteSaveButton module={module} item={item} />
                  </div>
                </>
              )}
            </article>
          );
        })}
      </div>

      <FolderPickerDialog
        open={selectionMode && selectedItems.length > 0 && folderPickerOpen}
        selectedCount={selectedItems.length}
        title="导入到目录"
        description="把选中的来源收藏保存到本地内容库目录。"
        emptyText="还没有本地目录，先回到本地页顶部创建一个。"
        folders={folders}
        onClose={() => setFolderPickerOpen(false)}
        renderFolderForm={(folder) => (
          <form key={folder.id} action={bulkImportCloudFavoritesAction}>
            <input type="hidden" name="module" value={module} />
            <input type="hidden" name="items" value={selectedItemsJson} />
            <input type="hidden" name="folderId" value={folder.id} />
            <FolderSubmit folder={folder} actionLabel="导入" icon="file-import" />
          </form>
        )}
      />
    </div>
  );
}

function CloudFavoriteCardBody({ item }: { item: DiscoverItem }) {
  return (
    <>
      <div className="aspect-[3/4] bg-white/[0.04]">
        {item.coverUrl ? <img src={item.coverUrl} alt={item.title} className="h-full w-full object-cover" /> : null}
      </div>
      <div className="p-2">
        <p className="line-clamp-2 text-xs font-medium text-slate-100">{item.title}</p>
        {item.subtitle ? <p className="mt-1 truncate text-[11px] text-slate-500">{item.subtitle}</p> : null}
      </div>
    </>
  );
}
