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

export function MinePageShell({ sections, children }: { sections: SectionMeta[]; children: ReactNode }) {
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
      <div className="pb-10">
        <div className="sticky top-0 z-10 mb-4 flex items-center justify-between border-b border-white/10 bg-[#0f0f12]/95 py-2 backdrop-blur">
          <h1 className="text-lg font-semibold">我的</h1>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            {status.savingCount > 0 && <span className="text-blue-400">保存中 ({status.savingCount})...</span>}
            {status.errorCount > 0 && <span className="text-rose-400">{status.errorCount} 个分区保存失败</span>}
            {status.savingCount === 0 && status.errorCount === 0 && <span className="text-emerald-400">已同步</span>}
          </div>
        </div>
        <div className="mx-auto max-w-2xl space-y-6">{children}</div>
      </div>
    </MineStatusContext.Provider>
  );
}
