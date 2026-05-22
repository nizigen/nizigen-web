"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { AutoSaveState } from "@/hooks/useAutoSaveField";

type Props = {
  displayName: string;
  avatarUrl?: string;
  state: AutoSaveState;
  errorMessage: string | null;
  onSelectFile: (file: File) => Promise<void>;
};

export function MineAvatarUploadField({ displayName, avatarUrl, state, errorMessage, onSelectFile }: Props) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const activePreview = previewUrl ?? avatarUrl ?? "/icon.png";

  async function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(URL.createObjectURL(file));

    try {
      await onSelectFile(file);
    } finally {
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  return (
    <div className="flex flex-col items-center text-center">
      <div
        className={`relative h-[124px] w-[124px] shrink-0 rounded-full border border-white/12 bg-white/6 p-1 shadow-[0_20px_60px_rgba(0,0,0,0.35)] md:h-[148px] md:w-[148px] ${
          state === "error" ? "ring-2 ring-rose-500/40" : ""
        }`}
      >
        <div className="h-full w-full overflow-hidden rounded-full border border-white/10 bg-[radial-gradient(circle_at_35%_30%,rgba(255,255,255,0.24),transparent_24%),linear-gradient(180deg,#1a1c24,#111216)]">
          <img src={activePreview} alt={`${displayName || "用户"} 的头像`} className="h-full w-full object-cover" />
        </div>
        <label
          htmlFor={inputId}
          className="focus-ring absolute bottom-1 right-1 grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-white/16 bg-[rgba(15,16,24,0.88)] text-white shadow-[0_12px_28px_rgba(0,0,0,0.36)] backdrop-blur transition hover:border-white/28 hover:bg-[rgba(24,26,38,0.94)]"
          aria-label="更换头像"
          title="更换头像"
        >
          <svg viewBox="0 0 24 24" className="h-[17px] w-[17px]" aria-hidden="true">
            <path
              d="M8.7 6.25 9.9 4.7c.32-.42.82-.66 1.35-.66h1.5c.53 0 1.03.24 1.35.66l1.2 1.55h1.45A2.25 2.25 0 0 1 19 8.5v8.25A2.25 2.25 0 0 1 16.75 19h-9.5A2.25 2.25 0 0 1 5 16.75V8.5a2.25 2.25 0 0 1 2.25-2.25H8.7Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="12.6" r="3.1" fill="none" stroke="currentColor" strokeWidth="1.7" />
          </svg>
        </label>
        <input
          id={inputId}
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="sr-only"
          onChange={handleChange}
          aria-label="选择头像文件"
        />
      </div>
      {state === "error" ? <p className="mt-2 text-xs text-rose-300">{errorMessage ?? "头像保存失败"}</p> : null}
    </div>
  );
}
