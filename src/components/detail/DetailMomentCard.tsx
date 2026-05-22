"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteDetailMomentAction, type DetailFormState, updateDetailMomentAction } from "@/app/detail/actions";
import { ModuleType } from "@/domain/entities/common";

const initialState: DetailFormState = {
  ok: false,
  message: ""
};

function MoreIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <circle cx="5" cy="12" r="1.8" fill="currentColor" />
      <circle cx="12" cy="12" r="1.8" fill="currentColor" />
      <circle cx="19" cy="12" r="1.8" fill="currentColor" />
    </svg>
  );
}

export function DetailMomentCard({
  module,
  itemId,
  moment
}: {
  module: ModuleType;
  itemId: string;
  moment: {
    id: string;
    text: string;
    anchor?: string;
    attachments?: Array<{ assetId: string; thumbnailUrl: string; caption?: string | null }>;
  };
}) {
  const router = useRouter();
  const rootRef = useRef<HTMLLIElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [draft, setDraft] = useState(moment.text);
  const [editState, editAction] = useActionState(updateDetailMomentAction, initialState);
  const [deleteState, deleteAction] = useActionState(deleteDetailMomentAction, initialState);

  useEffect(() => {
    setDraft(moment.text);
  }, [moment.text]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    if (!editState.ok) {
      return;
    }
    setEditing(false);
    setMenuOpen(false);
    router.refresh();
  }, [editState.ok, router]);

  useEffect(() => {
    if (!deleteState.ok) {
      return;
    }
    setConfirmDelete(false);
    setMenuOpen(false);
    router.refresh();
  }, [deleteState.ok, router]);

  return (
    <li ref={rootRef} className="rounded-[24px] bg-white/[0.03] p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">感想</p>
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((current) => !current)}
            className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.03] text-slate-400 transition hover:bg-white/[0.08] hover:text-slate-200"
            aria-label="感想更多操作"
            aria-expanded={menuOpen}
          >
            <MoreIcon />
          </button>
          {menuOpen ? (
            <div className="absolute right-0 top-10 z-20 w-[220px] rounded-[18px] bg-[#161b26]/88 p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.28)] backdrop-blur-xl">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setConfirmDelete(false);
                  setDraft(moment.text);
                  setEditing(true);
                }}
                className="focus-ring flex min-h-10 w-full items-center rounded-[14px] px-3 py-2 text-left text-sm text-slate-200 transition hover:bg-white/[0.07]"
              >
                编辑感想
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setEditing(false);
                  setConfirmDelete(true);
                }}
                className="focus-ring flex min-h-10 w-full items-center rounded-[14px] px-3 py-2 text-left text-sm text-rose-200 transition hover:bg-rose-500/12"
              >
                删除感想
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {editing ? (
        <form action={editAction} className="mt-3 space-y-3">
          <input type="hidden" name="module" value={module} />
          <input type="hidden" name="id" value={itemId} />
          <input type="hidden" name="momentId" value={moment.id} />
          <textarea
            name="contentText"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={4}
            className="focus-ring w-full rounded-[20px] bg-white/[0.04] px-4 py-3 text-sm leading-7 text-slate-100 outline-none"
          />
          {editState.message ? <p className={`text-sm ${editState.ok ? "text-emerald-300" : "text-rose-300"}`}>{editState.message}</p> : null}
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => setEditing(false)} className="focus-ring rounded-full bg-white/[0.05] px-4 py-2 text-sm text-slate-300 transition hover:bg-white/[0.08]">
              取消
            </button>
            <button type="submit" className="focus-ring rounded-full bg-sky-400 px-4 py-2 text-sm font-medium text-slate-950">
              保存修改
            </button>
          </div>
        </form>
      ) : (
        <p className="mt-3 whitespace-pre-wrap leading-8">{moment.text}</p>
      )}

      {moment.anchor ? <p className="mt-3 text-sm text-sky-300/85">关联 {moment.anchor}</p> : null}
      {moment.attachments && moment.attachments.length > 0 ? (
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {moment.attachments.map((attachment) => (
            <figure key={attachment.assetId} className="overflow-hidden rounded-[20px] bg-black/20">
              <img src={attachment.thumbnailUrl} alt={attachment.caption ?? "图片"} className="aspect-square w-full object-cover" />
              {attachment.caption ? <figcaption className="px-3 py-2 text-sm leading-6 text-slate-300">{attachment.caption}</figcaption> : null}
            </figure>
          ))}
        </div>
      ) : null}

      {confirmDelete ? (
        <form action={deleteAction} className="mt-3 rounded-[18px] bg-rose-500/[0.08] p-3">
          <input type="hidden" name="module" value={module} />
          <input type="hidden" name="id" value={itemId} />
          <input type="hidden" name="momentId" value={moment.id} />
          <p className="text-sm leading-7 text-slate-300">删掉后这条感想会从详情页消失。</p>
          {deleteState.message ? <p className={`mt-2 text-sm ${deleteState.ok ? "text-emerald-300" : "text-rose-300"}`}>{deleteState.message}</p> : null}
          <div className="mt-3 flex items-center justify-end gap-2">
            <button type="button" onClick={() => setConfirmDelete(false)} className="focus-ring rounded-full bg-white/[0.05] px-4 py-2 text-sm text-slate-300 transition hover:bg-white/[0.08]">
              取消
            </button>
            <button type="submit" className="focus-ring rounded-full bg-rose-500/90 px-4 py-2 text-sm font-medium text-white">
              确认删除
            </button>
          </div>
        </form>
      ) : null}
    </li>
  );
}
