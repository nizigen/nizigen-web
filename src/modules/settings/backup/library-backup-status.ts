export type LibraryBackupStatusKind = "completed" | "failed-attempt";

type LibraryBackupStatusRecord = {
  kind: string;
  target: string;
  completedAt: string;
  message: string;
};

export type LibraryBackupStatusPanel = {
  kind: LibraryBackupStatusKind;
  title: string;
  note: string;
  operationLabel: string;
  completedAt: string;
  message: string;
  target: string;
};

export type LibraryBackupStatusInput = {
  lastLibraryBackupOperation?: LibraryBackupStatusRecord;
  lastLibraryBackupAttempt?: LibraryBackupStatusRecord;
};

export function formatLibraryBackupOperationLabel(kind: string): string {
  const labels: Record<string, string> = {
    local_export: "本机导出",
    local_import: "本机导入",
    cloud_push: "网盘同步",
    cloud_pull: "网盘恢复",
    webdav_push: "WebDAV 同步",
    webdav_pull: "WebDAV 恢复"
  };
  return labels[kind] ?? "内容库备份";
}

export function getLibraryBackupStatusCopy(kind: LibraryBackupStatusKind): { title: string; note: string } {
  if (kind === "completed") {
    return {
      title: "最近一次已完成操作",
      note: "只记录已经完成的内容库导出、导入、同步或恢复。"
    };
  }

  return {
    title: "最近一次未完成恢复尝试",
    note: "这条提示不影响上方的最近成功记录。"
  };
}

function buildLibraryBackupStatusPanel(kind: LibraryBackupStatusKind, record: LibraryBackupStatusRecord): LibraryBackupStatusPanel {
  const copy = getLibraryBackupStatusCopy(kind);
  return {
    kind,
    title: copy.title,
    note: copy.note,
    operationLabel: formatLibraryBackupOperationLabel(record.kind),
    completedAt: record.completedAt,
    message: record.message,
    target: record.target
  };
}

export function getLibraryBackupStatusPanels(
  dataBackup: LibraryBackupStatusInput,
  options: { hideFailedAttempt?: boolean } = {}
): {
  completed: LibraryBackupStatusPanel | null;
  failedAttempt: LibraryBackupStatusPanel | null;
} {
  return {
    completed: dataBackup.lastLibraryBackupOperation
      ? buildLibraryBackupStatusPanel("completed", dataBackup.lastLibraryBackupOperation)
      : null,
    failedAttempt: dataBackup.lastLibraryBackupAttempt && !options.hideFailedAttempt
      ? buildLibraryBackupStatusPanel("failed-attempt", dataBackup.lastLibraryBackupAttempt)
      : null
  };
}
