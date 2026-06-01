import type { ModuleType } from "@/domain/entities/common";
import { getLocalValue, setLocalValue } from "@/storage/local/local-store";

export type RecentDetailVisit = {
  id: string;
  module: Exclude<ModuleType, "circle">;
  title: string;
  visitedAt: string;
};

export const recentDetailVisitsKey = "detail:recent-visits";
const maxRecentDetailVisits = 12;

export function getRecentDetailVisits(): RecentDetailVisit[] {
  return getLocalValue<RecentDetailVisit[]>(recentDetailVisitsKey, []);
}

export function recordRecentDetailVisit(input: Omit<RecentDetailVisit, "visitedAt">, now = new Date()): RecentDetailVisit[] {
  const title = input.title.trim();
  if (!input.id.trim() || !title) {
    return getRecentDetailVisits();
  }
  const nextVisit: RecentDetailVisit = {
    id: input.id.trim(),
    module: input.module,
    title,
    visitedAt: now.toISOString()
  };
  const next = [
    nextVisit,
    ...getRecentDetailVisits().filter((visit) => !(visit.id === nextVisit.id && visit.module === nextVisit.module))
  ].slice(0, maxRecentDetailVisits);
  setLocalValue(recentDetailVisitsKey, next);
  return next;
}
