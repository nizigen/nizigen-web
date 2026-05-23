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

function EditIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path
        d="M4 17.25V20h2.75L18.81 7.94l-2.75-2.75L4 17.25Z"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path d="m14.06 5.19 2.75 2.75" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path
        d="M14 5h5v5M10 14 19 5M19 13v4a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

export function CirclePostActionsMenu({
  postId,
  onEdit
}: {
  postId: string;
  onEdit: () => void;
}) {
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
        className="focus-ring flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/[0.03] text-slate-400 transition-colors duration-200 hover:bg-white/[0.08] hover:text-slate-200"
        aria-label="更多操作"
        aria-expanded={open}
      >
        <MoreIcon />
      </button>

      {open ? (
        <div className="absolute right-0 top-10 z-20 w-[220px] rounded-[18px] bg-[#161b26]/88 p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.28)] backdrop-blur-xl">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onEdit();
            }}
            className="focus-ring flex min-h-10 w-full items-center gap-2 rounded-[14px] px-3 py-2 text-left text-sm text-slate-200 transition-colors duration-200 hover:bg-white/[0.07]"
          >
            <EditIcon />
            编辑动态
          </button>
          <Link
            href={`/circle?action=share-post&id=${postId}`}
            onClick={() => setOpen(false)}
            className="focus-ring flex min-h-10 cursor-pointer items-center gap-2 rounded-[14px] px-3 py-2 text-sm text-slate-200 transition-colors duration-200 hover:bg-white/[0.07]"
          >
            <ShareIcon />
            生成公开分享链接
          </Link>
          <CircleDeleteForm id={postId} variant="menu" />
        </div>
      ) : null}
    </div>
  );
}
