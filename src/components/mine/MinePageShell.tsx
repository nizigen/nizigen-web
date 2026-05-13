"use client";

import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { AutoSaveState } from "@/hooks/useAutoSaveField";

type SectionState = AutoSaveState | "idle";

type SectionMeta = {
  id: string;
  label: string;
};

type MineStatusContextValue = {
  reportSectionState: (sectionId: string, state: SectionState) => void;
};

const MineStatusContext = createContext<MineStatusContextValue | null>(null);

export function useMineSectionStateReporter(sectionId: string, state: SectionState) {
  const ctx = useContext(MineStatusContext);
  useEffect(() => {
    if (!ctx) {
      return;
    }
    ctx.reportSectionState(sectionId, state);
  }, [ctx, sectionId, state]);
}

export function MinePageShell({
  sections,
  children,
  aside
}: {
  sections: SectionMeta[];
  children: ReactNode;
  aside?: ReactNode;
}) {
  const [sectionStates, setSectionStates] = useState<Record<string, SectionState>>(() =>
    Object.fromEntries(sections.map((section) => [section.id, "idle"]))
  );

  const reportSectionState = useCallback((sectionId: string, state: SectionState) => {
    setSectionStates((prev) => {
      if (prev[sectionId] === state) {
        return prev;
      }
      return {
        ...prev,
        [sectionId]: state
      };
    });
  }, []);

  const status = useMemo(() => {
    const values = Object.values(sectionStates);
    const savingCount = values.filter((value) => value === "dirty" || value === "saving" || value === "retrying").length;
    const errorCount = values.filter((value) => value === "error").length;
    return { savingCount, errorCount };
  }, [sectionStates]);

  return (
    <MineStatusContext.Provider value={{ reportSectionState }}>
      <div className="space-y-6 pb-10">
        <header className="surface-base overflow-hidden rounded-[32px]">
          <div className="relative px-5 py-5 md:px-7">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(125,211,252,0.12),transparent_28%),radial-gradient(circle_at_top_right,rgba(129,140,248,0.14),transparent_32%),linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0))]" />
            <div className="relative flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-[0.28em] text-slate-400">个人主页</p>
                <h1 className="text-3xl font-semibold tracking-tight text-white">我的主页</h1>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {status.savingCount > 0 && <span className="rounded-full border border-sky-300/30 bg-sky-500/10 px-3 py-1 text-sky-200">保存中 {status.savingCount} 项</span>}
                {status.errorCount > 0 && <span className="rounded-full border border-rose-300/30 bg-rose-500/10 px-3 py-1 text-rose-200">{status.errorCount} 个分区保存失败</span>}
                {status.savingCount === 0 && status.errorCount === 0 && <span className="rounded-full border border-emerald-300/30 bg-emerald-500/10 px-3 py-1 text-emerald-200">资料已同步</span>}
              </div>
            </div>
          </div>
        </header>
        <div className={`grid gap-6 ${aside ? "xl:grid-cols-[minmax(0,1.3fr)_360px]" : ""}`}>
          <div className="space-y-6">{children}</div>
          {aside ? <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">{aside}</aside> : null}
        </div>
      </div>
    </MineStatusContext.Provider>
  );
}
