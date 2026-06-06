"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useState } from "react";
import {
  submitBulkImportCloudFavoritesAction,
  submitMoveLibraryItemsAction,
  submitRefreshLibraryItemsSourceAction,
  type LibraryActionState
} from "@/app/library/actions";
import { CloudFavoriteSaveButton, SourceFavoriteRemoveButton } from "@/components/library/CloudFavoriteSaveButton";
import { LibraryCard } from "@/components/library/LibraryCard";
import { AutoDismissToast } from "@/components/ui/AutoDismissToast";
import { FaIcon, type FaIconName } from "@/components/ui/FaIcon";
import { ModuleType } from "@/domain/entities/common";
import { DiscoverItem } from "@/modules/discover/core/types";
import { LibraryCardVm } from "@/modules/library/services/library-service";
import { getSourceProgressSummaryFromMeta, hasSourceProgressMeta } from "@/modules/library/services/source-progress-summary";

export type LibraryFolderOption = {
  id: string;
  name: string;
  itemCount: number;
};

export type SourceFolderSyncOption = {
  source: string;
  folderId: string;
  folderName: string;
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
  extraContent,
  onClose,
  renderFolderForm
}: {
  open: boolean;
  selectedCount: number;
  title: string;
  description: string;
  emptyText: string;
  folders: LibraryFolderOption[];
  extraContent?: React.ReactNode;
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
        {extraContent ? <div className="mt-4">{extraContent}</div> : null}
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
  const [toast, setToast] = useState<{ id: number; ok: boolean; message: string } | null>(null);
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
        hint="进入选择态后可以批量加入本地目录或刷新来源信息；作品可同时留在多个目录里。"
        bulkAction={
          selectedIds.length > 0
            ? {
                label: "加入目录",
                icon: "object-group",
                onClick: () => setFolderPickerOpen(true)
              }
            : undefined
        }
        bulkContent={
          selectedIds.length > 0 ? (
            <RefreshSelectedSourceButton
              module={module}
              idsJson={selectedIdsJson}
              onResult={(result) => {
                setToast({ id: Date.now(), ok: result.ok, message: result.message });
                if (result.ok) {
                  exitSelection();
                }
              }}
            />
          ) : undefined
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
        title="加入目录"
        description="把选中的内容加入本地记录目录；不会从其它目录移除。"
        emptyText="还没有目录，先在整理里创建一个。"
        folders={folders}
        onClose={() => setFolderPickerOpen(false)}
        renderFolderForm={(folder) => (
          <FolderActionForm
            key={folder.id}
            action={submitMoveLibraryItemsAction}
            actionLabel="加入"
            folder={folder}
            icon="object-group"
            onResult={(result) => {
              setToast({ id: Date.now(), ok: result.ok, message: result.message });
              if (result.ok) {
                exitSelection();
              }
            }}
          >
            <input type="hidden" name="module" value={module} />
            <input type="hidden" name="ids" value={selectedIdsJson} />
            <input type="hidden" name="folderId" value={folder.id} />
          </FolderActionForm>
        )}
      />
      {toast ? (
        <AutoDismissToast
          key={toast.id}
          kind={toast.ok ? "success" : "error"}
          message={toast.message}
          onDismiss={() => setToast(null)}
        />
      ) : null}
    </div>
  );
}

