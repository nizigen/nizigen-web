import { detailMomentDraftKeyPrefix } from "@/modules/detail/local/detail-moment-drafts";
import { detailOfflineSnapshotsKey } from "@/modules/detail/local/detail-offline-snapshots";
import { recentDetailVisitsKey } from "@/modules/detail/local/recent-detail-visits";

export type BrowserLocalDetailSnapshotPreview = {
  key: string;
  module: string;
  title: string;
  progressSummary: string;
  updatedAt: string;
};

export type BrowserLocalSummary = {
  managedKeyCount: number;
  recentVisitCount: number;
  detailSnapshotCount: number;
  momentDraftCount: number;
  detailSnapshotPreviews: BrowserLocalDetailSnapshotPreview[];
  summaryText: string;
};

function countArray(value: unknown): number {
  return Array.isArray(value) ? value.length : 0;
}

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function getDetailSnapshotPreviews(value: unknown): BrowserLocalDetailSnapshotPreview[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((entry) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
        return null;
      }
      const record = entry as Record<string, unknown>;
      const id = readString(record.id);
      const module = readString(record.module);
      const title = readString(record.title);
      if (!id || !module || !title) {
        return null;
      }
      return {
        key: `${module}:${id}`,
        module,
        title,
        progressSummary: readString(record.progressSummary) || "未记录",
        updatedAt: readString(record.updatedAt)
      };
    })
    .filter((entry): entry is BrowserLocalDetailSnapshotPreview => Boolean(entry))
    .slice(0, 3);
}

export function getBrowserLocalSummary(snapshot: Record<string, unknown>): BrowserLocalSummary {
  const managedKeyCount = Object.keys(snapshot).length;
  const recentVisitCount = countArray(snapshot[recentDetailVisitsKey]);
  const detailSnapshotCount = countArray(snapshot[detailOfflineSnapshotsKey]);
  const detailSnapshotPreviews = getDetailSnapshotPreviews(snapshot[detailOfflineSnapshotsKey]);
  const momentDraftCount = Object.keys(snapshot).filter((key) => key.startsWith(detailMomentDraftKeyPrefix)).length;
  const parts = [
    detailSnapshotCount > 0 ? `详情快照 ${detailSnapshotCount} 条` : null,
    recentVisitCount > 0 ? `最近访问 ${recentVisitCount} 条` : null,
    momentDraftCount > 0 ? `感想草稿 ${momentDraftCount} 条` : null
  ].filter((part): part is string => Boolean(part));

  return {
    managedKeyCount,
    recentVisitCount,
    detailSnapshotCount,
    momentDraftCount,
    detailSnapshotPreviews,
    summaryText: parts.length > 0 ? `当前浏览器已保存：${parts.join("，")}。` : "当前浏览器还没有保存可展示的临时状态。"
  };
}
