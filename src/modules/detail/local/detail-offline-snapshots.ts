import type { ModuleType } from "@/domain/entities/common";
import { getLocalValue, setLocalValue } from "@/storage/local/local-store";

type DetailModule = Exclude<ModuleType, "circle">;

export type DetailOfflineSnapshot = {
  id: string;
  module: DetailModule;
  title: string;
  subtitle?: string;
  coverUrl?: string;
  status: string;
  progressSummary: string;
  score?: number;
  favorite: boolean;
  summary?: string;
  updatedAt: string;
};

export type DetailOfflineSnapshotInput = Omit<DetailOfflineSnapshot, "updatedAt">;

export const detailOfflineSnapshotsKey = "detail:offline-snapshots";
const maxDetailOfflineSnapshots = 12;

function cleanOptional(value?: string): string | undefined {
  const clean = value?.trim();
  return clean ? clean : undefined;
}

export function getDetailOfflineSnapshots(): DetailOfflineSnapshot[] {
  return getLocalValue<DetailOfflineSnapshot[]>(detailOfflineSnapshotsKey, []);
}

export function getDetailOfflineSnapshot(module: DetailModule, id: string): DetailOfflineSnapshot | null {
  return getDetailOfflineSnapshots().find((snapshot) => snapshot.module === module && snapshot.id === id) ?? null;
}

export function recordDetailOfflineSnapshot(input: DetailOfflineSnapshotInput, now = new Date()): DetailOfflineSnapshot[] {
  const id = input.id.trim();
  const title = input.title.trim();
  if (!id || !title) {
    return getDetailOfflineSnapshots();
  }
  const subtitle = cleanOptional(input.subtitle);
  const coverUrl = cleanOptional(input.coverUrl);
  const summary = cleanOptional(input.summary);

  const nextSnapshot: DetailOfflineSnapshot = {
    id,
    module: input.module,
    title,
    status: input.status.trim() || "unknown",
    progressSummary: input.progressSummary.trim() || "未记录",
    favorite: input.favorite,
    updatedAt: now.toISOString(),
    ...(subtitle ? { subtitle } : {}),
    ...(coverUrl ? { coverUrl } : {}),
    ...(typeof input.score === "number" && Number.isFinite(input.score) ? { score: input.score } : {}),
    ...(summary ? { summary } : {})
  };

  const next = [
    nextSnapshot,
    ...getDetailOfflineSnapshots().filter((snapshot) => !(snapshot.id === nextSnapshot.id && snapshot.module === nextSnapshot.module))
  ].slice(0, maxDetailOfflineSnapshots);

  setLocalValue(detailOfflineSnapshotsKey, next);
  return next;
}
