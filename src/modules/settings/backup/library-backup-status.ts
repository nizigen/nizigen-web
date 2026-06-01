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

export type LibraryRestoreDrillPanel = {
  state: "verified" | "attention" | "not-run";
  title: string;
  badge: string;
  message: string;
  target?: string;
  completedAt?: string;
};

export type LibraryBackupStatusInput = {
  lastLibraryBackupOperation?: LibraryBackupStatusRecord;
  lastLibraryBackupAttempt?: LibraryBackupStatusRecord;
};

export type LibraryMigrationReadinessItem = {
  label: string;
  ready: boolean;
  detail: string;
};

export type LibraryMigrationReadinessPanel = {
  title: string;
  summary: string;
  readyCount: number;
  totalCount: number;
  items: LibraryMigrationReadinessItem[];
};

export type LibraryBackupOperationKind =
  | "local_export"
  | "local_import"
  | "cloud_push"
  | "cloud_pull"
  | "webdav_push"
  | "webdav_pull";

export type LibraryBackupAttemptKind = "cloud_pull" | "webdav_pull";

export type LibraryBackupOperationStatusInput = {
  kind: unknown;
  target: unknown;
  message: unknown;
};

export type NormalizedLibraryBackupOperationStatus = {
  kind: LibraryBackupOperationKind;
  target: string;
  message: string;
};

export type NormalizedLibraryBackupAttemptStatus = {
  kind: LibraryBackupAttemptKind;
  target: string;
  message: string;
};

const operationKinds = ["local_export", "local_import", "cloud_push", "cloud_pull", "webdav_push", "webdav_pull"] as const;
const attemptKinds = ["cloud_pull", "webdav_pull"] as const;
const restoreDrillKinds = ["local_import", "cloud_pull", "webdav_pull"] as const;

function normalizeStatusText(value: unknown, limit: number): string {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

function isLibraryBackupOperationKind(value: unknown): value is LibraryBackupOperationKind {
  return typeof value === "string" && operationKinds.includes(value as LibraryBackupOperationKind);
}

function isLibraryBackupAttemptKind(value: unknown): value is LibraryBackupAttemptKind {
  return typeof value === "string" && attemptKinds.includes(value as LibraryBackupAttemptKind);
}

function isLibraryRestoreDrillKind(value: unknown): value is (typeof restoreDrillKinds)[number] {
  return typeof value === "string" && restoreDrillKinds.includes(value as (typeof restoreDrillKinds)[number]);
}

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

export function getLibraryRestoreDrillPanel(dataBackup: LibraryBackupStatusInput): LibraryRestoreDrillPanel {
  const failedAttempt = dataBackup.lastLibraryBackupAttempt;
  if (failedAttempt) {
    return {
      state: "attention",
      title: "恢复演练需要关注",
      badge: formatLibraryBackupOperationLabel(failedAttempt.kind),
      message: failedAttempt.message,
      target: failedAttempt.target,
      completedAt: failedAttempt.completedAt
    };
  }

  const lastOperation = dataBackup.lastLibraryBackupOperation;
  if (!lastOperation) {
    return {
      state: "not-run",
      title: "还没有恢复演练记录",
      badge: "未演练",
      message: "先完成一次内容库导出或网盘同步，再用本机导入、网盘恢复或 WebDAV 恢复做一次演练。"
    };
  }

  if (isLibraryRestoreDrillKind(lastOperation.kind)) {
    return {
      state: "verified",
      title: "最近恢复演练已完成",
      badge: formatLibraryBackupOperationLabel(lastOperation.kind),
      message: lastOperation.message,
      target: lastOperation.target,
      completedAt: lastOperation.completedAt
    };
  }

  return {
    state: "not-run",
    title: "还没有恢复演练记录",
    badge: formatLibraryBackupOperationLabel(lastOperation.kind),
    message: `最近完成的是${formatLibraryBackupOperationLabel(lastOperation.kind)}，说明备份已生成；还没有看到一次成功恢复演练。`,
    target: lastOperation.target,
    completedAt: lastOperation.completedAt
  };
}

export function getLibraryMigrationReadiness(
  dataBackup: LibraryBackupStatusInput,
  browserManagedKeyCount: number
): LibraryMigrationReadinessPanel {
  const statusPanels = getLibraryBackupStatusPanels(dataBackup);
  const restoreDrill = getLibraryRestoreDrillPanel(dataBackup);
  const safeBrowserManagedKeyCount = Math.max(0, browserManagedKeyCount);
  const items = [
    {
      label: "内容库迁移包",
      ready: Boolean(statusPanels.completed),
      detail: statusPanels.completed
        ? `最近完成：${statusPanels.completed.operationLabel}`
        : "先导出内容库 JSON，或同步到已连接的网盘。"
    },
    {
      label: "恢复演练",
      ready: restoreDrill.state === "verified",
      detail: restoreDrill.message
    },
    {
      label: "浏览器临时状态",
      ready: safeBrowserManagedKeyCount === 0,
      detail:
        safeBrowserManagedKeyCount === 0
          ? "当前浏览器没有额外临时状态需要确认。"
          : `当前浏览器有 ${safeBrowserManagedKeyCount} 项临时状态，迁移前请确认是否已经导出主记录。`
    }
  ];
  const readyCount = items.filter((item) => item.ready).length;

  return {
    title: "迁移前检查",
    summary: `已完成 ${readyCount}/${items.length} 项迁移准备`,
    readyCount,
    totalCount: items.length,
    items
  };
}

export function normalizeLibraryBackupOperationStatusInput(
  input: LibraryBackupOperationStatusInput
): NormalizedLibraryBackupOperationStatus | null {
  if (!isLibraryBackupOperationKind(input.kind)) {
    return null;
  }
  const target = normalizeStatusText(input.target, 180);
  const message = normalizeStatusText(input.message, 500);
  if (!target || !message) {
    return null;
  }
  return {
    kind: input.kind,
    target,
    message
  };
}

export function normalizeLibraryBackupAttemptStatusInput(
  input: LibraryBackupOperationStatusInput
): NormalizedLibraryBackupAttemptStatus | null {
  if (!isLibraryBackupAttemptKind(input.kind)) {
    return null;
  }
  const target = normalizeStatusText(input.target, 180);
  const message = normalizeStatusText(input.message, 500);
  if (!target || !message) {
    return null;
  }
  return {
    kind: input.kind,
    target,
    message
  };
}
