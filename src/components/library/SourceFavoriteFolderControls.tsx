"use client";

import { useActionState, useEffect, useState } from "react";
import {
  createSourceFavoriteFolderAction,
  deleteSourceFavoriteFolderAction,
  type LibraryActionState
} from "@/app/library/actions";
import { AutoDismissToast } from "@/components/ui/AutoDismissToast";
import { FaIcon } from "@/components/ui/FaIcon";
import { ModuleType } from "@/domain/entities/common";
import { type DiscoverSourceFavoriteFolder } from "@/modules/discover/api/discover-api";

function canDeleteRemoteFolder(folder: DiscoverSourceFavoriteFolder): boolean {
  return folder.id !== "0" && folder.id !== "-1";
}

export function SourceFavoriteFolderControls({
  module,
  source,
  folders
}: {
  module: ModuleType;
  source: string;
  folders: DiscoverSourceFavoriteFolder[];
}) {
  const [createState, createAction, createPending] = useActionState<LibraryActionState, FormData>(createSourceFavoriteFolderAction, {
    ok: true,
    message: ""
  });
  const [toast, setToast] = useState<{ id: number; ok: boolean; message: string } | null>(null);
  const deletableFolders = folders.filter(canDeleteRemoteFolder);

  useEffect(() => {
    if (createState.message) {
      setToast({ id: Date.now(), ok: createState.ok, message: createState.message });
    }
  }, [createState]);

  return (
    <div className="mt-4 space-y-3 border-t border-white/8 pt-4">
      <form action={createAction} className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <input type="hidden" name="module" value={module} />
        <input type="hidden" name="source" value={source} />
        <label className="min-w-0 flex-1 text-sm text-slate-300">
          <span className="mb-1 block text-xs text-slate-500">远端目录名称</span>
          <input
            name="name"
            aria-label="远端目录名称"
            maxLength={48}
            className="focus-ring min-h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-slate-100 outline-none placeholder:text-slate-600"
            placeholder="新建远端收藏夹"
          />
        </label>
        <button
          type="submit"
          disabled={createPending}
          className="focus-ring inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-cyan-200/20 bg-cyan-200/10 px-4 text-sm font-medium text-cyan-100 transition hover:bg-cyan-200/15 disabled:cursor-wait disabled:opacity-60"
        >
          <FaIcon name="folder-plus" className="h-3.5 w-3.5" />
          {createPending ? "创建中" : "新建远端目录"}
        </button>
      </form>

      {deletableFolders.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {deletableFolders.map((folder) => (
            <DeleteRemoteFolderForm key={folder.id} module={module} source={source} folder={folder} onResult={setToast} />
          ))}
        </div>
      ) : null}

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

function DeleteRemoteFolderForm({
  module,
  source,
  folder,
  onResult
}: {
  module: ModuleType;
  source: string;
  folder: DiscoverSourceFavoriteFolder;
  onResult: (toast: { id: number; ok: boolean; message: string }) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState<LibraryActionState, FormData>(deleteSourceFavoriteFolderAction, {
    ok: true,
    message: ""
  });

  useEffect(() => {
    if (!state.message) {
      return;
    }
    onResult({ id: Date.now(), ok: state.ok, message: state.message });
    if (state.ok) {
      setConfirming(false);
    }
  }, [state, onResult]);

  return (
    <form action={action}>
      <input type="hidden" name="module" value={module} />
      <input type="hidden" name="source" value={source} />
      <input type="hidden" name="folderId" value={folder.id} />
      <input type="hidden" name="folderName" value={folder.name} />
      {confirming ? (
        <div className="inline-flex min-h-9 items-center gap-1 rounded-full border border-rose-300/20 bg-rose-300/10 px-1 py-1">
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="focus-ring inline-flex min-h-7 items-center rounded-full px-2 text-xs text-slate-300 transition hover:bg-white/[0.08]"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={pending}
            className="focus-ring inline-flex min-h-7 items-center gap-1 rounded-full bg-rose-200 px-2 text-xs font-medium text-[#2d0a12] transition hover:bg-rose-100 disabled:cursor-wait disabled:opacity-60"
          >
            <FaIcon name="xmark" className="h-3 w-3" />
            {pending ? "删除中" : "确认删除"}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="focus-ring inline-flex min-h-9 max-w-full items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 text-xs text-slate-300 transition hover:bg-white/[0.08]"
        >
          <FaIcon name="xmark" className="h-3 w-3 shrink-0" />
          <span className="truncate">{folder.name}</span>
        </button>
      )}
    </form>
  );
}
