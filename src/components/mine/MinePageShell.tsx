"use client";

import { createContext, type Dispatch, type ReactNode, type SetStateAction, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { AutoSaveState } from "@/hooks/useAutoSaveField";
import type { MineVm } from "@/modules/mine/services/mine-service";

type SectionState = AutoSaveState | "idle";

type SectionMeta = {
  id: string;
  label: string;
};

type MineStatusContextValue = {
  reportSectionState: (sectionId: string, state: SectionState) => void;
};

const MineStatusContext = createContext<MineStatusContextValue | null>(null);
const MinePreviewContext = createContext<{ preview: MineVm; setPreview: Dispatch<SetStateAction<MineVm>> } | null>(null);

export function useMineSectionStateReporter(sectionId: string, state: SectionState) {
  const ctx = useContext(MineStatusContext);
  useEffect(() => {
    if (!ctx) {
      return;
    }
    ctx.reportSectionState(sectionId, state);
  }, [ctx, sectionId, state]);
}

export function useMinePreviewState() {
  const ctx = useContext(MinePreviewContext);
  return ctx?.preview ?? null;
}

export function useMinePreviewUpdater() {
  const ctx = useContext(MinePreviewContext);
  return ctx?.setPreview ?? null;
}

export function MinePageShell({
  sections,
  children,
  aside,
  initialPreview
}: {
  sections: SectionMeta[];
  children: ReactNode;
  aside?: ReactNode;
  initialPreview: MineVm;
}) {
  const [sectionStates, setSectionStates] = useState<Record<string, SectionState>>(() =>
    Object.fromEntries(sections.map((section) => [section.id, "idle"]))
  );
  const [preview, setPreview] = useState<MineVm>(initialPreview);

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
      <MinePreviewContext.Provider value={{ preview, setPreview }}>
        <div className="space-y-5 pb-10">
          <div className="flex flex-wrap items-center justify-end gap-2 text-xs">
            {status.savingCount > 0 && <span className="rounded-full border border-sky-300/26 bg-sky-500/10 px-3 py-1 text-sky-200">保存中 {status.savingCount} 项</span>}
            {status.errorCount > 0 && <span className="rounded-full border border-rose-300/26 bg-rose-500/10 px-3 py-1 text-rose-200">{status.errorCount} 个分区保存失败</span>}
          </div>
          <div className={`grid gap-6 ${aside ? "xl:grid-cols-[minmax(0,1fr)_360px]" : ""}`}>
            <div className="space-y-6">{children}</div>
            {aside ? <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">{aside}</aside> : null}
          </div>
        </div>
      </MinePreviewContext.Provider>
    </MineStatusContext.Provider>
  );
}
