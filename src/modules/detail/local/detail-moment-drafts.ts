import type { ModuleType } from "@/domain/entities/common";
import { getLocalValue, removeLocalValue, setLocalValue } from "@/storage/local/local-store";

type DetailModule = Exclude<ModuleType, "circle">;
export const detailMomentDraftKeyPrefix = "detail:moment-draft:";

export type DetailMomentDraft = {
  contentText: string;
  selectedEpisode: string;
  syncToCircle: boolean;
  updatedAt: string;
};

export function getDetailMomentDraftKey(module: DetailModule, id: string): string {
  return `${detailMomentDraftKeyPrefix}${module}:${id}`;
}

export function getDetailMomentDraft(module: DetailModule, id: string): DetailMomentDraft | null {
  return getLocalValue<DetailMomentDraft | null>(getDetailMomentDraftKey(module, id), null);
}

export function saveDetailMomentDraft(
  module: DetailModule,
  id: string,
  input: Omit<DetailMomentDraft, "updatedAt">,
  now = new Date()
): DetailMomentDraft | null {
  const contentText = input.contentText.trimStart();
  const selectedEpisode = input.selectedEpisode.trim();
  if (!contentText && !selectedEpisode && !input.syncToCircle) {
    clearDetailMomentDraft(module, id);
    return null;
  }
  const draft = {
    contentText,
    selectedEpisode,
    syncToCircle: input.syncToCircle,
    updatedAt: now.toISOString()
  };
  setLocalValue(getDetailMomentDraftKey(module, id), draft);
  return draft;
}

export function clearDetailMomentDraft(module: DetailModule, id: string): void {
  removeLocalValue(getDetailMomentDraftKey(module, id));
}
