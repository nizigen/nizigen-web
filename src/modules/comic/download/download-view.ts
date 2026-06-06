import type { ComicDownloadStatus, ComicDownloadTaskApi } from "@/modules/comic/api/comic-api";

/** Accent keys map to the existing FRONTEND_GUIDELINES §2 semantic tokens. */
export type DownloadAccent = "slate" | "sky" | "lemon" | "mint" | "danger";

export type DownloadRowAction = "pause" | "resume" | "cancel" | "retry" | "moveToFront";

export type DownloadRowVm = {
  label: string;
  accent: DownloadAccent;
  showProgress: boolean;
  progressRatio: number;
  progressText: string;
  actions: DownloadRowAction[];
};

const STATUS_LABEL: Record<ComicDownloadStatus, string> = {
  queued: "排队中",
  running: "下载中",
  paused: "已暂停",
  completed: "已下载",
  failed: "失败",
  canceled: "已取消"
};

const STATUS_ACCENT: Record<ComicDownloadStatus, DownloadAccent> = {
  queued: "slate",
  running: "sky",
  paused: "lemon",
  completed: "mint",
  failed: "danger",
  canceled: "slate"
};

const STATUS_ACTIONS: Record<ComicDownloadStatus, DownloadRowAction[]> = {
  queued: ["pause", "moveToFront", "cancel"],
  running: ["pause", "cancel"],
  paused: ["resume", "moveToFront", "cancel"],
  completed: [],
  failed: ["retry", "cancel"],
  canceled: ["retry"]
};

/**
 * Derives a download row's view model purely from the task's canonical state
 * (status + pagesDone/pagesTotal). No ad-hoc client flags — the row is a
 * projection of backend data, per FRONTEND_GUIDELINES §7.
 */
export function downloadRowVm(task: Pick<ComicDownloadTaskApi, "status" | "pagesDone" | "pagesTotal">): DownloadRowVm {
  const total = task.pagesTotal > 0 ? task.pagesTotal : 0;
  const ratio = total > 0 ? Math.min(1, Math.max(0, task.pagesDone / total)) : 0;
  const showProgress = task.status === "running" || task.status === "paused";
  return {
    label: STATUS_LABEL[task.status],
    accent: STATUS_ACCENT[task.status],
    showProgress,
    progressRatio: ratio,
    progressText: showProgress ? `${task.pagesDone} / ${total} 页` : "",
    actions: STATUS_ACTIONS[task.status]
  };
}
