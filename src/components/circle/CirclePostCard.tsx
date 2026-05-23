"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { submitUpdateCirclePostAction, type CircleFormState } from "@/app/circle/actions";
import { CircleIdentityAvatar } from "@/components/circle/CircleIdentityAvatar";
import { CirclePostActionsMenu } from "@/components/circle/CirclePostActionsMenu";
import type { CirclePostVm } from "@/modules/circle/services/circle-service";

const initialFormState: CircleFormState = {
  ok: false,
  message: ""
};

function formatCreatedAt(createdAt: string): string {
  const parsed = new Date(createdAt);
  if (Number.isNaN(parsed.getTime())) {
    return createdAt;
  }
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(parsed);
}

function moodLabel(mood?: CirclePostVm["mood"]) {
  if (!mood) {
    return "日常";
  }
  const map: Record<NonNullable<CirclePostVm["mood"]>, string> = {
    happy: "开心",
    calm: "平静",
    sad: "低落",
    excited: "兴奋",
    tired: "疲惫"
  };
  return map[mood];
}

function moodTone(mood?: CirclePostVm["mood"]) {
  const map: Record<NonNullable<CirclePostVm["mood"]>, string> = {
    happy: "text-amber-100/85",
    calm: "text-sky-100/80",
    sad: "text-slate-300/80",
    excited: "text-fuchsia-100/85",
    tired: "text-emerald-100/80"
  };
  if (!mood) {
    return "text-slate-400";
  }
  return map[mood];
}

function PhotoStackIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5">
      <path
        d="M7.5 6.5h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-10a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Zm-3 3v-2a2 2 0 0 1 2-2h8"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function moduleLabel(module: string) {
  if (module === "anime") {
    return "动漫";
  }
  if (module === "comic") {
    return "漫画";
  }
  return module;
}

export function CirclePostCard({
  post,
  identity
}: {
  post: CirclePostVm;
  identity: {
    displayName: string;
    avatarUrl?: string | null;
  };
}) {
  const router = useRouter();
  const media = post.media.filter((item) => Boolean(item.url));
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(post.contentText ?? "");
  const [state, action] = useActionState(submitUpdateCirclePostAction, initialFormState);

  useEffect(() => {
    setDraft(post.contentText ?? "");
  }, [post.contentText]);

  useEffect(() => {
    if (!state.ok) {
      return;
    }
    setEditing(false);
    router.refresh();
  }, [router, state.ok]);

  return (
    <article className="border-b border-white/[0.06] px-4 py-4 md:px-6">
      <div className="flex items-start gap-3">
        <CircleIdentityAvatar displayName={identity.displayName} avatarUrl={identity.avatarUrl} size="md" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="text-sm font-semibold text-slate-100">{identity.displayName}</p>
                <span className={`text-[11px] ${moodTone(post.mood)}`}>{moodLabel(post.mood)}</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">{formatCreatedAt(post.createdAt)}</p>
            </div>

            <CirclePostActionsMenu
              postId={post.id}
              onEdit={() => {
                setDraft(post.contentText ?? "");
                setEditing(true);
              }}
            />
          </div>

          {editing ? (
            <form action={action} className="mt-3 space-y-3">
              <input type="hidden" name="id" value={post.id} />
              <textarea
                name="contentText"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                rows={4}
                className="focus-ring w-full rounded-none border-b border-white/10 bg-transparent px-0 py-2 text-[15px] leading-7 text-slate-100 outline-none"
              />
              {state.message ? <p className={`text-sm ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</p> : null}
              <div className="flex items-center justify-end gap-2">
                <button type="button" onClick={() => setEditing(false)} className="focus-ring rounded-full bg-white/[0.05] px-4 py-2 text-sm text-slate-300 transition hover:bg-white/[0.08]">
                  取消
                </button>
                <button type="submit" className="focus-ring rounded-full bg-sky-400 px-4 py-2 text-sm font-medium text-slate-950">
                  保存修改
                </button>
              </div>
            </form>
          ) : post.contentText ? (
            <p className="mt-3 whitespace-pre-wrap text-[15px] leading-7 text-slate-100 md:text-[15.5px]">{post.contentText}</p>
          ) : null}

          {post.tags.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-x-2 gap-y-1">
              {post.tags.map((tag) => (
                <span key={`${post.id}-${tag}`} className="text-xs text-sky-200/85">
                  #{tag}
                </span>
              ))}
            </div>
          ) : null}

          {post.boundItem ? (
            <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
              <span>{`关联${moduleLabel(post.boundItem.module)}`}</span>
              <Link
                href={`/detail/${post.boundItem.module}/${post.boundItem.itemId}`}
                className="focus-ring inline-flex min-h-9 max-w-full cursor-pointer items-center gap-2 text-left text-xs text-slate-200 transition-colors duration-200 hover:text-white"
              >
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/[0.04] text-slate-400">
                  <PhotoStackIcon />
                </span>
                {post.boundItem.title}
              </Link>
            </div>
          ) : null}

          {media.length > 0 ? (
            <div className={`mt-4 grid gap-2.5 ${media.length === 1 ? "grid-cols-1 max-w-md" : "grid-cols-2 md:max-w-xl"}`}>
              {media.map((entry, index) => (
                <figure key={`${post.id}-media-${index}`} className="group relative overflow-hidden rounded-[4px] bg-[#0b1018]">
                  <img
                    src={entry.thumbnailUrl || entry.url}
                    alt={`动态配图 ${index + 1}`}
                    className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                    loading="lazy"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent" />
                </figure>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
