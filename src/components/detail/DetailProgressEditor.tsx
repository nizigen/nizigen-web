"use client";

import { useActionState, useState } from "react";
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

function SaveIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path
        d="M5 5.75A1.75 1.75 0 0 1 6.75 4h8.88c.46 0 .9.18 1.23.51l2.63 2.63c.33.33.51.77.51 1.23v8.88A1.75 1.75 0 0 1 18.25 19H6.75A1.75 1.75 0 0 1 5 17.25V5.75Zm3.5 0v4h7v-4"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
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
  const [selectedStatus, setSelectedStatus] = useState(status);
  const [state, action] = useActionState(submitDetailProgressAction, initialState);
  const [head = "", unit = "episode"] = progressSummary.split(" ");
  const [currentRaw, totalRaw] = head.split("/");
  const current = Number.parseInt(currentRaw ?? "0", 10);
  const total = Number.parseInt(totalRaw ?? "", 10);
  const parsedCurrent = Number.isFinite(current) ? current : 0;
  const parsedTotal = Number.isFinite(total) ? total : undefined;

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="module" value={module} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="unit" value={unit || "episode"} />
      <input type="hidden" name="expectedUpdatedAt" value={expectedUpdatedAt ?? ""} />
      <input type="hidden" name="current" value={String(parsedCurrent)} />
      <input type="hidden" name="total" value={parsedTotal ?? totalEpisodes ?? ""} />
      <input type="hidden" name="status" value={selectedStatus} />

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-0 items-center gap-3 text-sm text-slate-300">
          <span className="shrink-0">当前状态</span>
          <select
            value={selectedStatus}
            onChange={(event) => setSelectedStatus(event.target.value)}
            className="focus-ring h-11 rounded-full border border-white/10 bg-[#111827] px-4 text-sm text-slate-100 outline-none transition hover:border-white/18"
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="focus-ring inline-flex items-center gap-2 rounded-full bg-sky-400 px-4 py-2 text-sm font-medium text-slate-950">
          <SaveIcon />
          保存
        </button>
      </div>

      {state.message ? <p className={`text-sm ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</p> : null}
    </form>
  );
}
