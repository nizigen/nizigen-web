"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CircleDeleteForm } from "@/app/circle/CircleWriteForms";

function MoreIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <circle cx="5" cy="12" r="1.8" fill="currentColor" />
      <circle cx="12" cy="12" r="1.8" fill="currentColor" />
      <circle cx="19" cy="12" r="1.8" fill="currentColor" />
    </svg>
  );
}

export function CirclePostActionsMenu({ postId }: { postId: string }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="focus-ring flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition-colors duration-200 hover:border-white/20 hover:bg-white/10"
        aria-label="更多操作"
        aria-expanded={open}
      >
        <MoreIcon />
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 backdrop-blur-sm sm:items-center">
          <button type="button" className="absolute inset-0 cursor-default" aria-label="关闭更多操作" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-sm rounded-[28px] border border-white/12 bg-[#161b26]/98 p-3 shadow-[0_24px_60px_rgba(0,0,0,0.52)]">
            <p className="px-3 pb-2 pt-1 text-sm font-medium text-white">这条动态</p>
            <Link
              href={`/circle?action=share-post&id=${postId}`}
              className="focus-ring flex min-h-12 cursor-pointer items-center rounded-2xl px-3 py-2 text-sm text-slate-200 transition-colors duration-200 hover:bg-white/8"
            >
              分享此动态
            </Link>
            <Link
              href={`/circle?action=revoke-post-share&id=${postId}`}
              className="focus-ring flex min-h-12 cursor-pointer items-center rounded-2xl px-3 py-2 text-sm text-slate-200 transition-colors duration-200 hover:bg-white/8"
            >
              撤销公开分享
            </Link>
            <Link href="/album" className="focus-ring flex min-h-12 cursor-pointer items-center rounded-2xl px-3 py-2 text-sm text-slate-200 transition-colors duration-200 hover:bg-white/8">
              去相册管理素材
            </Link>
            <div className="my-1 h-px bg-white/8" />
            <CircleDeleteForm id={postId} variant="menu" />
            <button type="button" onClick={() => setOpen(false)} className="focus-ring btn-secondary mt-2 flex min-h-11 w-full items-center justify-center px-4 py-2 text-sm">
              取消
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
