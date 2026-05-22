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
    <article className="surface-base relative rounded-[28px] p-4 md:p-5">
      <div className="flex items-start gap-3">
        <CircleIdentityAvatar displayName={identity.displayName} avatarUrl={identity.avatarUrl} size="md" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="text-sm font-semibold text-slate-100">{identity.displayName}</p>
                <span className="rounded-full border border-white/10 px-2 py-0.5 text-[11px] text-slate-300">{moodLabel(post.mood)}</span>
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
                className="focus-ring w-full rounded-[20px] bg-white/[0.04] px-4 py-3 text-[15px] leading-7 text-slate-100 outline-none"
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
            <p className="mt-3 whitespace-pre-wrap text-[15px] leading-7 text-slate-100">{post.contentText}</p>
          ) : null}

          {post.tags.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {post.tags.map((tag) => (
                <span key={`${post.id}-${tag}`} className="rounded-full border border-sky-300/30 bg-sky-500/10 px-2 py-0.5 text-xs text-sky-200">
                  #{tag}
                </span>
              ))}
            </div>
          ) : null}

          {post.boundItem ? (
            <Link
              href={`/detail/${post.boundItem.module}/${post.boundItem.itemId}`}
              className="focus-ring mt-4 inline-flex min-h-11 max-w-full cursor-pointer items-center rounded-[20px] border border-white/10 bg-white/5 px-3 py-2 text-left text-xs text-slate-200 transition-colors duration-200 hover:bg-white/10"
            >
              {post.boundItem.title}
            </Link>
          ) : null}

          {media.length > 0 ? (
            <div className={`mt-4 grid gap-2 ${media.length === 1 ? "grid-cols-1 max-w-sm" : "grid-cols-2 md:max-w-lg"}`}>
              {media.map((entry, index) => (
                <img
                  key={`${post.id}-media-${index}`}
                  src={entry.thumbnailUrl || entry.url}
                  alt={`动态配图 ${index + 1}`}
                  className="aspect-[4/3] w-full rounded-[22px] object-cover"
                  loading="lazy"
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
