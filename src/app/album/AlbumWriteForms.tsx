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
    <button type="submit" disabled={pending} className="focus-ring btn-secondary px-2 py-1 text-xs disabled:opacity-60">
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
        <label className="text-xs" htmlFor="album-filename">filename</label>
        <input id="album-filename" name="filename" placeholder="demo.jpg" className="focus-ring h-9 w-full rounded-lg border border-white/20 bg-white/8 px-3 text-sm text-slate-100" />
        <SubmitButton label="表单创建资产" />
        {assetState.message ? <p className="text-xs">{FormMessage({ message: assetState.message, ok: assetState.ok })}</p> : null}
      </form>

      <form action={folderAction} className="space-y-2">
        <label className="text-xs" htmlFor="album-folder-name">folder name</label>
        <input id="album-folder-name" name="name" placeholder="my-folder" className="focus-ring h-9 w-full rounded-lg border border-white/20 bg-white/8 px-3 text-sm text-slate-100" />
        <SubmitButton label="表单创建目录" />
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
    <div className="mt-2 space-y-2">
      <form action={trashAction} className="inline-flex items-center gap-1">
        <input type="hidden" name="id" value={id} />
        <SubmitButton label="表单 trash" />
        {trashState.message ? <FormMessage message={trashState.message} ok={trashState.ok} /> : null}
      </form>
      <form action={restoreAction} className="inline-flex items-center gap-1">
        <input type="hidden" name="id" value={id} />
        <SubmitButton label="表单 restore" />
        {restoreState.message ? <FormMessage message={restoreState.message} ok={restoreState.ok} /> : null}
      </form>
      <form action={purgeAction} className="inline-flex items-center gap-1">
        <input type="hidden" name="id" value={id} />
        <SubmitButton label="表单 purge" />
        {purgeState.message ? <FormMessage message={purgeState.message} ok={purgeState.ok} /> : null}
      </form>
      <form action={referenceAction} className="inline-flex items-center gap-1">
        <input type="hidden" name="id" value={id} />
        <SubmitButton label="表单 ref+" />
        {referenceState.message ? <FormMessage message={referenceState.message} ok={referenceState.ok} /> : null}
      </form>
      <form action={verifyAction} className="inline-flex items-center gap-1">
        <input type="hidden" name="id" value={id} />
        <SubmitButton label="表单 verify" />
        {verifyState.message ? <FormMessage message={verifyState.message} ok={verifyState.ok} /> : null}
      </form>
      <form action={refsAction} className="inline-flex items-center gap-1">
        <input type="hidden" name="id" value={id} />
        <SubmitButton label="表单 refs" />
        {refsState.message ? <FormMessage message={refsState.message} ok={refsState.ok} /> : null}
      </form>
    </div>
  );
}
