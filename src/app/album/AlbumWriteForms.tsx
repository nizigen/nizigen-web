"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  AlbumFormState,
  submitCreateAlbumFolderAction,
  submitCreateAlbumReferenceAction,
  submitPurgeAlbumAssetAction,
  submitRestoreAlbumAssetAction,
  submitShowAlbumReferencesAction,
  submitTrashAlbumAssetAction,
  submitVerifyAlbumCleanupAction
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

export function AlbumAssetForms({ id }: { id: string }) {
  const [trashState, trashAction] = useActionState(submitTrashAlbumAssetAction, initialState);
  const [restoreState, restoreAction] = useActionState(submitRestoreAlbumAssetAction, initialState);
  const [purgeState, purgeAction] = useActionState(submitPurgeAlbumAssetAction, initialState);
  const [referenceState, referenceAction] = useActionState(submitCreateAlbumReferenceAction, initialState);
  const [verifyState, verifyAction] = useActionState(submitVerifyAlbumCleanupAction, initialState);
  const [refsState, refsAction] = useActionState(submitShowAlbumReferencesAction, initialState);

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <form action={trashAction} className="inline-flex items-center gap-1">
        <input type="hidden" name="id" value={id} />
        <SubmitButton label="表单移入回收站" />
        {trashState.message ? <FormMessage message={trashState.message} ok={trashState.ok} /> : null}
      </form>
      <form action={restoreAction} className="inline-flex items-center gap-1">
        <input type="hidden" name="id" value={id} />
        <SubmitButton label="表单恢复" />
        {restoreState.message ? <FormMessage message={restoreState.message} ok={restoreState.ok} /> : null}
      </form>
      <form action={purgeAction} className="inline-flex items-center gap-1">
        <input type="hidden" name="id" value={id} />
        <SubmitButton label="表单永久删除" />
        {purgeState.message ? <FormMessage message={purgeState.message} ok={purgeState.ok} /> : null}
      </form>
      <form action={referenceAction} className="inline-flex items-center gap-1">
        <input type="hidden" name="id" value={id} />
        <SubmitButton label="表单创建引用" />
        {referenceState.message ? <FormMessage message={referenceState.message} ok={referenceState.ok} /> : null}
      </form>
      <form action={verifyAction} className="inline-flex items-center gap-1">
        <input type="hidden" name="id" value={id} />
        <SubmitButton label="表单校验清理" />
        {verifyState.message ? <FormMessage message={verifyState.message} ok={verifyState.ok} /> : null}
      </form>
      <form action={refsAction} className="inline-flex items-center gap-1">
        <input type="hidden" name="id" value={id} />
        <SubmitButton label="表单查看引用" />
        {refsState.message ? <FormMessage message={refsState.message} ok={refsState.ok} /> : null}
      </form>
    </div>
  );
}
