export type LibraryBackupSummary = {
  schemaVersion: number | null;
  exportedAt: string | null;
  valid: boolean;
  itemCount: number;
  progressCount: number;
  ratingCount: number;
  momentCount: number;
  albumAssetCount: number;
  albumFolderCount: number;
  albumReferenceCount: number;
};

function countArray(value: unknown): number {
  return Array.isArray(value) ? value.length : 0;
}

function readBackupData(input: unknown): Record<string, unknown> | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return null;
  }
  const data = (input as { data?: unknown }).data;
  return data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : null;
}

export function summarizeLibraryBackupPayload(input: unknown): LibraryBackupSummary {
  const payload = input && typeof input === "object" && !Array.isArray(input) ? (input as Record<string, unknown>) : null;
  const data = readBackupData(input);
  const schemaVersion = typeof payload?.schemaVersion === "number" ? payload.schemaVersion : null;

  return {
    schemaVersion,
    exportedAt: typeof payload?.exportedAt === "string" ? payload.exportedAt : null,
    valid: schemaVersion === 1 && Boolean(data),
    itemCount: countArray(data?.items),
    progressCount: countArray(data?.progressRecords),
    ratingCount: countArray(data?.ratings),
    momentCount: countArray(data?.moments),
    albumAssetCount: countArray(data?.albumAssets),
    albumFolderCount: countArray(data?.albumFolders),
    albumReferenceCount: countArray(data?.albumReferences)
  };
}

export function formatLibraryBackupSummary(summary: LibraryBackupSummary): string {
  return [
    `${summary.itemCount} 个条目`,
    `${summary.progressCount} 条进度`,
    `${summary.ratingCount} 条评分`,
    `${summary.momentCount} 条感想`,
    `${summary.albumAssetCount} 个图片资产记录`
  ].join("，");
}

export function formatLibraryImportScope(summary: LibraryBackupSummary): string {
  const scope = [
    `${summary.itemCount} 个条目`,
    `${summary.progressCount} 条进度`,
    `${summary.ratingCount} 条评分`,
    `${summary.momentCount} 条感想`
  ].join("，");

  if (summary.albumAssetCount === 0 && summary.albumFolderCount === 0 && summary.albumReferenceCount === 0) {
    return scope;
  }

  return `${scope}；图片资产记录会保留在备份文件中，当前导入先不写回相册资产`;
}