function SelectionHeader({
  selectionMode,
  selectedCount,
  allSelected,
  hint,
  bulkAction,
  bulkContent,
  onToggleMode,
  onToggleAll
}: {
  selectionMode: boolean;
  selectedCount: number;
  allSelected: boolean;
  hint: string;
  bulkAction?: BulkAction;
  bulkContent?: React.ReactNode;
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
        {selectionMode && bulkContent ? bulkContent : null}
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
          selected ? "border-sky-300 bg-sky-400 text-[#06121f]" : "border-white/35 bg-slate-950/55 text-transparent"
        }`}
      >
        <FaIcon name="check" className="h-3.5 w-3.5" />
      </span>
    </>
  );
}

function FolderActionForm({
  action,
  actionLabel,
  children,
  folder,
  icon,
  onResult
}: {
  action: (prev: LibraryActionState, formData: FormData) => Promise<LibraryActionState>;
  actionLabel: string;
  children: React.ReactNode;
  folder: LibraryFolderOption;
  icon: FaIconName;
  onResult: (result: LibraryActionState) => void;
}) {
  const [state, formAction, pending] = useActionState<LibraryActionState, FormData>(action, {
    ok: true,
    message: ""
  });

  useEffect(() => {
    if (!state.message) {
      return;
    }
    onResult(state);
  }, [state]);

  return (
    <form action={formAction}>
      {children}
      <FolderSubmit folder={folder} actionLabel={actionLabel} icon={icon} pending={pending} />
    </form>
  );
}

function FolderSubmit({ folder, actionLabel, icon, pending }: { folder: LibraryFolderOption; actionLabel: string; icon: FaIconName; pending: boolean }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="focus-ring flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl bg-white/[0.04] px-4 text-left text-sm text-slate-100 transition hover:bg-white/[0.08]"
    >
      <span className="flex min-w-0 items-center gap-3">
        <FaIcon name="folder" className="h-4 w-4 shrink-0 text-sky-300" />
        <span className="truncate">{folder.name}</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-2 text-slate-400">
        <FaIcon name={icon} className="h-3.5 w-3.5" />
        {pending ? "请稍候" : actionLabel}
      </span>
    </button>
  );
}

function RefreshSelectedSourceButton({
  module,
  idsJson,
  onResult
}: {
  module: ModuleType;
  idsJson: string;
  onResult: (result: LibraryActionState) => void;
}) {
  const [state, formAction, pending] = useActionState<LibraryActionState, FormData>(submitRefreshLibraryItemsSourceAction, {
    ok: true,
    message: ""
  });

  useEffect(() => {
    if (!state.message) {
      return;
    }
    onResult(state);
  }, [state]);

  return (
    <form action={formAction}>
      <input type="hidden" name="module" value={module} />
      <input type="hidden" name="ids" value={idsJson} />
      <button
        type="submit"
        disabled={pending}
        className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 text-sm text-slate-100 transition hover:bg-white/[0.08] disabled:opacity-60"
      >
        <FaIcon name="arrows-rotate" />
        {pending ? "刷新中" : "刷新来源信息"}
      </button>
    </form>
  );
}

export function SelectableCloudFavoriteGrid({
  module,
  items,
  folders,
  sourceSync
}: {
  module: ModuleType;
  items: DiscoverItem[];
  folders: LibraryFolderOption[];
  sourceSync?: SourceFolderSyncOption | null;
}) {
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [folderPickerOpen, setFolderPickerOpen] = useState(false);
  const [bindSourceFolder, setBindSourceFolder] = useState(Boolean(sourceSync));
  const [sourceSyncPageLimit, setSourceSyncPageLimit] = useState(3);
  const [toast, setToast] = useState<{ id: number; ok: boolean; message: string } | null>(null);
  const selectedItems = items.filter((item) => selectedIds.includes(item.sourceItemId));
  const selectedProgressCount = selectedItems.filter((item) => hasSourceProgressMeta(item.meta)).length;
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
          tags: item.tags,
          meta: item.meta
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
        hint="进入选择态后可以批量导入到本地记录。"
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
                    {item.source === "baozi" || item.source === "copy-manga" || item.source === "ehentai" || item.source === "jm" || item.source === "nhentai" || item.source === "picacg" ? (
                      <SourceFavoriteRemoveButton module={module} item={item} />
                    ) : null}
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
        description="把选中的来源收藏保存到本地记录目录。"
        emptyText="还没有目录，先回到本地记录的整理里创建一个。"
        folders={folders}
        extraContent={selectedProgressCount > 0 || sourceSync ? (
          <div className="space-y-3">
            {selectedProgressCount > 0 ? (
              <p className="rounded-2xl border border-cyan-200/15 bg-cyan-200/10 px-3 py-2 text-xs leading-5 text-cyan-100">
                其中 {selectedProgressCount} 项会把来源已读进度一起同步到本地记录。
              </p>
            ) : null}
            {sourceSync ? (
              <div className="rounded-2xl bg-white/[0.035] p-3">
                <label className="flex items-start gap-3 text-sm text-slate-200">
                  <input
                    type="checkbox"
                    checked={bindSourceFolder}
                    onChange={(event) => setBindSourceFolder(event.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-white/20 bg-white/[0.04]"
                  />
                  <span className="min-w-0">
                    <span className="block font-medium">绑定这个来源目录</span>
                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                      后续同步会从 {sourceSync.folderName} 读取最近几页，补进你选的本地目录。
                    </span>
                  </span>
                </label>
                {bindSourceFolder ? (
                  <label className="mt-3 flex items-center gap-2 text-xs text-slate-400">
                    同步最近
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={sourceSyncPageLimit}
                      onChange={(event) => {
                        const next = Number.parseInt(event.target.value || "1", 10);
                        setSourceSyncPageLimit(Number.isFinite(next) ? Math.max(1, Math.min(20, next)) : 1);
                      }}
                      className="focus-ring h-8 w-16 rounded-lg border border-white/10 bg-white/[0.04] px-2 text-center text-sm text-slate-100 outline-none"
                    />
                    页
                  </label>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
        onClose={() => setFolderPickerOpen(false)}
        renderFolderForm={(folder) => (
          <FolderActionForm
            key={folder.id}
            action={submitBulkImportCloudFavoritesAction}
            actionLabel="导入"
            folder={folder}
            icon="file-import"
            onResult={(result) => {
              setToast({ id: Date.now(), ok: result.ok, message: result.message });
              if (result.ok) {
                exitSelection();
              }
            }}
          >
            <input type="hidden" name="module" value={module} />
            <input type="hidden" name="items" value={selectedItemsJson} />
            <input type="hidden" name="folderId" value={folder.id} />
            {sourceSync && bindSourceFolder ? (
              <>
                <input type="hidden" name="bindSourceFolder" value="1" />
                <input type="hidden" name="sourceSyncSource" value={sourceSync.source} />
                <input type="hidden" name="sourceSyncFolderId" value={sourceSync.folderId} />
                <input type="hidden" name="sourceSyncFolderName" value={sourceSync.folderName} />
                <input type="hidden" name="sourceSyncPageLimit" value={sourceSyncPageLimit} />
              </>
            ) : null}
          </FolderActionForm>
        )}
      />
      {toast ? (
        <AutoDismissToast
          key={toast.id}
          kind={toast.ok ? "success" : "error"}
          message={toast.message}
          onDismiss={() => setToast(null)}
        />
      ) : null}
    </div>
  );
}

function CloudFavoriteCardBody({ item }: { item: DiscoverItem }) {
  const sourceProgress = getSourceProgressSummaryFromMeta(item.meta);
  return (
    <>
      <div className="aspect-[3/4] bg-white/[0.04]">
        {item.coverUrl ? <img src={item.coverUrl} alt={item.title} className="h-full w-full object-cover" /> : null}
      </div>
      <div className="p-2">
        <p className="line-clamp-2 text-xs font-medium text-slate-100">{item.title}</p>
        {item.subtitle ? <p className="mt-1 truncate text-[11px] text-slate-500">{item.subtitle}</p> : null}
        {sourceProgress ? (
          <p className="mt-2 inline-flex max-w-full rounded-full border border-cyan-200/20 bg-cyan-200/10 px-2 py-1 text-[11px] text-cyan-100">
            <span className="truncate">{sourceProgress}</span>
          </p>
        ) : null}
      </div>
    </>
  );
}
