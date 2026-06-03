"use client";

import { useState } from "react";
import Link from "next/link";
import { FaIcon, type FaIconName } from "@/components/ui/FaIcon";

const fabActions = [
  { label: "新建目录", href: "/album#album-folder-form", icon: "folder-plus" },
  { label: "素材来源", href: "/album#album-source-guide", icon: "file-import" },
  { label: "回收站", href: "/album/trash", icon: "folder" }
] satisfies Array<{ label: string; href: string; icon: FaIconName }>;

export function FabMenu() {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-8 right-8 z-50 flex flex-col items-end gap-3">
      {open ? (
        <div className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-[#121827]/96 p-3 shadow-[0_12px_40px_rgba(0,0,0,0.4)]">
          {fabActions.map((action) => (
            <Link
              key={action.label}
              href={action.href}
              className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-white transition hover:bg-white/[0.08]"
              onClick={() => setOpen(false)}
            >
              <FaIcon name={action.icon} className="h-4 w-4 text-sky-200" />
              <span>{action.label}</span>
            </Link>
          ))}
        </div>
      ) : null}
      <button
        onClick={() => setOpen((value) => !value)}
        className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0b5f98] text-2xl text-white shadow-lg transition hover:bg-[#0d72b5]"
        aria-label="操作菜单"
      >
        <FaIcon name={open ? "xmark" : "folder-plus"} className="h-5 w-5" />
      </button>
    </div>
  );
}
