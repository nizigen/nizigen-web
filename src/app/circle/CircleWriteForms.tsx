"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { CircleFormState, submitCreateCirclePostAction, submitDeleteCirclePostAction } from "@/app/circle/actions";
import { CircleAlbumPicker, CircleSelectedAsset } from "@/components/circle/CircleAlbumPicker";
import { ModuleType } from "@/domain/entities/common";

const initialState: CircleFormState = {
  ok: false,
  message: ""
};

type CircleBindTarget = {
  module: ModuleType;
  itemId: string;
  title: string;
};

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="focus-ring btn-primary min-h-11 px-6 py-2 text-sm disabled:opacity-60">
      {pending ? "提交中..." : label}
    </button>
  );
}

function DeleteSubmitButton({ variant = "inline" }: { variant?: "inline" | "menu" }) {
  const { pending } = useFormStatus();
  if (variant === "menu") {
    return (
      <button
        type="submit"
        disabled={pending}
        className="focus-ring flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-[14px] px-3 py-2 text-left text-sm text-rose-200 transition-colors duration-200 hover:bg-rose-500/12 disabled:opacity-60"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
          <path
            d="M4 7h16M9.5 7V5.75A1.75 1.75 0 0 1 11.25 4h1.5A1.75 1.75 0 0 1 14.5 5.75V7M8.5 10.5v5M12 10.5v5M15.5 10.5v5M6.75 7l.7 10.04A2 2 0 0 0 9.44 19h5.12a2 2 0 0 0 1.99-1.96L17.25 7"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
        </svg>
        {pending ? "删除中..." : "删除动态"}
      </button>
    );
  }

  return (
    <button
      type="submit"
      disabled={pending}
      className="focus-ring min-h-11 rounded-full border border-rose-300/50 bg-rose-500/10 px-4 py-2 text-xs text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-60"
    >
      {pending ? "删除中..." : "删除动态"}
    </button>
  );
}

function moduleLabel(module: ModuleType) {
  if (module === "anime") {
    return "动漫";
  }
  if (module === "comic") {
    return "漫画";
  }
  return module;
}

export function CircleCreateForm({
  onCancel,
  mode = "text",
  autoOpenAlbumSignal = 0,
  bindTargets = []
}: {
  onCancel?: () => void;
  mode?: "text" | "image";
  autoOpenAlbumSignal?: number;
  bindTargets?: CircleBindTarget[];
}) {
  const [state, action] = useActionState(submitCreateCirclePostAction, initialState);
  const [selectedAssets, setSelectedAssets] = useState<CircleSelectedAsset[]>([]);
  const [selectedBindItemId, setSelectedBindItemId] = useState("");
  const isImageMode = mode === "image";

  const selectedBindTarget = bindTargets.find((target) => target.itemId === selectedBindItemId) ?? null;
  const groupedTargets = useMemo(() => {
    return {
      anime: bindTargets.filter((target) => target.module === "anime"),
      comic: bindTargets.filter((target) => target.module === "comic")
    };
  }, [bindTargets]);

  return (
    <form action={action} className="space-y-5">
      {selectedAssets.map((asset) => (
        <input key={asset.id} type="hidden" name="assetIds" value={asset.id} />
      ))}
      {selectedBindTarget ? (
        <>
          <input type="hidden" name="boundModule" value={selectedBindTarget.module} />
          <input type="hidden" name="boundItemId" value={selectedBindTarget.itemId} />
          <input type="hidden" name="boundTitle" value={selectedBindTarget.title} />
        </>
      ) : null}

      <div className="space-y-1">
        <label htmlFor="circle-content" className="text-sm font-medium text-slate-100">
          {isImageMode ? "配文" : "这一刻的想法"}
        </label>
        <p className="text-xs leading-5 text-slate-400">
          {isImageMode ? "先挑图，再决定这条动态要不要补一句话。" : "保留纯文字发布，但把入口和版式收得更轻。"}
        </p>
      </div>

      <textarea
        id="circle-content"
        name="contentText"
        aria-label="content"
        placeholder={isImageMode ? "给这组图片配一句话..." : "这一刻在想什么？写下来留给未来的自己。"}
        rows={5}
        className="focus-ring w-full rounded-[18px] border border-white/8 bg-transparent px-0 py-2 text-base leading-7 text-slate-100 placeholder:text-slate-500"
      />

      {bindTargets.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-slate-100">关联作品</p>
            {selectedBindTarget ? (
              <button
                type="button"
                onClick={() => setSelectedBindItemId("")}
                className="focus-ring text-xs text-slate-400 transition hover:text-slate-200"
              >
                清除
              </button>
            ) : null}
          </div>

          {groupedTargets.anime.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs text-slate-500">关联动漫</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {groupedTargets.anime.map((target) => {
                  const active = target.itemId === selectedBindItemId;
                  return (
                    <button
                      key={`${target.module}-${target.itemId}`}
                      type="button"
                      onClick={() => setSelectedBindItemId((current) => (current === target.itemId ? "" : target.itemId))}
                      className={`focus-ring shrink-0 rounded-full px-3 py-2 text-xs transition ${
                        active ? "bg-white text-slate-950" : "bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]"
                      }`}
                    >
                      {target.title}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {groupedTargets.comic.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs text-slate-500">关联漫画</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {groupedTargets.comic.map((target) => {
                  const active = target.itemId === selectedBindItemId;
                  return (
                    <button
                      key={`${target.module}-${target.itemId}`}
                      type="button"
                      onClick={() => setSelectedBindItemId((current) => (current === target.itemId ? "" : target.itemId))}
                      className={`focus-ring shrink-0 rounded-full px-3 py-2 text-xs transition ${
                        active ? "bg-white text-slate-950" : "bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]"
                      }`}
                    >
                      {target.title}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {selectedBindTarget ? (
            <p className="text-xs text-sky-200/85">{`当前已关联${moduleLabel(selectedBindTarget.module)}：${selectedBindTarget.title}`}</p>
          ) : null}
        </div>
      ) : null}

      {isImageMode ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-slate-100">图片</p>
            <Link href="/album" className="focus-ring text-xs text-sky-200 transition-colors duration-200 hover:text-sky-100">
              打开完整相册
            </Link>
          </div>
          <CircleAlbumPicker selectedAssets={selectedAssets} onChange={setSelectedAssets} autoOpenSignal={autoOpenAlbumSignal} />
        </div>
      ) : null}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {onCancel ? (
          <button type="button" onClick={onCancel} className="focus-ring btn-secondary min-h-11 px-6 py-2 text-sm">
            取消
          </button>
        ) : null}
        <SubmitButton label={isImageMode ? "发布图文" : "发布文字"} />
      </div>

      {state.message ? <p className={`text-sm ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</p> : null}
    </form>
  );
}

export function CircleDeleteForm({
  id,
  variant = "inline"
}: {
  id: string;
  variant?: "inline" | "menu";
}) {
  const [state, action] = useActionState(submitDeleteCirclePostAction, initialState);
  return (
    <form action={action} className={variant === "menu" ? "w-full" : "inline-flex items-center gap-1"}>
      <input type="hidden" name="id" value={id} />
      <DeleteSubmitButton variant={variant} />
      {variant === "inline" && state.message ? <span className={`text-[11px] ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</span> : null}
    </form>
  );
}
