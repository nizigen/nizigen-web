"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { AutoSaveState } from "@/hooks/useAutoSaveField";

type Props = {
  displayName: string;
  avatarUrl?: string;
  state: AutoSaveState;
  errorMessage: string | null;
  onSelectFile: (file: File) => Promise<void>;
};

const STATE_LABELS: Record<AutoSaveState, { text: string; className: string }> = {
  idle: { text: "已同步到朋友圈和公开资料", className: "text-slate-400" },
  dirty: { text: "准备保存头像...", className: "text-amber-300" },
  saving: { text: "头像保存中...", className: "text-sky-300" },
  saved: { text: "头像已同步到朋友圈和公开资料", className: "text-emerald-300" },
  error: { text: "头像保存失败", className: "text-rose-300" },
  retrying: { text: "头像重试中...", className: "text-amber-300" }
};

export function MineAvatarUploadField({ displayName, avatarUrl, state, errorMessage, onSelectFile }: Props) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const activePreview = previewUrl ?? avatarUrl ?? "/icon.png";
  const fallbackLabel = useMemo(() => {
    const base = displayName.trim() || "我";
    return base.charAt(0).toUpperCase() || "我";
  }, [displayName]);

  async function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(URL.createObjectURL(file));
    setFileName(file.name);

    try {
      await onSelectFile(file);
    } finally {
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  const stateLabel = STATE_LABELS[state];

  function openPicker() {
    const node = inputRef.current;
    if (!node) {
      return;
    }
    if (typeof node.showPicker === "function") {
      node.showPicker();
      return;
    }
    node.click();
  }

  return (
    <div className="space-y-3">
      <label
        htmlFor={inputId}
        className={`focus-ring group relative block h-28 w-28 shrink-0 cursor-pointer overflow-hidden rounded-[30px] border border-white/10 bg-white/6 shadow-[0_18px_40px_rgba(0,0,0,0.24)] transition hover:border-white/20 ${
          state === "error" ? "ring-2 ring-rose-500/40" : ""
        }`}
      >
        <img src={activePreview} alt={`${displayName || "用户"} 的头像`} className="h-full w-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3 py-2 text-left text-[11px] text-white/92">
          更换头像
        </div>
        <input
          id={inputId}
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="absolute inset-0 cursor-pointer opacity-0"
          onChange={handleChange}
          aria-label="选择头像文件"
        />
      </label>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openPicker}
            className="focus-ring inline-flex min-h-11 items-center rounded-full border border-white/12 bg-white/[0.05] px-4 text-sm text-slate-100 transition hover:bg-white/[0.09]"
          >
            从设备选择照片
          </button>
          <span className="rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs text-slate-400">JPG / PNG / WebP</span>
        </div>
        <p className={`text-xs ${stateLabel.className}`}>{state === "error" ? errorMessage ?? stateLabel.text : stateLabel.text}</p>
        {fileName ? <p className="text-xs text-slate-500">{fileName}</p> : <p className="text-xs text-slate-500">未上传时会使用项目默认头像。</p>}
      </div>
    </div>
  );
}
