"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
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
  const router = useRouter();
  const formRef = useRef<HTMLFormElement | null>(null);
  const submitRef = useRef<HTMLButtonElement | null>(null);
  const [selectedStatus, setSelectedStatus] = useState(status);
  const [hydrated, setHydrated] = useState(false);
  const [state, action] = useActionState(submitDetailProgressAction, initialState);
  const [head = "", unit = "episode"] = progressSummary.split(" ");
  const [currentRaw, totalRaw] = head.split("/");
  const current = Number.parseInt(currentRaw ?? "0", 10);
  const total = Number.parseInt(totalRaw ?? "", 10);
  const parsedCurrent = Number.isFinite(current) ? current : 0;
  const parsedTotal = Number.isFinite(total) ? total : undefined;
  const maxProgress = parsedTotal ?? totalEpisodes;
  const resolvedUnit = unit || "episode";
  const resolvedTotal = maxProgress ?? "";

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    setSelectedStatus(status);
  }, [status]);

  useEffect(() => {
    if (!hydrated || selectedStatus === status) {
      return;
    }
    submitRef.current?.click();
  }, [hydrated, selectedStatus, status]);

  useEffect(() => {
    if (state.ok) {
      router.refresh();
    }
  }, [router, state.ok]);

  function handleStatusValue(value: string) {
    setSelectedStatus(value);
  }

  return (
    <div className="space-y-4" data-hydrated={hydrated ? "true" : "false"} data-testid="detail-progress-editor">
      <form ref={formRef} action={action} className="space-y-3">
        <input type="hidden" name="module" value={module} />
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="unit" value={resolvedUnit} />
        <input type="hidden" name="expectedUpdatedAt" value={expectedUpdatedAt ?? ""} />
        <input type="hidden" name="current" value={String(parsedCurrent)} />
        <input type="hidden" name="total" value={resolvedTotal} />

        <label className="flex min-w-0 flex-col gap-2 text-sm text-slate-300">
          <span className="shrink-0">当前状态</span>
          <select
            name="status"
            value={selectedStatus}
            onChange={(event) => {
              handleStatusValue(event.target.value);
            }}
            onInput={(event) => {
              handleStatusValue(event.currentTarget.value);
            }}
            className="focus-ring h-11 rounded-full border border-white/10 bg-[#111827] px-4 text-sm text-slate-100 outline-none transition hover:border-white/18"
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button ref={submitRef} type="submit" className="sr-only" tabIndex={-1} aria-hidden="true">
          保存状态
        </button>
      </form>
      {state.message ? <p className={`text-sm ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</p> : null}
    </div>
  );
}
