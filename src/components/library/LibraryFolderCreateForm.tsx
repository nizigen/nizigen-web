"use client";

import { useActionState, useState } from "react";
import { createLibraryFolderAction, type LibraryActionState } from "@/app/library/actions";
import { FaIcon } from "@/components/ui/FaIcon";
import { ModuleType } from "@/domain/entities/common";

export function LibraryFolderCreateForm({ module }: { module: ModuleType }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<LibraryActionState, FormData>(createLibraryFolderAction, {
    ok: true,
    message: ""
  });

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="focus-ring inline-flex h-10 items-center gap-2 rounded-full bg-white/[0.06] px-4 text-sm font-medium text-slate-100 transition hover:bg-white/[0.1]"
      >
        <FaIcon name="folder-plus" />
        新建目录
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-end bg-slate-950/60 p-3 sm:items-center sm:justify-center sm:p-6">
          <form action={action} className="w-full max-w-sm rounded-2xl bg-[#0b1120] p-4 shadow-[0_24px_80px_-36px_rgba(15,23,42,0.95)]">
            <input type="hidden" name="module" value={module} />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-slate-100">
                  <FaIcon name="folder-plus" className="h-4 w-4 text-sky-300" />
                  <h3 className="text-lg font-semibold text-white">新建目录</h3>
                </div>
                <p className="mt-1 text-sm text-slate-400">给本地记录创建一个整理用的目录。</p>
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

            <input
              name="name"
              autoFocus
              placeholder="目录名称"
              className="focus-ring mt-4 h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-sm text-slate-100 placeholder:text-slate-500"
            />
            <button
              type="submit"
              disabled={pending}
              className="focus-ring mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-sky-400 px-4 text-sm font-medium text-[#06121f] transition hover:bg-sky-300 disabled:cursor-wait disabled:opacity-60"
            >
              <FaIcon name="folder-plus" />
              {pending ? "创建中" : "创建目录"}
            </button>
            {state.message ? <p className={`mt-2 text-xs ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</p> : null}
          </form>
        </div>
      ) : null}
    </>
  );
}
