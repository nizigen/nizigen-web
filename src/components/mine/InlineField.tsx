"use client";

import { type RefObject, useEffect, useRef } from "react";
import type { AutoSaveState } from "@/hooks/useAutoSaveField";

type InlineFieldProps = {
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  state: AutoSaveState;
  errorMessage: string | null;
  className?: string;
  containerClassName?: string;
  placeholder?: string;
  multiline?: boolean;
};

const STATE_INDICATORS: Record<AutoSaveState, { label: string; className: string }> = {
  idle: { label: "", className: "" },
  dirty: { label: "未保存", className: "text-amber-400" },
  saving: { label: "保存中...", className: "text-blue-400" },
  saved: { label: "已保存", className: "text-emerald-400" },
  error: { label: "保存失败", className: "text-rose-400" },
  retrying: { label: "重试中...", className: "text-amber-400" }
};

export function InlineField({
  value,
  onChange,
  onBlur,
  state,
  errorMessage,
  className = "",
  containerClassName = "",
  placeholder,
  multiline = false
}: InlineFieldProps) {
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const indicator = STATE_INDICATORS[state];

  useEffect(() => {
    if (!multiline) {
      return;
    }
    const textarea = inputRef.current as HTMLTextAreaElement | null;
    if (!textarea) {
      return;
    }
    textarea.style.height = "0px";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [multiline, value]);

  useEffect(() => {
    if (state === "error") {
      inputRef.current?.focus();
    }
  }, [state]);

  const inputClass = `w-full bg-transparent outline-none transition ${state === "error" ? "rounded ring-2 ring-rose-500/40" : ""} ${className}`;

  return (
    <div className={`relative ${containerClassName}`}>
      {multiline ? (
        <textarea
          ref={inputRef as RefObject<HTMLTextAreaElement>}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          className={`${inputClass} resize-none overflow-hidden`}
          placeholder={placeholder}
          rows={3}
        />
      ) : (
        <input
          ref={inputRef as RefObject<HTMLInputElement>}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          className={inputClass}
          placeholder={placeholder}
        />
      )}

      {state !== "idle" && <span className={`absolute -top-4 right-0 text-[10px] ${indicator.className}`}>{indicator.label}</span>}
      {state === "error" && errorMessage && <p className="mt-0.5 text-[10px] text-rose-400">{errorMessage}</p>}
    </div>
  );
}
