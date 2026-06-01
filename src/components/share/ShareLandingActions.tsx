"use client";

import { useState } from "react";

type ShareLandingActionsProps = {
  title: string;
  text: string;
  path: string;
};

function buildShareUrl(path: string): string {
  if (typeof window === "undefined") {
    return path;
  }
  return new URL(path, window.location.origin).toString();
}

async function writeClipboard(text: string): Promise<boolean> {
  if (!navigator.clipboard?.writeText) {
    return false;
  }
  await navigator.clipboard.writeText(text);
  return true;
}

export function ShareLandingActions({ title, text, path }: ShareLandingActionsProps) {
  const [message, setMessage] = useState("");

  async function shareToSystem() {
    const url = buildShareUrl(path);
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        setMessage("已打开系统分享面板");
        return;
      }
      const copied = await writeClipboard(url);
      setMessage(copied ? "当前浏览器不支持系统分享，已复制链接" : "当前浏览器不支持系统分享");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setMessage("已取消分享");
        return;
      }
      setMessage("系统分享失败，请复制链接后手动发送");
    }
  }

  async function copyLink() {
    const copied = await writeClipboard(buildShareUrl(path));
    setMessage(copied ? "分享链接已复制" : "当前浏览器无法写入剪贴板");
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => void shareToSystem()}
        className="focus-ring inline-flex min-h-10 items-center rounded-full bg-cyan-200 px-4 text-sm font-medium text-slate-950 transition hover:bg-cyan-100"
      >
        系统分享
      </button>
      <button
        type="button"
        onClick={() => void copyLink()}
        className="focus-ring inline-flex min-h-10 items-center rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm text-slate-200 transition hover:bg-white/[0.08]"
      >
        复制链接
      </button>
      {message ? <span className="text-xs text-slate-500">{message}</span> : null}
    </div>
  );
}
