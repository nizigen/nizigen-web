"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  AlbumFormState,
  submitCreateAlbumAssetAction,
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

export function AlbumGlobalForms() {
  const [assetState, assetAction] = useActionState(submitCreateAlbumAssetAction, initialState);
  const [folderState, folderAction] = useActionState(submitCreateAlbumFolderAction, initialState);

  return (
    <div className="mt-2 space-y-3">
      <form action={assetAction} className="space-y-2">
        <label className="text-xs text-slate-300" htmlFor="album-filename">文件名</label>
        <input id="album-filename" name="filename" placeholder="demo.jpg" className="focus-ring h-10 w-full rounded-xl border border-white/12 bg-white/8 px-3 text-sm text-slate-100 placeholder:text-slate-500" />
        <SubmitButton label="创建示例资产" />
        {assetState.message ? <p className="text-xs">{FormMessage({ message: assetState.message, ok: assetState.ok })}</p> : null}
      </form>

      <form action={folderAction} className="space-y-2">
        <label className="text-xs text-slate-300" htmlFor="album-folder-name">目录名</label>
        <input id="album-folder-name" name="name" placeholder="my-folder" className="focus-ring h-10 w-full rounded-xl border border-white/12 bg-white/8 px-3 text-sm text-slate-100 placeholder:text-slate-500" />
        <SubmitButton label="创建示例目录" />
        {folderState.message ? <p className="text-xs">{FormMessage({ message: folderState.message, ok: folderState.ok })}</p> : null}
      </form>
    </div>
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
