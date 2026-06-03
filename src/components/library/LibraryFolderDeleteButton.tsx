"use client";

import { useActionState, useState } from "react";
import { deleteLibraryFolderAction, type LibraryActionState } from "@/app/library/actions";
import { FaIcon } from "@/components/ui/FaIcon";
import { ModuleType } from "@/domain/entities/common";

export function LibraryFolderDeleteButton({
  module,
  folderId,
  folderName,
  returnTo
}: {
  module: ModuleType;
  folderId: string;
  folderName: string;
  returnTo: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<LibraryActionState, FormData>(deleteLibraryFolderAction, {
    ok: true,
    message: ""
  });

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-full border border-rose-300/20 bg-rose-300/[0.06] px-4 text-sm text-rose-100 transition hover:bg-rose-300/[0.1]"
      >
        <FaIcon name="xmark" className="h-3.5 w-3.5" />
        删除目录
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-end bg-slate-950/60 p-3 sm:items-center sm:justify-center sm:p-6">
          <form action={action} className="w-full max-w-sm rounded-[28px] bg-[#0b1120] p-4 shadow-[0_24px_80px_-36px_rgba(15,23,42,0.95)]">
            <input type="hidden" name="module" value={module} />
            <input type="hidden" name="folderId" value={folderId} />
            <input type="hidden" name="folderName" value={folderName} />
            <input type="hidden" name="returnTo" value={returnTo} />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-slate-100">
                  <FaIcon name="xmark" className="h-4 w-4 text-rose-300" />
                  <h3 className="text-lg font-semibold text-white">删除目录</h3>
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  将移除「{folderName}」这个目录和它的归档关系，内容库里的作品本身不会被删除。
                </p>
              </div>
              <button
                type="button"
                aria-label="关闭"
                onClick={() => setOpen(false)}
                className="focus-ring inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-slate-300 transition hover:bg-white/[0.1]"
              >
                <FaIcon name="xmark" />
              </button>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="focus-ring inline-flex min-h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-sm text-slate-100 transition hover:bg-white/[0.08]"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={pending}
                className="focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-rose-300 px-4 text-sm font-medium text-slate-950 transition hover:bg-rose-200 disabled:cursor-wait disabled:opacity-60"
              >
                <FaIcon name="xmark" className="h-3.5 w-3.5" />
                {pending ? "删除中" : "确认删除"}
              </button>
            </div>
            {state.message ? <p className={`mt-2 text-xs ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</p> : null}
          </form>
        </div>
      ) : null}
    </>
  );
}
