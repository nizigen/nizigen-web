"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  AlbumFormState,
  submitCreateAlbumFolderAction
} from "@/app/album/actions";

const initialState: AlbumFormState = {
  ok: false,
  message: ""
};

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="focus-ring rounded-full border border-white/12 bg-white/8 px-3 py-1.5 text-xs text-slate-100 transition hover:bg-white/12 disabled:opacity-60">
      {pending ? "提交中..." : label}
    </button>
  );
}

function FormMessage({ message, ok }: { message: string; ok: boolean }) {
  return <span className={`text-[11px] ${ok ? "text-emerald-300" : "text-rose-300"}`}>{message}</span>;
}

export function AlbumFolderCreatePanel() {
  const [folderState, folderAction] = useActionState(submitCreateAlbumFolderAction, initialState);

  return (
    <form id="album-folder-form" action={folderAction} className="space-y-3">
      <div>
        <label className="text-xs text-slate-300" htmlFor="album-folder-panel-name">目录名称</label>
        <input
          id="album-folder-panel-name"
          name="name"
          placeholder="角色截图 / 活动素材"
          className="focus-ring mt-2 h-11 w-full rounded-xl border border-white/12 bg-white/8 px-3 text-sm text-slate-100 placeholder:text-slate-500"
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton label="创建目录" />
        {folderState.message ? <FormMessage message={folderState.message} ok={folderState.ok} /> : null}
      </div>
    </form>
  );
}
