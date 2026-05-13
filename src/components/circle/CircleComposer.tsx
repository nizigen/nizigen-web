"use client";

import Link from "next/link";
import { useState } from "react";
import { CircleCreateForm } from "@/app/circle/CircleWriteForms";
import { CircleIdentityAvatar } from "@/components/circle/CircleIdentityAvatar";

function messageTone(message: string) {
  if (message.includes("失败")) {
    return "border-rose-300/70 bg-rose-500/10 text-rose-200";
  }
  return "border-emerald-300/60 bg-emerald-500/10 text-emerald-200";
}

function ComposeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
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

function AlbumIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path
        d="M4 6.5A2.5 2.5 0 0 1 6.5 4h3.35a2 2 0 0 1 1.41.59l.3.29a2 2 0 0 0 1.41.59H17.5A2.5 2.5 0 0 1 20 8v9.5A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5v-11Z"
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <circle cx="9" cy="10" r="1.25" fill="currentColor" />
      <path d="m6.8 17 3.4-3.9a1 1 0 0 1 1.5-.03L14 15.5l1.75-1.9a1 1 0 0 1 1.5.03L19 15.7" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path d="M6 6 18 18M18 6 6 18" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

export function CircleComposer({
  actionMessage,
  postCount,
  identity
}: {
  actionMessage: string | null;
  postCount: number;
  identity: {
    displayName: string;
    avatarUrl?: string | null;
  };
}) {
  const [open, setOpen] = useState(false);

  return (
    <section className="space-y-3">
      {actionMessage ? (
        <p className={`rounded-2xl border px-4 py-3 text-xs ${messageTone(actionMessage)}`}>
          {actionMessage}
        </p>
      ) : null}

      <div className="surface-base overflow-hidden rounded-[30px]">
        <div className="relative overflow-hidden border-b border-white/10 px-4 pb-14 pt-5 md:px-6 md:pt-6">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(129,140,248,0.28),transparent_38%),radial-gradient(circle_at_top_right,rgba(34,211,238,0.24),transparent_32%),linear-gradient(180deg,rgba(255,255,255,0.04),rgba(255,255,255,0))]" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.28em] text-slate-400">Moments</p>
              <h1 className="text-3xl font-semibold tracking-tight text-white md:text-[2.2rem]">朋友圈</h1>
              <p className="max-w-xl text-sm leading-6 text-slate-300">
                让动态像信息流一样自然浏览，发布时再进入完整编辑面板。默认仅自己可见，公开分享放到帖子菜单里处理。
              </p>
            </div>
            <div className="hidden rounded-full border border-white/12 bg-white/6 px-3 py-1 text-xs text-slate-300 md:inline-flex">
              {postCount} 条动态
            </div>
          </div>

          <div className="relative mt-10 flex items-end justify-between gap-3">
            <div className="flex items-end gap-3">
              <CircleIdentityAvatar displayName={identity.displayName} avatarUrl={identity.avatarUrl} size="lg" />
              <div className="pb-1">
                <p className="text-lg font-semibold text-white">{identity.displayName}</p>
                <p className="mt-1 text-sm text-slate-300">适合记录追番心情、截图来源和一时兴起的想法。</p>
              </div>
            </div>
            <div className="rounded-full border border-white/12 bg-black/20 px-3 py-1 text-xs text-slate-300 md:hidden">{postCount} 条动态</div>
          </div>
        </div>

        <div className="-mt-9 px-4 pb-4 md:px-6 md:pb-6">
          <div className="surface-soft rounded-[28px] border-white/10 bg-[#111723]/90 p-3 shadow-[0_20px_38px_rgba(0,0,0,0.32)] backdrop-blur-xl">
            <div className="grid gap-3 md:grid-cols-[1fr_auto]">
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="focus-ring flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-[22px] border border-white/10 bg-white/5 px-4 text-left text-sm text-slate-300 transition-colors duration-200 hover:border-white/20 hover:bg-white/8"
                aria-haspopup="dialog"
                aria-label="打开动态编辑器"
              >
                <span className="grid h-9 w-9 place-items-center rounded-full bg-white/8 text-slate-200">
                  <ComposeIcon />
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-medium text-slate-100">这一刻的想法...</span>
                  <span className="mt-0.5 block text-xs text-slate-400">支持直接从相册挑图，再确认加入这条动态。</span>
                </span>
              </button>

              <Link href="/album" className="focus-ring btn-secondary flex min-h-14 min-w-14 items-center justify-center px-4 text-sm">
                <span className="flex items-center gap-2">
                  <AlbumIcon />
                  <span className="hidden md:inline">相册</span>
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {open ? (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/70 p-3 backdrop-blur-sm md:items-center md:p-6">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="circle-compose-title"
            className="surface-base w-full max-w-2xl rounded-[30px] border border-white/12 bg-[#16181f]/95 shadow-[0_30px_80px_rgba(0,0,0,0.55)]"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 md:px-6">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Create moment</p>
                <h2 id="circle-compose-title" className="mt-1 text-xl font-semibold text-white">
                  发布一条动态
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="focus-ring flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-200 transition-colors duration-200 hover:bg-white/10"
                aria-label="关闭动态编辑器"
              >
                <CloseIcon />
              </button>
            </div>

            <div className="px-5 py-5 md:px-6 md:py-6">
              <CircleCreateForm onCancel={() => setOpen(false)} />
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
