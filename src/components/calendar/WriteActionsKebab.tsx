"use client";
import { useState } from "react";

type Props = {
  eventId: string;
  isUserAdjusted: boolean;
  onAdjustAction?: (eventId: string) => void;
  onResetAction?: (eventId: string) => void;
};

export function WriteActionsKebab({ eventId, isUserAdjusted, onAdjustAction, onResetAction }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="更多操作"
        className="focus-ring h-8 w-8 rounded-full bg-slate-900/60 text-xs text-slate-200 hover:bg-slate-900/80"
      >
        ⋯
      </button>
      {open ? (
        <div
          role="menu"
          className="surface-base rounded-card absolute right-0 top-9 z-10 min-w-[10rem] p-1 text-xs shadow-lg"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onAdjustAction?.(eventId);
            }}
            className="block w-full rounded-md px-2 py-1.5 text-left hover:bg-white/5"
          >
            改成我的时间
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={!isUserAdjusted}
            onClick={() => {
              setOpen(false);
              onResetAction?.(eventId);
            }}
            className="block w-full rounded-md px-2 py-1.5 text-left hover:bg-white/5 disabled:opacity-40"
          >
            恢复来源时间
          </button>
        </div>
      ) : null}
    </div>
  );
}
