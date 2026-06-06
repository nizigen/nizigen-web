"use client";

import { useEffect, useState } from "react";
import { FaIcon } from "@/components/ui/FaIcon";

export function AutoDismissToast({
  kind,
  message,
  onDismiss
}: {
  kind: "success" | "error";
  message: string;
  onDismiss?: () => void;
}) {
  const [visible, setVisible] = useState(Boolean(message));

  useEffect(() => {
    setVisible(Boolean(message));
    if (!message) {
      return;
    }
    const timer = window.setTimeout(() => {
      setVisible(false);
      onDismiss?.();
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss]);

  if (!message || !visible) {
    return null;
  }

  const tone = kind === "success"
    ? "border-emerald-300/25 bg-emerald-300/12 text-emerald-50"
    : "border-rose-300/25 bg-rose-300/12 text-rose-50";

  return (
    <div className={`fixed bottom-5 left-1/2 z-[70] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-2xl border px-4 py-3 text-sm shadow-[0_18px_60px_-28px_rgba(15,23,42,0.95)] backdrop-blur ${tone}`} role="status">
      <FaIcon name={kind === "success" ? "check" : "xmark"} className="h-4 w-4 shrink-0" />
      <span className="min-w-0">{message}</span>
    </div>
  );
}
