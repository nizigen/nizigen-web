"use client";

import { useActionState, useMemo, useState } from "react";
import { submitDetailProgressAction, type DetailFormState } from "@/app/detail/actions";
import { ModuleType } from "@/domain/entities/common";

const initialState: DetailFormState = {
  ok: false,
  message: ""
};

const statusOptions: Array<{ value: string; label: string }> = [
  { value: "planned", label: "想看" },
  { value: "in_progress", label: "在看" },
  { value: "completed", label: "看完了" },
  { value: "paused", label: "暂停" },
  { value: "dropped", label: "弃了" }
];

function parseProgress(progressSummary: string): { current: number; total?: number; unit: string } {
  const [head = "", unit = "episode"] = progressSummary.split(" ");
  const [currentRaw, totalRaw] = head.split("/");
  const current = Number.parseInt(currentRaw ?? "0", 10);
  const total = Number.parseInt(totalRaw ?? "", 10);
  return {
    current: Number.isFinite(current) ? current : 0,
    total: Number.isFinite(total) ? total : undefined,
    unit
  };
}

function unitLabel(module: ModuleType) {
  if (module === "novel") return "章";
  if (module === "game") return "小时";
  if (module === "goods") return "件";
  return "话";
}

export function DetailProgressEditor({
  module,
  id,
  status,
  progressSummary,
  totalEpisodes,
  expectedUpdatedAt
}: {
  module: ModuleType;
  id: string;
  status: string;
  progressSummary: string;
  totalEpisodes?: number;
  expectedUpdatedAt?: string | null;
}) {
  const parsed = useMemo(() => parseProgress(progressSummary), [progressSummary]);
  const [selectedStatus, setSelectedStatus] = useState(status);
  const [state, action] = useActionState(submitDetailProgressAction, initialState);
  const itemUnitLabel = unitLabel(module);

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="module" value={module} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="unit" value={parsed.unit || "episode"} />
      <input type="hidden" name="expectedUpdatedAt" value={expectedUpdatedAt ?? ""} />
      <input type="hidden" name="current" value={String(parsed.current)} />
      <input type="hidden" name="total" value={parsed.total ?? totalEpisodes ?? ""} />

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-0 items-center gap-3 text-sm text-slate-300">
          <span className="shrink-0">当前状态</span>
          <select
            value={selectedStatus}
            onChange={(event) => setSelectedStatus(event.target.value)}
            className="focus-ring h-10 rounded-full bg-white/[0.06] px-4 text-sm text-slate-100 outline-none"
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="focus-ring rounded-full bg-sky-400 px-4 py-2 text-sm font-medium text-slate-950">
          保存
        </button>
        <span className="text-sm text-slate-500">
          当前进度保持在第 {parsed.current} {itemUnitLabel}
        </span>
      </div>

      <input type="hidden" name="status" value={selectedStatus} />

      {state.message ? <p className={`text-sm ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</p> : null}
    </form>
  );
}
