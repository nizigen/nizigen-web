export type LibraryBackupSummary = {
  schemaVersion: number | null;
  exportedAt: string | null;
  hasData: boolean;
  valid: boolean;
  itemCount: number;
  progressCount: number;
  ratingCount: number;
  momentCount: number;
  albumAssetCount: number;
  albumFolderCount: number;
  albumReferenceCount: number;
  albumAssetStorageKeyCount: number;
  albumAssetLocalFileDeletedCount: number;
};

export type LibraryRestoreResult = {
  itemCount: number;
  progressCount: number;
  ratingCount: number;
  momentCount: number;
  skippedItemCount?: number;
  skippedProgressCount?: number;
  skippedRatingCount?: number;
  skippedMomentCount?: number;
  albumAssetCount?: number;
  albumFolderCount?: number;
  albumReferenceCount?: number;
  skippedAlbumAssetCount?: number;
  skippedAlbumFolderCount?: number;
  skippedAlbumReferenceCount?: number;
};

function countArray(value: unknown): number {
  return Array.isArray(value) ? value.length : 0;
}

function readRecordArray(value: unknown): Array<Record<string, unknown>> {
  return Array.isArray(value)
    ? value.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object" && !Array.isArray(item)))
    : [];
}

function countAlbumAssetsWithStorageKey(value: unknown): number {
  return readRecordArray(value).filter((asset) => typeof asset.storageKey === "string" && asset.storageKey.trim()).length;
}

