import { detailMomentDraftKeyPrefix } from "@/modules/detail/local/detail-moment-drafts";
import { detailOfflineSnapshotsKey } from "@/modules/detail/local/detail-offline-snapshots";
import { recentDetailVisitsKey } from "@/modules/detail/local/recent-detail-visits";

export type BrowserLocalSummary = {
  managedKeyCount: number;
  recentVisitCount: number;
  detailSnapshotCount: number;
  momentDraftCount: number;
  summaryText: string;
};

function countArray(value: unknown): number {
  return Array.isArray(value) ? value.length : 0;
}

export function getBrowserLocalSummary(snapshot: Record<string, unknown>): BrowserLocalSummary {
  const managedKeyCount = Object.keys(snapshot).length;
  const recentVisitCount = countArray(snapshot[recentDetailVisitsKey]);
  const detailSnapshotCount = countArray(snapshot[detailOfflineSnapshotsKey]);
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
    summaryText: parts.length > 0 ? `当前浏览器已保存：${parts.join("，")}。` : "当前浏览器还没有保存可展示的临时状态。"
  };
}