function countAlbumAssetsWithLocalFileDeleted(value: unknown): number {
  return readRecordArray(value).filter((asset) => typeof asset.localFileDeletedAt === "string" && asset.localFileDeletedAt.trim()).length;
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
  const hasData = Boolean(data);
  const albumAssets = data?.albumAssets;

  return {
    schemaVersion,
    exportedAt: typeof payload?.exportedAt === "string" ? payload.exportedAt : null,
    hasData,
    valid: schemaVersion === 1 && hasData,
    itemCount: countArray(data?.items),
    progressCount: countArray(data?.progressRecords),
    ratingCount: countArray(data?.ratings),
    momentCount: countArray(data?.moments),
    albumAssetCount: countArray(data?.albumAssets),
    albumFolderCount: countArray(data?.albumFolders),
    albumReferenceCount: countArray(data?.albumReferences),
    albumAssetStorageKeyCount: countAlbumAssetsWithStorageKey(albumAssets),
    albumAssetLocalFileDeletedCount: countAlbumAssetsWithLocalFileDeleted(albumAssets)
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

  if (!hasAlbumMetadata(summary)) {
    return scope;
  }

  return `${scope}；${formatLibraryAlbumRestoreScope(summary)}`;
}

export function formatLibraryAlbumFileScope(summary: LibraryBackupSummary): string | null {
  if (!hasAlbumMetadata(summary)) {
    return null;
  }
  const missingStorageKeyCount = Math.max(0, summary.albumAssetCount - summary.albumAssetStorageKeyCount);
  const parts = [`${summary.albumAssetStorageKeyCount}/${summary.albumAssetCount} 个图片资产记录带 storageKey`];
  if (missingStorageKeyCount > 0) {
    parts.push(`${missingStorageKeyCount} 个缺少 storageKey`);
  }
  if (summary.albumAssetLocalFileDeletedCount > 0) {
    parts.push(`${summary.albumAssetLocalFileDeletedCount} 个标记本地文件已删除`);
  }
  return `图片文件不在 JSON 内；${parts.join("，")}。`;
}

export function formatLibraryRestoreResult(summary: LibraryBackupSummary, result: LibraryRestoreResult): string {
  const restored = [
    `${result.itemCount} 个条目`,
    `${result.progressCount} 条进度`,
    `${result.ratingCount} 条评分`,
    `${result.momentCount} 条感想`
  ].join("，");
  const skipped = formatLibraryRestoreSkipped(result);
  const albumRestored = formatLibraryAlbumRestoreResult(summary, result);
  const writeBackParts = [`已写回 ${restored}`, albumRestored, skipped].filter(Boolean);
  const writeBack = writeBackParts.join("；");

  if (!hasAlbumMetadata(summary)) {
    return writeBack;
  }

  return `${writeBack}；${formatLibraryAlbumStorageBoundary()}`;
}

export function formatLibraryBackupValidationFailure(summary: LibraryBackupSummary, sourceLabel = "内容库备份文件"): string {
  if (summary.schemaVersion === null) {
    return `${sourceLabel}不是可恢复的内容库备份：缺少 schemaVersion`;
  }
  if (summary.schemaVersion !== 1) {
    return `${sourceLabel}版本不支持：schemaVersion=${summary.schemaVersion}`;
  }
  if (!summary.hasData) {
    return `${sourceLabel}不完整：缺少 data 内容`;
  }
  return `${sourceLabel}不完整或暂不支持恢复`;
}

export function formatLibraryBackupJsonParseFailure(sourceLabel = "内容库备份文件"): string {
  return `${sourceLabel}不是有效 JSON，无法恢复`;
}

export function formatLibraryBackupMissingFailure(sourceLabel = "内容库备份文件"): string {
  return sourceLabel.includes("内容库备份文件") ? `${sourceLabel}没有找到` : `${sourceLabel}没有找到内容库备份文件`;
}

export function formatLibraryBackupRemoteAccessFailure(errorCode: string, sourceLabel = "内容库备份文件"): string | null {
  const code = errorCode.toUpperCase();
  if (
    code.includes("BACKUP_NOT_FOUND") ||
    code.includes("DOWNLOAD_FAILED:404") ||
    code.includes("NOT_FOUND:404")
  ) {
    return formatLibraryBackupMissingFailure(sourceLabel);
  }
  if (
    code.includes("PROVIDER_ACCOUNT_NOT_FOUND") ||
    code.includes("NO_TOKEN") ||
    code.includes("REFRESH_TOKEN_MISSING") ||
    code.includes("REFRESH_FAILED") ||
    code.includes("TOKEN_MISSING")
  ) {
    return `${sourceLabel}暂时无法访问：网盘还没有绑定，或授权已经失效，请先重新连接后再恢复`;
  }
  if (
    code.includes("PERMISSION") ||
    code.includes("UNAUTHORIZED") ||
    code.includes("FORBIDDEN") ||
    code.includes("DOWNLOAD_FAILED:401") ||
    code.includes("DOWNLOAD_FAILED:403")
  ) {
    return `${sourceLabel}没有读取权限，请检查授权范围、账号权限或 WebDAV 路径权限`;
  }
  return null;
}

export function formatLibraryBackupMetadata(summary: LibraryBackupSummary): string {
  const version = summary.schemaVersion === null ? "未知版本" : `schemaVersion=${summary.schemaVersion}`;
  return summary.exportedAt ? `${version}，导出时间 ${summary.exportedAt}` : version;
}

export function isLibraryBackupOlderThan(summary: LibraryBackupSummary, completedAt?: string): boolean {
  if (!summary.exportedAt || !completedAt) {
    return false;
  }
  const exportedTime = new Date(summary.exportedAt).getTime();
  const completedTime = new Date(completedAt).getTime();
  if (Number.isNaN(exportedTime) || Number.isNaN(completedTime)) {
    return false;
  }
  return exportedTime < completedTime;
}

function hasAlbumMetadata(summary: LibraryBackupSummary): boolean {
  return summary.albumAssetCount > 0 || summary.albumFolderCount > 0 || summary.albumReferenceCount > 0;
}

function formatLibraryAlbumRestoreScope(summary: LibraryBackupSummary): string {
  const albumParts = [
    `${summary.albumAssetCount} 个图片资产记录`,
    `${summary.albumFolderCount} 个相册`,
    `${summary.albumReferenceCount} 条相册引用`
  ];

  return `${albumParts.join("，")}将作为相册 metadata 写回；${formatLibraryAlbumStorageBoundary()}`;
}

function formatLibraryAlbumStorageBoundary(): string {
  return "图片文件是否可打开取决于原 storageKey 或云端文件是否仍可访问";
}

function formatLibraryAlbumRestoreResult(summary: LibraryBackupSummary, result: LibraryRestoreResult): string {
  if (!hasAlbumMetadata(summary)) {
    return "";
  }
  const restored = [
    `${result.albumAssetCount ?? 0} 个图片资产记录`,
    `${result.albumFolderCount ?? 0} 个相册`,
    `${result.albumReferenceCount ?? 0} 条相册引用`
  ].join("，");
  const skippedParts: Array<[number, string]> = [
    [result.skippedAlbumAssetCount ?? 0, "个图片资产记录"],
    [result.skippedAlbumFolderCount ?? 0, "个相册"],
    [result.skippedAlbumReferenceCount ?? 0, "条相册引用"]
  ];
  const skipped = skippedParts
    .filter(([count]) => count > 0)
    .map(([count, label]) => `${count} ${label}`);

  return skipped.length > 0 ? `已写回相册 metadata：${restored}，已保护跳过 ${skipped.join("，")}` : `已写回相册 metadata：${restored}`;
}

function formatLibraryRestoreSkipped(result: LibraryRestoreResult): string {
  const skippedParts: Array<[number, string]> = [
    [result.skippedItemCount ?? 0, "个条目"],
    [result.skippedProgressCount ?? 0, "条进度"],
    [result.skippedRatingCount ?? 0, "条评分"],
    [result.skippedMomentCount ?? 0, "条感想"]
  ];
  const skipped = skippedParts
    .filter(([count]) => count > 0)
    .map(([count, label]) => `${count} ${label}`);

  if (skipped.length === 0) {
    return "";
  }

  return `已保护跳过较新的现有数据：${skipped.join("，")}`;
}
