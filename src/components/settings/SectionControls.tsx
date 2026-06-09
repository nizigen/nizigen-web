"use client";

import { Fragment, useActionState, useState, useEffect, useRef } from "react";
import type { SettingsVm, DiscoverSourceSettings } from "@/modules/settings/services/settings-service";
import type { LibraryBackupPayload, LibraryImportResult } from "@/modules/settings/api/settings-api";
import { getAnimeSourceCatalogEntry } from "@/modules/discover/core/anime-source-catalog";
import { getComicSourceCatalogEntry } from "@/modules/discover/core/comic-source-catalog";
import { getNovelSourceCatalogEntry } from "@/modules/discover/core/novel-source-catalog";
import { getSourceIconPath } from "@/modules/settings/source-icon-assets";
import {
  formatLibraryBackupSummary,
  formatLibraryBackupMetadata,
  formatLibraryBackupJsonParseFailure,
  formatLibraryBackupRemoteAccessFailure,
  formatLibraryBackupValidationFailure,
  formatLibraryAlbumFileScope,
  formatLibraryImportScope,
  formatLibraryRestoreResult,
  isLibraryBackupOlderThan,
  summarizeLibraryBackupPayload,
  type LibraryBackupSummary
} from "@/modules/settings/backup/library-backup-summary";
import { getBrowserLocalSummary, type BrowserLocalSummary } from "@/modules/settings/backup/browser-local-summary";
import {
  getLibraryBackupStatusPanels,
  getLibraryMigrationReadiness,
  getLibraryRestoreDrillPanel
} from "@/modules/settings/backup/library-backup-status";
import { getReportNotificationCadence } from "@/modules/settings/services/report-notification-cadence";
import { getLocalStoreSnapshot } from "@/storage/local/local-store";
import {
  saveLanguageAction,
  saveThemeAction,
  saveNotificationToggleAction,
  saveComicSourceAccountAction,
  checkComicSourceSessionsAction,
  importComicSourceConfigAction,
  submitCloudProviderAction,
  saveAccountSecurityAction,
  clearCacheAction,
  fetchProviderAccountsAction,
  startProviderAuthAction,
  pollProviderTokenAction,
  unlinkProviderAction,
  testProviderConnectionAction,
  pushLibraryWebDavBackupAction,
  pullLibraryWebDavBackupAction,
  clearLibraryBackupAttemptAction,
  type SettingsFormState,
  type ProviderAccountInfo
} from "@/app/settings/actions";

const btnPrimary = "rounded-xl bg-gradient-to-b from-white/[0.10] to-white/[0.04] border border-white/12 px-5 py-2 text-sm font-medium text-white shadow-[0_2px_8px_rgba(0,0,0,0.3)] transition-all hover:from-white/[0.14] hover:to-white/[0.06] hover:border-white/20 hover:shadow-[0_4px_16px_rgba(0,0,0,0.4)] active:scale-[0.97]";

const btnDanger = "rounded-xl border border-rose-500/30 bg-rose-500/[0.08] px-5 py-2 text-sm font-medium text-rose-300 shadow-[0_2px_8px_rgba(0,0,0,0.3)] transition-all hover:bg-rose-500/[0.14] hover:border-rose-500/50 hover:text-rose-200 active:scale-[0.97]";

const selectCls = "rounded-xl bg-[#0f1626] border border-white/15 px-4 py-2.5 text-sm text-slate-100 shadow-[inset_0_1px_3px_rgba(0,0,0,0.4)] focus:outline-none focus:border-white/30 focus:ring-1 focus:ring-white/10 transition-all appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2212%22%20height%3D%2212%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%2394a3b8%22%20stroke-width%3D%222%22%3E%3Cpath%20d%3D%22m6%209%206%206%206-6%22%2F%3E%3C%2Fsvg%3E')] bg-[length:12px] bg-[right_12px_center] bg-no-repeat pr-10";

const sectionCard = "p-1";
const notificationPageSize = 20;

type BoundCloudProvider = "baidu" | "google-drive";
type NormalUploadTarget = "quark" | "baidu";
type IconAsset = {
  src?: string;
  label: string;
  tone: string;
};

const sourceIconTones: Record<string, string> = {
  all: "from-sky-400/30 to-cyan-300/10 text-sky-100",
  bangumi: "from-pink-400/30 to-sky-400/10 text-pink-100",
  anilist: "from-blue-400/30 to-sky-300/10 text-blue-100",
  mangadex: "from-emerald-400/30 to-teal-300/10 text-emerald-100",
  comick: "from-orange-400/30 to-amber-300/10 text-orange-100",
  "copy-manga": "from-rose-400/30 to-sky-400/10 text-rose-100",
  baidu: "from-sky-400/30 to-blue-500/10 text-sky-100",
  "google-drive": "from-emerald-400/30 to-yellow-300/10 text-emerald-100",
  onedrive: "from-blue-400/30 to-sky-300/10 text-blue-100",
  mega: "from-red-400/30 to-rose-300/10 text-red-100",
  dropbox: "from-blue-500/30 to-sky-300/10 text-blue-100",
  "aliyun-drive": "from-orange-400/30 to-red-300/10 text-orange-100",
  webdav: "from-violet-400/30 to-sky-300/10 text-violet-100"
};

function cloudProviderLabel(providerType: BoundCloudProvider) {
  return providerType === "google-drive" ? "Google Drive" : "百度网盘";
}

const normalUploadTargetLabels: Record<NormalUploadTarget, string> = {
  quark: "夸克网盘",
  baidu: "百度网盘"
};

const specialUploadTargetLabels: Record<string, string> = {
  "nsfw-dedicated": "敏感内容专用位置"
};

function formatNormalUploadTarget(target: NormalUploadTarget): string {
  return normalUploadTargetLabels[target];
}

function formatSpecialUploadTarget(target: string): string {
  if (!target) return "未设置";
  return specialUploadTargetLabels[target] ?? "自定义专用位置";
}

const cloudProviderOptions = [
  {
    id: "baidu",
    name: "百度网盘",
    icon: getIconAsset("baidu", "百度"),
    plan: "国内常见大容量网盘，支持网页登录授权",
    status: "已接入",
    fit: "适合国内网络下做内容库备份同步"
  },
  {
    id: "google-drive",
    name: "Google Drive",
    icon: getIconAsset("google-drive", "GD"),
    plan: "免费 15GB，低价 100GB 起",
    status: "浏览器直连",
    fit: "配置 Google 授权编号后，可在本机浏览器完成授权；检查只验证当前浏览器授权状态"
  },
  {
    id: "onedrive",
    name: "OneDrive",
    icon: getIconAsset("onedrive", "OD"),
    plan: "免费 5GB，Microsoft 365 套餐容量更大",
    status: "可接入",
    fit: "文件接口成熟，后续适合接入内容库备份"
  },
  {
    id: "mega",
    name: "MEGA",
    icon: getIconAsset("mega", "ME"),
    plan: "免费容量较大，付费容量价格友好",
    status: "待评估",
    fit: "端到端加密强，但网页登录接入成本更高"
  },
  {
    id: "dropbox",
    name: "Dropbox",
    icon: getIconAsset("dropbox", "DB"),
    plan: "免费 2GB，接入生态成熟",
    status: "不优先",
    fit: "容量偏小，只适合小型备份"
  },
  {
    id: "aliyun-drive",
    name: "阿里云盘",
    icon: getIconAsset("aliyun-drive", "阿里"),
    plan: "国内可用，公开开放能力有限",
    status: "待开放",
    fit: "适合后续有稳定开放平台后再接"
  }
] as const;

function getIconAsset(id: string, label: string): IconAsset {
  const src = getSourceIconPath(id);
  return {
    src,
    label,
    tone: sourceIconTones[id] ?? "from-slate-400/25 to-white/5 text-slate-100"
  };
}

function IconBadge({ icon, title, className = "" }: { icon: IconAsset; title: string; className?: string }) {
  return (
    <span
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br ${icon.tone} shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${className}`}
      title={title}
      aria-hidden="true"
    >
      {icon.src ? (
        <img src={icon.src} alt="" className="h-6 w-6 rounded-md object-contain" loading="lazy" decoding="async" />
      ) : (
        <span className="text-[10px] font-medium leading-none text-slate-300" title={`${title}：未找到官方图标`}>
          {icon.label.slice(0, 3)}
        </span>
      )}
    </span>
  );
}

function CloudGlyph({ label }: { label: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
      <path
        d="M7.5 18.5h9.3a4.2 4.2 0 0 0 .7-8.34A6.1 6.1 0 0 0 5.86 8.8 4.92 4.92 0 0 0 7.5 18.5Z"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path d="M8.2 14.2h7.6" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
      <title>{label}</title>
    </svg>
  );
}

function useActionFeedback(state: SettingsFormState) {
  const [visible, setVisible] = useState(true);
  const key = `${state.message}-${Date.now()}`;

  if (!state.message) return null;

  setTimeout(() => setVisible(false), 4000);
  if (!visible) return null;

  return (
    <span className={`ml-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
      state.ok
        ? "bg-emerald-500/[0.12] text-emerald-300 border border-emerald-500/20"
        : "bg-rose-500/[0.12] text-rose-300 border border-rose-500/20"
    }`}>
      <span className={state.ok ? "text-emerald-400" : "text-rose-400"}>{state.ok ? "✓" : "✗"}</span>
      {state.message}
    </span>
  );
}

// ── General ──

export function GeneralControls({ vm }: { vm: SettingsVm }) {
  const currentLang = (vm.general?.language as string) || "zh-CN";
  const [state, formAction] = useActionState<SettingsFormState, FormData>(saveLanguageAction, { ok: true, message: "" });
  const feedbackRef = useActionFeedback(state);

  return (
    <section className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold text-white">通用设置</h3>
        <p className="text-sm text-slate-400 mt-1">先把语言和最基础的使用习惯调成自己顺手的样子。</p>
      </div>
      <form action={formAction} className={sectionCard}>
        <label className="block text-sm font-medium text-slate-200 mb-3">界面语言</label>
        <div className="flex items-center gap-3">
          <select key={currentLang} name="language" defaultValue={currentLang} className={selectCls}>
            <option value="zh-CN">简体中文 (zh-CN)</option>
            <option value="en-US">English (en-US)</option>
          </select>
          <button type="submit" className={btnPrimary}>保存</button>
          {feedbackRef}
        </div>
      </form>
    </section>
  );
}

// ── Appearance ──

export function AppearanceControls({ vm }: { vm: SettingsVm }) {
  const currentTheme = (vm.appearance?.theme as string) || "system";
  const [state, formAction] = useActionState<SettingsFormState, FormData>(saveThemeAction, { ok: true, message: "" });
  const feedbackRef = useActionFeedback(state);

  return (
    <section className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold text-white">外观</h3>
        <p className="text-sm text-slate-400 mt-1">决定你希望它更亮、更暗，还是跟着系统走。</p>
      </div>
      <form action={formAction} className={sectionCard}>
        <label className="block text-sm font-medium text-slate-200 mb-3">显示主题</label>
        <div className="flex items-center gap-3">
          <select key={currentTheme} name="theme" defaultValue={currentTheme} className={selectCls}>
            <option value="system">跟随系统</option>
            <option value="light">浅色</option>
            <option value="dark">深色</option>
          </select>
          <button type="submit" className={btnPrimary}>保存</button>
          {feedbackRef}
        </div>
      </form>
    </section>
  );
}

// ── Notifications ──

export function NotificationsControls({ vm }: { vm: SettingsVm }) {
  const currentEnabled = vm.notifications?.inAppEnabled !== false;
  const [state, formAction] = useActionState<SettingsFormState, FormData>(saveNotificationToggleAction, { ok: true, message: "" });
  const [checked, setChecked] = useState(currentEnabled);
  const formRef = useRef<HTMLFormElement>(null);
  const feedbackRef = useActionFeedback(state);
  const updateNotifications = vm.updateNotifications;
  const reportCadence = getReportNotificationCadence();
  const [notificationPage, setNotificationPage] = useState(0);
  const totalNotificationPages = Math.max(1, Math.ceil(updateNotifications.items.length / notificationPageSize));
  const safeNotificationPage = Math.min(notificationPage, totalNotificationPages - 1);
  const visibleNotifications = updateNotifications.items.slice(
    safeNotificationPage * notificationPageSize,
    safeNotificationPage * notificationPageSize + notificationPageSize
  );

  useEffect(() => {
    setNotificationPage(0);
  }, [updateNotifications.items.length]);

  return (
    <section className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold text-white">通知</h3>
        <p className="text-sm text-slate-400 mt-1">控制站内提醒什么时候出现，避免被不需要的信息打断。</p>
      </div>
      <form ref={formRef} action={formAction} className={`${sectionCard} space-y-3`}>
        <label className="flex items-center gap-3 cursor-pointer">
          <div className="relative">
            <input
              name="enabled"
              type="checkbox"
              className="sr-only peer"
              checked={checked}
              onChange={(e) => {
                setChecked(e.target.checked);
                requestAnimationFrame(() => formRef.current?.requestSubmit());
              }}
            />
            <div className="h-6 w-11 rounded-full border border-white/15 bg-white/[0.06] transition-colors peer-checked:bg-emerald-500/40 peer-checked:border-emerald-500/50" />
            <div className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white/60 shadow-[0_1px_3px_rgba(0,0,0,0.3)] transition-transform peer-checked:translate-x-5 peer-checked:bg-white" />
          </div>
          <span className="text-sm font-medium text-slate-200">启用站内通知</span>
          <span className="text-xs text-slate-500">切换即生效</span>
        </label>
        <input type="hidden" name="key" value="inAppEnabled" />
        <div className="min-h-6">
          {feedbackRef}
        </div>
      </form>
      <div className={`${sectionCard} space-y-3`}>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium text-slate-100">追更通知</span>
          <span className="rounded-full bg-cyan-200/12 px-2 py-0.5 text-xs text-cyan-100">
            {checked ? `${updateNotifications.unread} 未读` : "已关闭"}
          </span>
          {checked && updateNotifications.items.length > notificationPageSize ? (
            <span className="text-xs text-slate-500">
              第 {safeNotificationPage + 1} / {totalNotificationPages} 页
            </span>
          ) : null}
        </div>
        {checked && visibleNotifications.length > 0 ? (
          <>
            <div className="space-y-2">
              {visibleNotifications.map((item) => (
                <a
                  key={item.id}
                  href={item.mappedDetailPath ?? `/detail/${item.module}/${item.itemId ?? ""}`}
                  className="grid min-h-20 grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-white/[0.06] bg-white/[0.025] px-3 py-2 text-sm transition hover:bg-white/[0.06]"
                >
                  {item.coverUrl ? (
                    <img src={item.coverUrl} alt="" className="h-16 w-12 rounded-md object-cover shadow-[0_8px_24px_-18px_rgba(0,0,0,0.85)]" loading="lazy" decoding="async" />
                  ) : (
                    <span className="grid h-16 w-12 place-items-center rounded-md bg-cyan-200/10 text-[10px] font-medium text-cyan-100">
                      {item.source.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-slate-100">{item.title}</span>
                    <span className="block truncate text-xs text-slate-400">{item.message}</span>
                    <span className="mt-1 inline-flex rounded-full bg-white/[0.04] px-2 py-0.5 text-[10px] text-cyan-100">
                      更新来源 · {item.source}
                    </span>
                  </span>
                  <span className="text-xs text-cyan-100">{item.occurDate.slice(5).replace("-", "/")}</span>
                </a>
              ))}
            </div>
            {updateNotifications.items.length > notificationPageSize ? (
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={safeNotificationPage === 0}
                  onClick={() => setNotificationPage((page) => Math.max(0, page - 1))}
                  className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/[0.07] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  上一页
                </button>
                <button
                  type="button"
                  disabled={safeNotificationPage >= totalNotificationPages - 1}
                  onClick={() => setNotificationPage((page) => Math.min(totalNotificationPages - 1, page + 1))}
                  className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/[0.07] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  下一页
                </button>
              </div>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-slate-500">
            {checked ? "当前没有新的追更通知。" : "站内通知关闭后，日历仍会显示更新日期，但这里和日历里的通知列表会收起。"}
          </p>
        )}
      </div>
      <div className={`${sectionCard} space-y-3`}>
        <div>
          <h4 className="text-sm font-medium text-slate-100">报告推送</h4>
          <p className="mt-1 text-xs leading-5 text-slate-500">月报和年报按周期生成后推送，不作为首页常驻内容卡展示。</p>
        </div>
        <div className="grid gap-2 md:grid-cols-2">
          {reportCadence.map((item) => (
            <div key={item.key} className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-100">{item.label}</span>
                <span className="rounded-full border border-cyan-200/20 bg-cyan-200/10 px-2 py-0.5 text-[11px] text-cyan-100">{item.trigger}</span>
              </div>
              <p className="mt-2 text-xs leading-5 text-slate-400">{item.delivery}</p>
              <p className="mt-1 text-[11px] leading-5 text-slate-500">{item.boundary}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Data & Backup ──

function formatBackupOperationTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export function DataBackupControls({ vm, backupJson: _unused }: { vm: SettingsVm; backupJson: string }) {
  const [exportMsg, setExportMsg] = useState<SettingsFormState | null>(null);
  const [importMsg, setImportMsg] = useState<SettingsFormState | null>(null);
  const [libraryExportMsg, setLibraryExportMsg] = useState<SettingsFormState | null>(null);
  const [libraryImportMsg, setLibraryImportMsg] = useState<SettingsFormState | null>(null);
  const [libraryImportDraft, setLibraryImportDraft] = useState<{
    fileName: string;
    text: string;
    summary: LibraryBackupSummary;
  } | null>(null);
  const cacheAdapter = async (_prev: SettingsFormState, _fd: FormData) => clearCacheAction();
  const [cacheState, cacheFormAction] = useActionState(cacheAdapter, { ok: true, message: "" });
  const cacheFeedback = useActionFeedback(cacheState);
  const [attemptDismissed, setAttemptDismissed] = useState(false);
  const [browserLocalSummary, setBrowserLocalSummary] = useState<BrowserLocalSummary>(() => getBrowserLocalSummary({}));
  const backupStatusPanels = getLibraryBackupStatusPanels(vm.dataBackup, { hideFailedAttempt: attemptDismissed });
  const restoreDrillPanel = getLibraryRestoreDrillPanel(vm.dataBackup);
  const completedStatus = backupStatusPanels.completed;
  const failedAttemptStatus = backupStatusPanels.failedAttempt;
  const restoreDrillClass =
    restoreDrillPanel.state === "verified"
      ? "border-emerald-400/20 bg-emerald-400/[0.05] text-emerald-100"
      : restoreDrillPanel.state === "attention"
        ? "border-amber-400/20 bg-amber-400/[0.06] text-amber-100"
        : "border-white/[0.06] bg-white/[0.025] text-slate-200";
  const restoreDrillBadgeClass =
    restoreDrillPanel.state === "verified"
      ? "border-emerald-300/20 bg-emerald-300/10 text-emerald-200"
      : restoreDrillPanel.state === "attention"
        ? "border-amber-300/20 bg-amber-300/10 text-amber-200"
        : "border-white/10 bg-white/[0.04] text-slate-400";
  const detailSnapshotPreviews = browserLocalSummary.detailSnapshotPreviews ?? [];
  const migrationReadiness = getLibraryMigrationReadiness(vm.dataBackup, browserLocalSummary.managedKeyCount);

  useEffect(() => {
    setBrowserLocalSummary(getBrowserLocalSummary(getLocalStoreSnapshot()));
  }, []);

  return (
    <section className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold text-white">备份与导入</h3>
        <p className="text-sm text-slate-400 mt-1">把当前设置备份出来，或者把已有备份重新导回来。</p>
      </div>

      <div className="grid gap-2 md:grid-cols-3">
        {[
          { title: "浏览器本机", body: "保存临时偏好、授权缓存和文件选择前的预览状态。" },
          { title: "后端主记录", body: "保存内容库、进度、评分、感想和设置分区。" },
          { title: "用户备份", body: "导出的备份文件或云端文件用于迁移和恢复，恢复前会先校验内容。" }
        ].map((item) => (
          <div key={item.title} className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2">
            <p className="text-xs font-medium text-slate-200">{item.title}</p>
            <p className="mt-1 text-[11px] leading-5 text-slate-500">{item.body}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-cyan-300/15 bg-cyan-300/[0.04] px-4 py-3">
        <p className="text-xs font-medium text-cyan-100">离线与恢复边界</p>
        <p className="mt-1 text-xs leading-5 text-slate-400">
          核心记录以后端主记录和已导出的可校验备份为准；浏览器本机状态只保存临时体验，不等同于完整内容库备份。
        </p>
      </div>

      <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-slate-200">{migrationReadiness.title}</p>
            <p className="mt-1 text-xs leading-5 text-slate-400">{migrationReadiness.summary}</p>
          </div>
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-400">
            {migrationReadiness.readyCount}/{migrationReadiness.totalCount}
          </span>
        </div>
        <div className="mt-3 grid gap-2 md:grid-cols-3">
          {migrationReadiness.items.map((item) => (
            <div
              key={item.label}
              className={`rounded-lg border px-3 py-2 ${
                item.ready ? "border-emerald-300/15 bg-emerald-300/[0.045]" : "border-amber-300/18 bg-amber-300/[0.055]"
              }`}
            >
              <p className={item.ready ? "text-xs font-medium text-emerald-100" : "text-xs font-medium text-amber-100"}>{item.label}</p>
              <p className="mt-1 text-[11px] leading-5 text-slate-400">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>

      <div className={`rounded-xl border px-4 py-3 ${restoreDrillClass}`}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="text-sm font-medium">{restoreDrillPanel.title}</p>
          <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] ${restoreDrillBadgeClass}`}>
            {restoreDrillPanel.badge}
          </span>
          {restoreDrillPanel.completedAt ? (
            <span className="shrink-0 text-xs opacity-75">{formatBackupOperationTime(restoreDrillPanel.completedAt)}</span>
          ) : null}
        </div>
        <p className="mt-2 break-words text-xs leading-5 text-slate-300">{restoreDrillPanel.message}</p>
        {restoreDrillPanel.target ? (
          <p className="mt-1 break-all text-[11px] text-slate-500">{restoreDrillPanel.target}</p>
        ) : null}
      </div>

      <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-medium text-slate-200">浏览器本机临时状态</p>
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-400">
            已管理 {browserLocalSummary.managedKeyCount} 项
          </span>
        </div>
        <p className="mt-1 text-xs leading-5 text-slate-400">{browserLocalSummary.summaryText}</p>
        <p className="mt-1 text-[11px] leading-5 text-slate-500">
          这些状态用于离线回看、最近入口和续写草稿；清理浏览器数据会移除它们，完整迁移仍以内容库导出为准。
        </p>
        <div className="mt-3 rounded-xl border border-white/[0.055] bg-white/[0.02] px-3 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-medium text-slate-200">离线详情快照</p>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-400">
              {browserLocalSummary.detailSnapshotCount} 条
            </span>
          </div>
          {detailSnapshotPreviews.length > 0 ? (
            <div className="mt-2 grid gap-2">
              {detailSnapshotPreviews.map((item) => (
                <div key={item.key} className="grid gap-1 rounded-lg bg-white/[0.025] px-3 py-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="rounded-full border border-cyan-300/15 bg-cyan-300/10 px-2 py-0.5 text-[10px] text-cyan-100">
                      {item.module}
                    </span>
                    <span className="min-w-0 truncate text-xs font-medium text-slate-100">{item.title}</span>
                  </div>
                  <p className="text-[11px] leading-5 text-slate-400">{item.progressSummary}</p>
                  {item.updatedAt ? <p className="text-[10px] text-slate-500">{formatBackupOperationTime(item.updatedAt)}</p> : null}
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs leading-5 text-slate-500">访问作品详情页后，这里会列出最近保存的核心快照。</p>
          )}
        </div>
      </div>

      {completedStatus ? (
        <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="text-sm font-medium text-emerald-100">{completedStatus.title}</p>
            <span className="shrink-0 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-2 py-0.5 text-[11px] text-emerald-200">
              {completedStatus.operationLabel}
            </span>
            <span className="shrink-0 text-xs text-emerald-200/75">{formatBackupOperationTime(completedStatus.completedAt)}</span>
          </div>
          <p className="mt-1 text-[11px] text-emerald-200/70">{completedStatus.note}</p>
          <p className="mt-2 break-words text-xs leading-5 text-slate-300">{completedStatus.message}</p>
          <p className="mt-1 break-all text-[11px] text-slate-500">{completedStatus.target}</p>
        </div>
      ) : null}

      {failedAttemptStatus ? (
        <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-4 py-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="text-sm font-medium text-amber-100">{failedAttemptStatus.title}</p>
            <span className="shrink-0 rounded-full border border-amber-300/20 bg-amber-300/10 px-2 py-0.5 text-[11px] text-amber-200">
              {failedAttemptStatus.operationLabel}
            </span>
            <span className="shrink-0 text-xs text-amber-200/75">{formatBackupOperationTime(failedAttemptStatus.completedAt)}</span>
          </div>
          <p className="mt-1 text-[11px] text-amber-200/70">{failedAttemptStatus.note}</p>
          <p className="mt-2 break-words text-xs leading-5 text-slate-300">{failedAttemptStatus.message}</p>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <p className="min-w-0 break-all text-[11px] text-slate-500">{failedAttemptStatus.target}</p>
            <button
              type="button"
              onClick={async () => {
                const result = await clearLibraryBackupAttemptAction();
                if (result.ok) setAttemptDismissed(true);
              }}
              className="rounded-lg border border-amber-300/20 bg-amber-300/10 px-2 py-1 text-[11px] text-amber-100 transition hover:bg-amber-300/15"
            >
              知道了
            </button>
          </div>
        </div>
      ) : null}

      <div className={sectionCard + " space-y-6"}>
        <div>
          <p className="text-sm font-medium text-slate-200 mb-1">导出设置</p>
          <p className="text-xs text-slate-500 mb-3">把当前设置导出成一份设置备份文件，留作迁移或恢复使用。</p>
          <button
            onClick={async () => {
              setExportMsg(null);
              try {
                const { exportSettingsAction } = await import("@/app/settings/actions");
                const result = await exportSettingsAction();
                if (!result.ok) { setExportMsg(result); return; }
                const blob = new Blob([result.message], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url; a.download = `nizigen-backup-${new Date().toISOString().slice(0, 10)}.json`;
                a.click(); URL.revokeObjectURL(url);
                setExportMsg({ ok: true, message: "备份文件已下载" });
              } catch (err) {
                setExportMsg({ ok: false, message: `导出失败：${err}` });
              }
            }}
            className={btnPrimary}
          >
            导出备份
          </button>
          {exportMsg && (
            <p className={`text-xs mt-2 ${exportMsg.ok ? "text-emerald-400" : "text-rose-400"}`}>
              {exportMsg.ok ? "✓" : "✗"} {exportMsg.message}
            </p>
          )}
        </div>

        <hr className="border-white/[0.06]" />

        <div>
          <p className="text-sm font-medium text-slate-200 mb-1">导入设置</p>
          <p className="text-xs text-slate-500 mb-3">上传备份文件后，会把各个设置分区恢复到备份里的状态。</p>
          <div className="space-y-3">
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  const text = await file.text();
                  const { importSettingsAction } = await import("@/app/settings/actions");
                  const result = await importSettingsAction(text);
                  setImportMsg(result);
                  e.target.value = "";
                } catch (err) {
                  setImportMsg({ ok: false, message: `导入失败：${err}` });
                }
              }}
              className="block w-full max-w-xs text-xs text-slate-400 file:mr-3 file:rounded-xl file:border file:border-white/10 file:bg-white/[0.06] file:px-4 file:py-2 file:text-xs file:font-medium file:text-slate-200 file:transition hover:file:bg-white/[0.10]"
            />
            {importMsg && (
              <p className={`text-xs ${importMsg.ok ? "text-emerald-400" : "text-rose-400"}`}>
                {importMsg.ok ? "✓" : "✗"} {importMsg.message}
              </p>
            )}
          </div>
        </div>

        <hr className="border-white/[0.06]" />

        <div>
          <p className="text-sm font-medium text-slate-200 mb-1">导出内容库</p>
          <p className="text-xs text-slate-500 mb-3">导出收藏条目、作品简介资料、进度、评分和条目动态，便于迁移或网盘同步。</p>
          <button
            onClick={async () => {
              setLibraryExportMsg(null);
              try {
                const { exportLibraryAction } = await import("@/app/settings/actions");
                const result = await exportLibraryAction();
                if (!result.ok) { setLibraryExportMsg(result); return; }
                const summary = summarizeLibraryBackupPayload(JSON.parse(result.message));
                const blob = new Blob([result.message], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url; a.download = `nizigen-library-${new Date().toISOString().slice(0, 10)}.json`;
                a.click(); URL.revokeObjectURL(url);
                setLibraryExportMsg({ ok: true, message: `内容库备份已下载：${formatLibraryBackupSummary(summary)}` });
              } catch (err) {
                setLibraryExportMsg({ ok: false, message: `导出失败：${err}` });
              }
            }}
            className={btnPrimary}
          >
            导出内容库
          </button>
          {libraryExportMsg && (
            <p className={`text-xs mt-2 ${libraryExportMsg.ok ? "text-emerald-400" : "text-rose-400"}`}>
              {libraryExportMsg.ok ? "✓" : "✗"} {libraryExportMsg.message}
            </p>
          )}
        </div>

        <hr className="border-white/[0.06]" />

        <div>
          <p className="text-sm font-medium text-slate-200 mb-1">导入内容库</p>
          <p className="text-xs text-slate-500 mb-3">导入上面导出的内容库备份；同一条目会更新，不会跨用户覆盖。</p>
          <p className="mb-3 text-xs leading-5 text-slate-500">
            包含相册记录的备份会在预检里说明图片文件覆盖范围；备份文件只包含记录，不内嵌图片原文件。
          </p>
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                const text = await file.text();
                const parsed = JSON.parse(text);
                const summary = summarizeLibraryBackupPayload(parsed);
                if (!summary.valid) {
                  setLibraryImportDraft(null);
                  setLibraryImportMsg({ ok: false, message: formatLibraryBackupValidationFailure(summary) });
                  e.target.value = "";
                  return;
                }
                setLibraryImportDraft({ fileName: file.name, text, summary });
                setLibraryImportMsg(null);
                e.target.value = "";
              } catch (err) {
                setLibraryImportDraft(null);
                setLibraryImportMsg({ ok: false, message: `导入失败：${err}` });
              }
            }}
            className="block w-full max-w-xs text-xs text-slate-400 file:mr-3 file:rounded-xl file:border file:border-white/10 file:bg-white/[0.06] file:px-4 file:py-2 file:text-xs file:font-medium file:text-slate-200 file:transition hover:file:bg-white/[0.10]"
          />
          {libraryImportDraft ? (
            <div className="mt-3 max-w-2xl rounded-xl border border-white/10 bg-white/[0.035] p-4">
              <p className="text-xs font-medium text-slate-200">{libraryImportDraft.fileName}</p>
              <p className="mt-1 text-xs leading-5 text-slate-400">{formatLibraryImportScope(libraryImportDraft.summary)}</p>
              {formatLibraryAlbumFileScope(libraryImportDraft.summary) ? (
                <p className="mt-2 rounded-lg border border-cyan-300/15 bg-cyan-300/[0.05] px-3 py-2 text-xs leading-5 text-cyan-100">
                  {formatLibraryAlbumFileScope(libraryImportDraft.summary)}
                </p>
              ) : null}
              {isLibraryBackupOlderThan(libraryImportDraft.summary, completedStatus?.completedAt) ? (
                <p className="mt-2 rounded-lg border border-amber-300/20 bg-amber-300/10 px-3 py-2 text-xs leading-5 text-amber-100">
                  这份备份早于最近一次成功操作。确认导入后，同一条目的进度、评分和感想会按这份旧备份写回。
                </p>
              ) : null}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  className={btnPrimary}
                  onClick={async () => {
                    const { importLibraryAction } = await import("@/app/settings/actions");
                    const result = await importLibraryAction(libraryImportDraft.text);
                    setLibraryImportMsg(result);
                    if (result.ok) {
                      setLibraryImportDraft(null);
                    }
                  }}
                >
                  确认导入
                </button>
                <button
                  type="button"
                  className="rounded-xl border border-white/10 bg-white/[0.03] px-5 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/[0.07]"
                  onClick={() => {
                    setLibraryImportDraft(null);
                    setLibraryImportMsg(null);
                  }}
                >
                  取消
                </button>
              </div>
            </div>
          ) : null}
          {libraryImportMsg && (
            <p className={`text-xs mt-2 ${libraryImportMsg.ok ? "text-emerald-400" : "text-rose-400"}`}>
              {libraryImportMsg.ok ? "✓" : "✗"} {libraryImportMsg.message}
            </p>
          )}
        </div>

        <hr className="border-white/[0.06]" />

        <div>
          <p className="text-sm font-medium text-slate-200 mb-1">清理缓存</p>
          <p className="text-xs text-slate-500 mb-3">只清掉这台设备上的本地缓存，不会影响已经写进后台的设置。</p>
          <form action={cacheFormAction} className="flex items-center gap-3">
            <button type="submit" className={btnDanger}>清理本地缓存</button>
            <span className="text-xs text-slate-500">（不会删除你的真实设置）</span>
            {cacheFeedback}
          </form>
        </div>
      </div>
    </section>
  );
}

// ── Discover Sources ──

const modules = ["anime", "comic", "novel", "game", "goods"] as const;

const fallbackSourceLabels: Record<string, Record<string, string>> = {
  game: {
    steam: "Steam",
    igdb: "IGDB"
  },
  goods: {
    bangumi: "Bangumi",
    image_search: "图片搜索"
  }
};

function getSourceCatalogEntry(module: string, source: string) {
  if (module === "anime") return getAnimeSourceCatalogEntry(source);
  if (module === "comic") return getComicSourceCatalogEntry(source);
  if (module === "novel") return getNovelSourceCatalogEntry(source);
  return undefined;
}

function getSourceLabel(module: string, source: string): string {
  return getSourceCatalogEntry(module, source)?.label ?? fallbackSourceLabels[module]?.[source] ?? source;
}

const sourceCapabilityLabels: Record<string, string> = {
  aggregate: "聚合多个已启用来源",
  "metadata-search": "作品搜索来源",
  "rss-search": "RSS 更新来源",
  "media-server": "媒体库来源",
  "extension-config": "阅读源配置",
  "catalog-config": "目录浏览来源",
  "store-config": "书店/平台来源"
};

function getSourceIcon(module: string, source: string): IconAsset {
  const label = getSourceLabel(module, source);
  if (module === "anime") return getIconAsset(source, label.slice(0, 2).toUpperCase());
  if (module === "comic") return getIconAsset(source, label.slice(0, 2).toUpperCase());
  if (module === "novel") return getIconAsset(source, label.slice(0, 2).toUpperCase());
  return getIconAsset(source, label.slice(0, 2).toUpperCase());
}

function getSourceDescription(module: string, source: string): string | null {
  const entry = getSourceCatalogEntry(module, source);
  if (!entry) return null;
  if ("veneraKey" in entry && entry.veneraKey) {
    const version = "veneraVersion" in entry ? entry.veneraVersion : undefined;
    return version ? `漫画来源配置 · 版本 ${version}` : "漫画来源配置";
  }
  if ("upstream" in entry && entry.upstream !== "native") {
    return sourceCapabilityLabels[entry.capability] ?? "外部来源配置";
  }
  return sourceCapabilityLabels[entry.capability] ?? null;
}

function getCapabilityLabel(capability: string | undefined): string {
  if (capability === "aggregate") return "聚合";
  if (capability === "metadata-search") return "可搜索";
  if (capability === "rss-search") return "RSS 可搜索";
  if (capability === "rss-config") return "RSS 待接入";
  if (capability === "extension-config") return "扩展待接入";
  if (capability === "catalog-config") return "目录待接入";
  if (capability === "media-server") return "媒体库待配置";
  if (capability === "store-config") return "书店待接入";
  return "内置配置";
}

function getCapabilityClass(capability: string | undefined): string {
  if (capability === "aggregate") return "border-sky-400/30 bg-sky-400/10 text-sky-200";
  if (capability === "metadata-search" || capability === "rss-search") return "border-emerald-400/30 bg-emerald-400/10 text-emerald-200";
  if (capability === "media-server") return "border-violet-400/25 bg-violet-400/8 text-violet-200";
  return "border-amber-400/25 bg-amber-400/8 text-amber-200";
}

function getAccountModeLabel(mode: string): string {
  if (mode === "account-password") return "账号密码";
  if (mode === "webview") return "网页登录";
  if (mode === "cookies") return "Cookie 字段";
  return mode;
}

export function getSourceLoginFieldsForSettingsCard(_source: string, mode: string, cookieFields: string[], _settingsKeys: string[] = []): string[] {
  if (mode === "account-password") {
    return ["username", "password"];
  }
  if (mode === "cookies") {
    return cookieFields.length > 0 ? cookieFields : ["cookie"];
  }
  if (mode === "webview") {
    return ["webview session"];
  }
  return [];
}

const sourceSettingLabels: Record<string, string> = {
  api: "接口地址",
  apiDomain: "接口域名",
  apiKey: "访问密钥",
  appChannel: "应用频道",
  cacheTTL: "缓存时间",
  cdn_domains: "图片节点",
  clear_device_info: "设备信息",
  commentOrder: "评论排序",
  dailyCheckIn: "每日签到",
  dailyCheckInTask: "签到任务",
  domain0: "备用域名",
  domainCheck: "域名检测",
  domains: "备用域名",
  domainSelection: "域名选择",
  ehevent: "访问事件",
  favoriteOrder: "收藏排序",
  favoriteSort: "收藏排序",
  favorites_ordering: "收藏排序",
  hvevent: "访问事件",
  image: "图片通道",
  image_quality: "图片质量",
  imageQuality: "图片质量",
  imageStream: "图片通道",
  language: "语言",
  originalImage: "原图",
  preferred_domain: "优先域名",
  refreshDomains: "刷新域名",
  refreshDomainsOnStart: "启动刷新域名",
  region: "地区",
  search_api: "搜索通道",
  signTask: "签到任务",
  wipeCache: "清理缓存"
};

function getSourceSettingLabel(setting: string): string {
  return sourceSettingLabels[setting] ?? "高级设置";
}

function getLoginFieldLabel(field: string): string {
  if (field === "username") return "账号";
  if (field === "password") return "密码";
  if (field === "apiKey") return "访问密钥";
  if (field === "cookie") return "Cookie";
  if (field === "webview session") return "网页登录会话";
  if (field.startsWith("ipb_") || field === "igneous" || field === "star") return "Cookie 字段";
  return "登录信息";
}

function uniqueLabels(labels: string[]): string[] {
  return Array.from(new Set(labels));
}

const discoverModuleLabels: Record<string, string> = {
  anime: "动画",
  comic: "漫画",
  novel: "小说",
  game: "游戏",
  goods: "周边"
};

function getDefaultLoginMode(source: string, modes: string[], savedMode?: string): string | undefined {
  if (modes.includes(savedMode ?? "")) return savedMode;
  if (source === "ccc" && modes.includes("webview")) return "webview";
  return modes[0];
}

function getLoginButtonLabel(mode: string | undefined): string {
  if (mode === "account-password") return "登录";
  if (mode === "webview") return "保存网页登录会话";
  if (mode === "cookies") return "保存 Cookie";
  return "保存登录信息";
}

function shouldShowBaseUrlInput(settingsKeys: string[]): boolean {
  return settingsKeys.some((setting) => ["base_url", "apiDomain", "api"].includes(setting));
}

function getBaseUrlPlaceholder(source: string): string {
  if (source === "jm") return "来源站点域名，例如你正在使用的镜像域名";
  if (source === "komga" || source === "kavita" || source === "lanraragi") return "来源服务地址，例如你的自托管阅读服务";
  return "来源服务地址";
}

export function getFeatureBadges(catalog: ReturnType<typeof getSourceCatalogEntry>): string[] {
  if (!catalog) return [];
  const features = (catalog.features ?? {}) as Record<string, boolean | undefined>;
  const inferredSearch = catalog.capability === "aggregate" || catalog.capability === "metadata-search" || catalog.capability === "rss-search";
  const inferredRss = catalog.capability === "rss-search";
  return [
    features.search || inferredSearch ? "搜索" : null,
    features.detail ? "简介" : null,
    features.episodes ? "剧集" : null,
    features.chapters ? "章节" : null,
    features.images ? "图片" : null,
    features.rss || inferredRss ? "RSS" : null,
    features.streaming ? "播放" : null,
    features.favorites ? "收藏" : null,
    features.favoriteFolders ? "远端目录" : null,
    features.comments ? "评论" : null,
    features.chapterComments ? "章节评论" : null,
    features.ratings ? "评分" : null,
    features.archiveDownload ? "归档下载" : null,
    features.bookstore ? "书店" : null
  ].filter((item): item is string => Boolean(item));
}

export function DiscoverSourcesControls({
  vm,
  sourceSettings
}: {
  vm: SettingsVm;
  sourceSettings: DiscoverSourceSettings;
}) {
  const [feedback, setFeedback] = useState<Record<string, { ok: boolean; msg: string }>>({});
  const [importFeedback, setImportFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [exportFeedback, setExportFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    checkComicSourceSessionsAction().then((result) => {
      if (!cancelled && !result.ok) {
        setFeedback((prev) => ({ ...prev, "comic-session-check": { ok: false, msg: result.message } }));
      }
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold text-white">发现来源</h3>
        <p className="text-sm text-slate-400 mt-1">决定发现页先从哪里拿结果，也可以临时关掉不想用的来源。</p>
      </div>
      <div className={sectionCard}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-semibold text-white">漫画来源配置</h4>
            <p className="mt-1 text-xs text-slate-500">导入从 Venera 导出的来源设置，只保存来源地址和登录信息，不复制源脚本。</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.08]"
              onClick={async () => {
                setExportFeedback(null);
                const { exportComicSourceConfigAction } = await import("@/app/settings/actions");
                const result = await exportComicSourceConfigAction();
                if (!result.ok) {
                  setExportFeedback({ ok: false, msg: result.message });
                  return;
                }
                const blob = new Blob([result.message], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `nizigen-comic-sources-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
                setExportFeedback({ ok: true, msg: "漫画源配置已导出" });
              }}
            >
              导出漫画源配置
            </button>
            <input
              type="file"
              accept=".json,application/json"
              className="block text-xs text-slate-400 file:mr-3 file:rounded-xl file:border file:border-white/10 file:bg-white/[0.06] file:px-4 file:py-2 file:text-xs file:font-medium file:text-slate-200 hover:file:bg-white/[0.10]"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const result = await importComicSourceConfigAction(await file.text());
                setImportFeedback({ ok: result.ok, msg: result.message });
                event.target.value = "";
              }}
            />
          </div>
        </div>
        {exportFeedback ? (
          <p className={`mt-3 text-xs ${exportFeedback.ok ? "text-emerald-400" : "text-rose-400"}`}>{exportFeedback.msg}</p>
        ) : null}
        {importFeedback ? (
          <p className={`mt-3 text-xs ${importFeedback.ok ? "text-emerald-400" : "text-rose-400"}`}>{importFeedback.msg}</p>
        ) : null}
        {feedback["comic-session-check"] ? (
          <p className="mt-3 text-xs text-rose-400">{feedback["comic-session-check"].msg}</p>
        ) : null}
      </div>
      <div className="space-y-3">
        {modules.map((mod) => {
          const config = sourceSettings[mod] ?? { priority: [], enabled: {} };
          const prioritySummary = config.priority.map((source) => getSourceLabel(mod, source)).join(" / ");
          return (
            <div key={mod} className={sectionCard}>
              <h4 className="text-sm font-semibold text-white mb-1">{discoverModuleLabels[mod] ?? mod}</h4>
              <p className="text-xs text-slate-500 mb-4">
                当前启用顺序：<span className="text-slate-300">{prioritySummary || "暂无可用来源"}</span>
              </p>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {config.priority.map((source) => {
                  const key = `${mod}-${source}`;
                  const catalog = getSourceCatalogEntry(mod, source);
                  const description = getSourceDescription(mod, source);
                  const sourceConfig = config.sourceConfigs?.[source];
                  const account = config.accounts?.[source];
                  const isLoggedIn = account?.status === "logged-in";
                  const accountModes = catalog?.accountModes ?? [];
                  const defaultLoginMode = getDefaultLoginMode(source, accountModes, account?.loginMode);
                  const cookieFields = catalog && "cookieFields" in catalog ? (catalog.cookieFields ?? []) : [];
                  const settingsKeys = catalog?.settingsKeys ?? [];
                  const visibleSettingsLabels = uniqueLabels(settingsKeys.filter((setting) => setting.toLowerCase() !== "base_url").map(getSourceSettingLabel));
                  const featureBadges = getFeatureBadges(catalog);
                  const sourceBadges = uniqueLabels([...featureBadges, ...visibleSettingsLabels.slice(0, 3)]);
                  const loginFields = uniqueLabels(accountModes.flatMap((mode) => getSourceLoginFieldsForSettingsCard(source, mode, cookieFields, settingsKeys)).map(getLoginFieldLabel));
                  const sourceFeedback = feedback[key];
                  return (
                    <div key={key} className="settings-source-card rounded-xl border border-white/[0.055] p-3">
                      <div className="mb-3 flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <IconBadge icon={getSourceIcon(mod, source)} title={getSourceLabel(mod, source)} />
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium text-slate-100">{getSourceLabel(mod, source)}</div>
                            {description ? <div className="mt-1 truncate text-[11px] text-slate-500">{description}</div> : null}
                            {sourceConfig ? (
                              <div className="mt-1 truncate text-[11px] text-slate-500">
                                {sourceConfig.uploadedAt ? "已导入配置" : "使用内置配置"}
                              </div>
                            ) : null}
                          </div>
                        </div>
                        {catalog ? (
                          <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] ${getCapabilityClass(catalog?.capability)}`}>
                            {getCapabilityLabel(catalog?.capability)}
                          </span>
                        ) : null}
                      </div>
                      {sourceBadges.length > 0 ? (
                        <ul className="mb-3 flex list-none flex-wrap gap-1.5" aria-label={`来源能力：${sourceBadges.join("、")}`}>
                          {sourceBadges.map((badge, index) => {
                            const isSettingBadge = visibleSettingsLabels.includes(badge) && !featureBadges.includes(badge);
                            return (
                              <Fragment key={badge}>
                                <li className={`rounded-full px-2 py-0.5 text-[10px] ${
                                  isSettingBadge ? "bg-white/[0.025] text-slate-500" : "bg-white/[0.04] text-slate-400"
                                }`}>
                                  {badge}
                                </li>
                                {index < sourceBadges.length - 1 ? (
                                  <span aria-hidden="true" className="self-center text-[10px] text-slate-600">/</span>
                                ) : null}
                              </Fragment>
                            );
                          })}
                        </ul>
                      ) : null}
                      {mod === "comic" && accountModes.length > 0 ? (
                        <form
                          action={async (formData: FormData) => {
                            const result = await saveComicSourceAccountAction({ ok: true, message: "" }, formData);
                            setFeedback((prev) => ({ ...prev, [key]: { ok: result.ok, msg: result.message } }));
                            if (result.ok) {
                              window.location.reload();
                            }
                          }}
                          className="settings-inner-panel mb-3 grid gap-2 rounded-xl border border-white/[0.055] p-2"
                        >
                          <input type="hidden" name="source" value={source} />
                          <input type="hidden" name="loginMode" value={defaultLoginMode ?? "none"} />
                          <div className="space-y-2">
                            <div className="flex flex-wrap gap-1.5">
                              {accountModes.map((mode) => (
                                <span key={mode} className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[10px] text-slate-400">
                                  {getAccountModeLabel(mode)}
                                </span>
                              ))}
                              {loginFields.map((field) => (
                                <span key={field} className="rounded-full bg-white/[0.025] px-2 py-0.5 text-[10px] text-slate-500">
                                  需填 {field}
                                </span>
                              ))}
                            </div>
                            <div className="grid gap-2 sm:grid-cols-2">
                            {shouldShowBaseUrlInput(settingsKeys) ? (
                              <input
                                name="baseUrl"
                                defaultValue={typeof account?.baseUrl === "string" ? account.baseUrl : ""}
                                placeholder={getBaseUrlPlaceholder(source)}
                                className="rounded-lg border border-white/10 bg-[#0f1626] px-2 py-2 text-xs text-slate-200 outline-none sm:col-span-2"
                              />
                            ) : null}
                            {accountModes.includes("account-password") ? (
                              <>
                                <input
                                  name="username"
                                  defaultValue={account?.username ?? ""}
                                  placeholder="用户名 / 邮箱"
                                  className="rounded-lg border border-white/10 bg-[#0f1626] px-2 py-2 text-xs text-slate-200 outline-none"
                                />
                                <input
                                  name="secret"
                                  type="password"
                                  placeholder={account?.secretSet ? "已登录，重新输入可更新" : "密码"}
                                  className="rounded-lg border border-white/10 bg-[#0f1626] px-2 py-2 text-xs text-slate-200 outline-none"
                                />
                              </>
                            ) : null}
                            {accountModes.includes("cookies") ? (
                              <input
                                name="secret"
                                type="password"
                                placeholder={cookieFields.length > 0 ? cookieFields.join(" / ") : "Cookie"}
                                className="rounded-lg border border-white/10 bg-[#0f1626] px-2 py-2 text-xs text-slate-200 outline-none"
                              />
                            ) : null}
                            {accountModes.includes("webview") ? (
                              <input
                                name="secret"
                                type="password"
                                placeholder={defaultLoginMode === "webview" ? "网页登录后的 Cookie / localStorage token" : "网页登录会话"}
                                className="rounded-lg border border-white/10 bg-[#0f1626] px-2 py-2 text-xs text-slate-200 outline-none"
                              />
                            ) : null}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button type="submit" className="min-h-9 w-fit rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 text-[11px] text-slate-300 hover:bg-white/[0.08]">
                              {getLoginButtonLabel(defaultLoginMode)}
                            </button>
                            <span className={`text-[11px] ${isLoggedIn ? "text-emerald-300" : "text-slate-500"}`}>
                              {isLoggedIn ? `已登录${account?.displayName ? `：${account.displayName}` : ""}` : "未登录"}
                            </span>
                          </div>
                          {sourceFeedback ? (
                            <p className={`text-[11px] ${sourceFeedback.ok ? "text-emerald-300" : "text-rose-300"}`}>{sourceFeedback.msg}</p>
                          ) : null}
                        </form>
                      ) : null}
                      <p className="text-[11px] text-slate-500">访问和搜索状态会在发现页按真实上游响应显示。</p>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// ── Account & Security ──

export function AccountSecurityControls() {
  const [state, formAction] = useActionState<SettingsFormState, FormData>(saveAccountSecurityAction, { ok: true, message: "" });
  const feedbackRef = useActionFeedback(state);

  return (
    <section className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold text-white">账号与安全</h3>
        <p className="text-sm text-slate-400 mt-1">如果你想让别的设备重新登录，这里可以一键清掉它们的会话。</p>
      </div>
      <div className="rounded-xl border border-amber-300/20 bg-amber-300/[0.06] px-4 py-3">
        <p className="text-xs font-medium text-amber-100">认证边界</p>
        <p className="mt-1 text-xs leading-5 text-slate-400">
          当前开发环境使用 `x-user-id` 作为本机调试身份；生产环境默认禁用这个 Header，必须接入真实登录或显式配置临时开发身份开关。
        </p>
      </div>
      <form action={formAction} className={sectionCard}>
        <p className="text-sm font-medium text-slate-200 mb-2">会话管理</p>
        <p className="text-xs text-slate-500 mb-4">重置除当前设备外的所有活跃会话</p>
        <input type="hidden" name="key" value="lastSessionReset" />
        <input type="hidden" name="value" value={new Date().toISOString()} />
        <button type="submit" className={btnDanger}>
          重置其他会话
        </button>
        {feedbackRef}
      </form>
    </section>
  );
}

// ── Cloud Storage ──

export function CloudStorageControls({ vm }: { vm: SettingsVm }) {
  const config = vm.cloudStorage;
  const [defaultNormal, setDefaultNormal] = useState<NormalUploadTarget>(
    (config.normalProviders.includes("quark") ? "quark" : "baidu") as NormalUploadTarget
  );
  const [nsfwProvider, setNsfwProvider] = useState(config.nsfwProvider ?? "");

  // Baidu OAuth state
  const [accounts, setAccounts] = useState<ProviderAccountInfo[]>([]);
  const [authStep, setAuthStep] = useState<"idle" | "qr" | "polling" | "done" | "error">("idle");
  const [authData, setAuthData] = useState<{ deviceCode: string; userCode: string; qrcodeUrl: string; verificationUrl: string; expiresIn: number } | null>(null);
  const [authMsg, setAuthMsg] = useState("");
  const [syncMsg, setSyncMsg] = useState<SettingsFormState | null>(null);
  const [googleClientId, setGoogleClientId] = useState("");
  const [googleClientReady, setGoogleClientReady] = useState(false);
  const [googleTokenReady, setGoogleTokenReady] = useState(false);
  const [webDavState, webDavAction] = useActionState<SettingsFormState, FormData>(pushLibraryWebDavBackupAction, { ok: true, message: "" });
  const [webDavPullState, webDavPullAction] = useActionState<SettingsFormState, FormData>(pullLibraryWebDavBackupAction, { ok: true, message: "" });
  const [loading, setLoading] = useState(true);
  const googleDriveAccount = accounts.find((a) => a.providerType === "google-drive");

  async function reloadProviderAccounts() {
    const accs = await fetchProviderAccountsAction();
    if (accs.ok) setAccounts(accs.data);
  }

  async function handleProviderSync(providerType: BoundCloudProvider, direction: "push" | "pull") {
    setSyncMsg(null);
    if (providerType === "google-drive") {
      try {
        const [{ exportLibraryBackup, importLibraryBackup }, googleDrive, actions] = await Promise.all([
          import("@/modules/settings/api/settings-api"),
          import("@/modules/settings/cloud/google-drive-browser-sync"),
          import("@/app/settings/actions")
        ]);
        if (direction === "push") {
          const payload = await exportLibraryBackup();
          const uploaded = await googleDrive.uploadGoogleDriveBrowserText("/apps/nizigen/library-backup.json", JSON.stringify(payload, null, 2));
          const message = formatLibraryBackupSummary(summarizeLibraryBackupPayload(payload));
          await actions.recordLibraryBackupOperationAction({
            kind: "cloud_push",
            target: `Google Drive:${uploaded.driveName}`,
            message
          });
          setSyncMsg({ ok: true, message: `已同步到 Google Drive：${uploaded.driveName}（${message}）` });
          return;
        }
        const sourceLabel = "Google Drive 中的内容库备份文件";
        const target = "Google Drive:/apps/nizigen/library-backup.json";
        const failPull = async (message: string) => {
          await actions.recordLibraryBackupAttemptAction({
            kind: "cloud_pull",
            target,
            message
          });
          setSyncMsg({ ok: false, message });
        };
        let content: string;
        try {
          content = await googleDrive.downloadGoogleDriveBrowserText("/apps/nizigen/library-backup.json");
        } catch (error) {
          const code = error instanceof Error ? error.message : "UNKNOWN_ERROR";
          await failPull(formatLibraryBackupRemoteAccessFailure(code, sourceLabel) ?? `Google Drive 同步失败：${code}`);
          return;
        }
        let parsed: unknown;
        try {
          parsed = JSON.parse(content);
        } catch {
          await failPull(formatLibraryBackupJsonParseFailure(sourceLabel));
          return;
        }
        const summary = summarizeLibraryBackupPayload(parsed);
        if (!summary.valid) {
          await failPull(formatLibraryBackupValidationFailure(summary, sourceLabel));
          return;
        }
        let result: LibraryImportResult;
        try {
          result = await importLibraryBackup(parsed as LibraryBackupPayload);
        } catch (error) {
          await failPull(`Google Drive 同步失败：${error instanceof Error ? error.message : "UNKNOWN_ERROR"}`);
          return;
        }
        const restoreMessage = formatLibraryRestoreResult(summary, result);
        const message = `${restoreMessage}（${formatLibraryBackupMetadata(summary)}）`;
        await actions.recordLibraryBackupOperationAction({
          kind: "cloud_pull",
          target,
          message
        });
        setSyncMsg({ ok: true, message: `已从 Google Drive 恢复：${message}` });
      } catch (error) {
        setSyncMsg({ ok: false, message: `Google Drive 同步失败：${error instanceof Error ? error.message : "UNKNOWN_ERROR"}` });
      }
      return;
    }
    const actions = await import("@/app/settings/actions");
    setSyncMsg(
      direction === "push"
        ? await actions.pushLibraryCloudBackupAction(providerType)
        : await actions.pullLibraryCloudBackupAction(providerType)
    );
  }

  async function handleGoogleDriveConnect() {
    setAuthMsg("");
    try {
      const googleDrive = await import("@/modules/settings/cloud/google-drive-browser-sync");
      if (!googleDrive.hasGoogleDriveClientId()) {
        setAuthMsg("请先保存 Google 授权编号，或使用已内置授权编号的构建版本");
        return;
      }
      await googleDrive.connectGoogleDriveBrowser();
      setGoogleTokenReady(true);
      setAuthMsg("Google Drive 已连接，本机已缓存授权");
    } catch (error) {
      setGoogleTokenReady(false);
      setAuthMsg(`Google Drive 连接失败：${error instanceof Error ? error.message : "UNKNOWN_ERROR"}`);
    }
  }

  async function handleProviderTest(providerType: BoundCloudProvider) {
    if (providerType === "google-drive") {
      const googleDrive = await import("@/modules/settings/cloud/google-drive-browser-sync");
      const hasToken = googleDrive.hasCachedGoogleDriveToken();
      setGoogleTokenReady(hasToken);
      setAuthMsg(hasToken ? "Google Drive 本机授权仍有效" : "Google Drive 本机授权已过期，请重新连接");
      setTimeout(() => setAuthMsg(""), 4000);
      return;
    }
    const res = await testProviderConnectionAction(providerType);
    if (res.ok && res.data.connected) setAuthMsg(`连接正常：${res.data.userName ?? cloudProviderLabel(providerType)}`);
    else setAuthMsg("连接失败，授权可能已经过期");
    setTimeout(() => setAuthMsg(""), 4000);
    await reloadProviderAccounts();
  }

  async function handleProviderUnlink(providerType: BoundCloudProvider) {
    if (providerType === "google-drive") {
      const googleDrive = await import("@/modules/settings/cloud/google-drive-browser-sync");
      googleDrive.clearGoogleDriveToken();
      setGoogleTokenReady(false);
      setAuthMsg("已清除本机 Google Drive 授权");
      setTimeout(() => setAuthMsg(""), 4000);
      return;
    }
    await unlinkProviderAction(providerType);
    setAuthMsg("已解绑");
    setTimeout(() => setAuthMsg(""), 4000);
    await reloadProviderAccounts();
  }

  useEffect(() => {
    let cancelled = false;
    fetchProviderAccountsAction().then((res) => {
      if (!cancelled && res.ok) setAccounts(res.data);
      if (!cancelled) setLoading(false);
    }).catch(() => { if (!cancelled) setLoading(false); });
    import("@/modules/settings/cloud/google-drive-browser-sync").then((googleDrive) => {
      const hasToken = googleDrive.hasCachedGoogleDriveToken();
      if (!cancelled) {
        setGoogleTokenReady(hasToken);
      }
      if (!cancelled && hasToken) {
        setAuthMsg("Google Drive 已在本机缓存授权");
      }
      if (!cancelled) {
        setGoogleClientReady(googleDrive.hasGoogleDriveClientId());
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // Auto-poll when QR screen is showing and user hasn't clicked Check yet
  useEffect(() => {
    if (authStep !== "qr" || !authData) return;
    let cancelled = false;
    const poll = async () => {
      if (cancelled) return;
      try {
        const res = await pollProviderTokenAction(authData.deviceCode);
        if (res.ok && res.data.status === "success") {
          if (!cancelled) {
            setAuthStep("done");
            setAuthMsg("已绑定成功！");
            const accs = await fetchProviderAccountsAction();
            if (accs.ok) setAccounts(accs.data);
          }
          return;
        }
        if (res.ok && res.data.status === "expired") {
          if (!cancelled) setAuthStep("error");
          return;
        }
      } catch {}
      if (!cancelled) setTimeout(poll, 3000);
    };
    const timer = setTimeout(poll, 3000);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [authStep, authData]);

  const hasBaidu = accounts.some((a) => a.providerType === "baidu" && a.isActive);
  const baiduAccount = accounts.find((a) => a.providerType === "baidu");
  const hasGoogleDrive = !!googleDriveAccount?.isActive || googleTokenReady;

  return (
    <section className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold text-white">云存储</h3>
        <p className="text-sm text-slate-400 mt-1">绑定你要用的存储账号，并决定普通内容默认保存到哪里。</p>
      </div>

      <div className={sectionCard + " space-y-5"}>

        {/* Baidu account section */}
        <div>
          <div className="mb-3 flex items-center gap-2">
            <IconBadge icon={getIconAsset("baidu", "百度")} title="百度网盘" className="h-9 w-9 rounded-lg" />
            <h4 className="text-sm font-medium text-white">百度网盘</h4>
          </div>

          {loading ? (
            <p className="text-xs text-slate-500">正在读取绑定状态...</p>
          ) : baiduAccount && baiduAccount.isActive ? (
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.04] p-4 space-y-3">
              <div className="flex items-center gap-3">
                <IconBadge icon={getIconAsset("baidu", "百度")} title="百度网盘" />
                <div>
                  <p className="text-sm font-medium text-slate-200">{baiduAccount.userName ?? "百度网盘"}</p>
                  <p className="text-xs text-emerald-400">已连接</p>
                </div>
                {baiduAccount.storageCapacity && (
                  <div className="ml-auto text-right">
                    <p className="text-xs text-slate-400">
                      {formatBytes(baiduAccount.storageUsed ?? 0)} / {formatBytes(baiduAccount.storageCapacity)}
                    </p>
                    <div className="mt-1 h-1.5 w-24 rounded-full bg-white/[0.08] overflow-hidden">
                      <div className="h-full rounded-full bg-emerald-500/50"
                        style={{ width: `${Math.min(100, ((baiduAccount.storageUsed ?? 0) / baiduAccount.storageCapacity) * 100)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    const res = await testProviderConnectionAction();
                    if (res.ok && res.data.connected) setAuthMsg("连接正常：" + (res.data.userName ?? ""));
                    else setAuthMsg("连接失败，授权可能已经过期");
                    setTimeout(() => setAuthMsg(""), 4000);
                    const accs = await fetchProviderAccountsAction();
                    if (accs.ok) setAccounts(accs.data);
                  }}
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/[0.08]"
                >
                  检查连接
                </button>
                <button
                  onClick={async () => {
                    setSyncMsg(null);
                    const { pushLibraryCloudBackupAction } = await import("@/app/settings/actions");
                    setSyncMsg(await pushLibraryCloudBackupAction());
                  }}
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/[0.08]"
                >
                  同步内容库
                </button>
                <button
                  onClick={async () => {
                    setSyncMsg(null);
                    const { pullLibraryCloudBackupAction } = await import("@/app/settings/actions");
                    setSyncMsg(await pullLibraryCloudBackupAction());
                  }}
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/[0.08]"
                >
                  从网盘恢复
                </button>
                <button
                  onClick={async () => {
                    await unlinkProviderAction();
                    setAuthMsg("已解绑");
                    setTimeout(() => setAuthMsg(""), 4000);
                    const accs = await fetchProviderAccountsAction();
                    if (accs.ok) setAccounts(accs.data);
                  }}
                  className="rounded-lg border border-rose-500/30 bg-rose-500/[0.06] px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/[0.12]"
                >
                  解绑
                </button>
              </div>
              {baiduAccount.tokenExpired && (
                <p className="text-xs text-amber-400">授权已经过期，需要重新绑定后才能继续上传。</p>
              )}
              {authMsg && <p className="text-xs text-slate-400">{authMsg}</p>}
              {syncMsg && (
                <p className={`text-xs ${syncMsg.ok ? "text-emerald-400" : "text-rose-400"}`}>
                  {syncMsg.ok ? "✓" : "✗"} {syncMsg.message}
                </p>
              )}
            </div>
          ) : authStep === "idle" ? (
            <div>
              <p className="text-xs text-slate-500 mb-3">先把百度网盘绑定进来，之后普通内容就可以直接走这个账号。</p>
              <button
                onClick={async () => {
                  setLoading(true);
                  try {
                    const res = await startProviderAuthAction();
                    if (res.ok && res.data.deviceCode && res.data.userCode && res.data.qrcodeUrl && res.data.verificationUrl) {
                      setAuthData({
                        deviceCode: res.data.deviceCode,
                        userCode: res.data.userCode,
                        qrcodeUrl: res.data.qrcodeUrl,
                        verificationUrl: res.data.verificationUrl,
                        expiresIn: res.data.expiresIn
                      });
                      setAuthStep("qr");
                      setAuthMsg("请用百度 App 扫码，或者手动打开：" + res.data.verificationUrl);
                    } else {
                      setAuthStep("error");
                      setAuthMsg("绑定失败：" + ("message" in res ? res.message : "授权响应不完整"));
                    }
                  } catch (err) {
                    setAuthStep("error");
                    setAuthMsg("绑定失败：" + (err instanceof Error ? err.message : "未知错误"));
                  }
                  setLoading(false);
                }}
                disabled={loading}
                className={btnPrimary}
              >
                {loading ? "正在连接..." : "绑定百度网盘"}
              </button>
              {authMsg && <p className="text-xs text-slate-400 mt-2">{authMsg}</p>}
            </div>
          ) : authStep === "qr" && authData ? (
            <div className="space-y-3">
              <img src={authData.qrcodeUrl} alt="Scan to authorize" className="w-48 h-48 rounded-xl border border-white/10 mx-auto" />
              <p className="text-xs text-slate-400 text-center">
                用百度 App 扫码，或者输入验证码：<span className="text-slate-200 font-mono">{authData.userCode}</span>
              </p>
              <p className="text-xs text-slate-500 text-center">{`二维码大约 ${Math.floor(authData.expiresIn / 60)} 分钟后过期`}</p>
              <button
                onClick={async () => {
                  setAuthStep("polling");
                  const poll = async () => {
                    try {
                      const res = await pollProviderTokenAction(authData.deviceCode);
                      if (res.ok) {
                        if (res.data.status === "success") {
                          setAuthStep("done");
                          setAuthMsg("绑定成功");
                          const accs = await fetchProviderAccountsAction();
                          if (accs.ok) setAccounts(accs.data);
                          return;
                        }
                        if (res.data.status === "expired") {
                          setAuthStep("error");
                          setAuthMsg("二维码已经过期，请重新开始绑定。");
                          return;
                        }
                      }
                      setTimeout(poll, 3000);
                    } catch { setTimeout(poll, 3000); }
                  };
                  poll();
                }}
                className={btnPrimary}
              >
                我已经扫过码了
              </button>
              <button
                onClick={() => { setAuthStep("idle"); setAuthData(null); setAuthMsg(""); }}
                className="text-xs text-slate-500 hover:text-slate-300"
              >
                取消
              </button>
              {authMsg && <p className="text-xs text-slate-400 text-center">{authMsg}</p>}
            </div>
          ) : authStep === "polling" ? (
            <div className="text-center py-6 space-y-2">
              <div className="inline-block h-8 w-8 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin" />
              <p className="text-xs text-slate-400">正在等待手机端确认...</p>
            </div>
          ) : (
            <div>
              <p className="text-xs text-rose-400 mb-2">{authMsg}</p>
              <button onClick={() => { setAuthStep("idle"); setAuthMsg(""); }} className="btn-secondary px-3 py-1.5 text-xs">
                再试一次
              </button>
            </div>
          )}
        </div>

        <hr className="border-white/[0.06]" />

        <div>
          <div className="mb-3 flex items-center gap-2">
            <IconBadge icon={getIconAsset("google-drive", "GD")} title="Google Drive" className="h-9 w-9 rounded-lg" />
            <h4 className="text-sm font-medium text-white">Google Drive</h4>
          </div>
          {loading ? (
            <p className="text-xs text-slate-500">正在读取绑定状态...</p>
          ) : hasGoogleDrive ? (
            <div className="rounded-xl border border-sky-500/20 bg-sky-500/[0.04] p-4 space-y-3">
              <div className="flex items-center gap-3">
                <IconBadge icon={getIconAsset("google-drive", "GD")} title="Google Drive" />
                <div>
                  <p className="text-sm font-medium text-slate-200">{googleDriveAccount?.userName ?? "Google Drive"}</p>
                  <p className="text-xs text-sky-300">本机已授权</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleProviderTest("google-drive")}
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/[0.08]"
                >
                  检查本机授权
                </button>
                <button
                  onClick={() => handleProviderSync("google-drive", "push")}
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/[0.08]"
                >
                  同步内容库
                </button>
                <button
                  onClick={() => handleProviderSync("google-drive", "pull")}
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/[0.08]"
                >
                  从网盘恢复
                </button>
                <button
                  onClick={async () => {
                    setSyncMsg(null);
                    try {
                      const googleDrive = await import("@/modules/settings/cloud/google-drive-browser-sync");
                      const result = await googleDrive.testGoogleDriveBrowserImageRoundTrip();
                      setSyncMsg({
                        ok: true,
                        message: `测试图片已写入并读回：${result.driveName}，${result.downloadedBytes} bytes`
                      });
                    } catch (error) {
                      setSyncMsg({
                        ok: false,
                        message: `测试图片上传失败：${error instanceof Error ? error.message : "UNKNOWN_ERROR"}`
                      });
                    }
                  }}
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/[0.08]"
                >
                  上传测试图片
                </button>
                <button
                  onClick={() => handleProviderUnlink("google-drive")}
                  className="rounded-lg border border-rose-500/30 bg-rose-500/[0.06] px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/[0.12]"
                >
                  解绑
                </button>
              </div>
              <p className="text-xs text-slate-500">这里检查的是当前浏览器缓存的短期授权；后端云账号绑定是另一条通道。</p>
              {syncMsg && (
                <p className={`text-xs ${syncMsg.ok ? "text-emerald-400" : "text-rose-400"}`}>
                  {syncMsg.ok ? "✓" : "✗"} {syncMsg.message}
                </p>
              )}
            </div>
          ) : (
            <div>
              <p className="mb-3 text-xs text-slate-500">连接你的 Google 账号后，授权只缓存在本机浏览器，内容库备份会直接写入 Google Drive 的应用数据目录。</p>
              {!googleClientReady ? (
                <div className="mb-3 grid gap-2 lg:grid-cols-[minmax(0,1fr)_auto]">
                  <input
                    value={googleClientId}
                    onChange={(event) => setGoogleClientId(event.target.value)}
                    placeholder="Google 授权编号"
                    className="rounded-lg border border-white/10 bg-[#0f1626] px-3 py-2 text-xs text-slate-200 outline-none"
                  />
                  <button
                    onClick={async () => {
                      try {
                        const googleDrive = await import("@/modules/settings/cloud/google-drive-browser-sync");
                        googleDrive.saveGoogleDriveClientId(googleClientId);
                        setGoogleClientReady(true);
                        setAuthMsg("授权编号已保存到本机");
                      } catch (error) {
                        setAuthMsg(`授权编号保存失败：${error instanceof Error ? error.message : "UNKNOWN_ERROR"}`);
                      }
                    }}
                    className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-300 hover:bg-white/[0.08]"
                  >
                    保存到本机
                  </button>
                </div>
              ) : null}
              <button onClick={handleGoogleDriveConnect} className={btnPrimary}>
                连接 Google Drive
              </button>
              {authMsg && <p className="mt-2 text-xs text-slate-400">{authMsg}</p>}
            </div>
          )}
        </div>

        <hr className="border-white/[0.06]" />

        <div>
          <h4 className="text-sm font-medium text-white mb-3">可支持网盘</h4>
          <div className="grid gap-2 lg:grid-cols-2">
            {cloudProviderOptions.map((provider) => (
              <div key={provider.id} className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <IconBadge icon={provider.icon} title={provider.name} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-100">{provider.name}</p>
                      <p className="mt-1 text-xs text-slate-500">{provider.plan}</p>
                    </div>
                  </div>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] ${
                    provider.status === "已接入"
                      ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300"
                      : provider.status === "可接入" || provider.status === "浏览器直连"
                        ? "border-sky-400/25 bg-sky-400/10 text-sky-300"
                        : "border-white/10 bg-white/[0.03] text-slate-400"
                  }`}>
                    {provider.status}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-400">{provider.fit}</p>
              </div>
            ))}
          </div>
        </div>

        <hr className="border-white/[0.06]" />

        <div>
          <div className="mb-3 flex items-center gap-2">
            <IconBadge icon={getIconAsset("webdav", "DAV")} title="WebDAV" className="h-9 w-9 rounded-lg" />
            <h4 className="text-sm font-medium text-white">WebDAV 同步</h4>
            <span className="text-violet-200">
              <CloudGlyph label="WebDAV" />
            </span>
          </div>
          <p className="mb-3 text-xs text-slate-500">适用于支持 WebDAV 的网盘；凭据只用于本次请求，不写入设置。</p>
          <form action={webDavAction} className="grid gap-2 lg:grid-cols-4">
            <input name="endpoint" placeholder="https://dav.example.com/dav" className="rounded-lg border border-white/10 bg-[#0f1626] px-3 py-2 text-xs text-slate-200 outline-none" />
            <input name="username" placeholder="账号" className="rounded-lg border border-white/10 bg-[#0f1626] px-3 py-2 text-xs text-slate-200 outline-none" />
            <input name="password" type="password" placeholder="密码 / 应用密码" className="rounded-lg border border-white/10 bg-[#0f1626] px-3 py-2 text-xs text-slate-200 outline-none" />
            <input name="path" defaultValue="nizigen/library-backup.json" className="rounded-lg border border-white/10 bg-[#0f1626] px-3 py-2 text-xs text-slate-200 outline-none" />
            <button type="submit" className="min-h-10 rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs text-slate-300 hover:bg-white/[0.08] lg:w-fit">
              同步到 WebDAV
            </button>
            {webDavState.message ? (
              <p className={`self-center text-xs lg:col-span-3 ${webDavState.ok ? "text-emerald-400" : "text-rose-400"}`}>
                {webDavState.ok ? "✓" : "✗"} {webDavState.message}
              </p>
            ) : null}
          </form>
          <form action={webDavPullAction} className="mt-2 grid gap-2 lg:grid-cols-4">
            <input name="endpoint" placeholder="https://dav.example.com/dav" className="rounded-lg border border-white/10 bg-[#0f1626] px-3 py-2 text-xs text-slate-200 outline-none" />
            <input name="username" placeholder="账号" className="rounded-lg border border-white/10 bg-[#0f1626] px-3 py-2 text-xs text-slate-200 outline-none" />
            <input name="password" type="password" placeholder="密码 / 应用密码" className="rounded-lg border border-white/10 bg-[#0f1626] px-3 py-2 text-xs text-slate-200 outline-none" />
            <input name="path" defaultValue="nizigen/library-backup.json" className="rounded-lg border border-white/10 bg-[#0f1626] px-3 py-2 text-xs text-slate-200 outline-none" />
            <button type="submit" className="min-h-10 rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs text-slate-300 hover:bg-white/[0.08] lg:w-fit">
              从 WebDAV 恢复
            </button>
            {webDavPullState.message ? (
              <p className={`self-center text-xs lg:col-span-3 ${webDavPullState.ok ? "text-emerald-400" : "text-rose-400"}`}>
                {webDavPullState.ok ? "✓" : "✗"} {webDavPullState.message}
              </p>
            ) : null}
          </form>
        </div>

        <hr className="border-white/[0.06]" />

        {/* Upload lane config */}
        <div>
          <h4 className="text-sm font-medium text-white mb-3">上传位置</h4>
          <div className="flex flex-wrap gap-3 mb-4">
            <span className="text-xs text-slate-500 w-full">普通内容默认保存到哪里：</span>
            {(["quark", "baidu"] as const).map((p, index, targets) => (
              <Fragment key={p}>
                <label className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm cursor-pointer transition-all ${
                  defaultNormal === p
                    ? "border-emerald-500/40 bg-emerald-500/[0.08] text-emerald-200"
                    : "border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/[0.06]"
                }`}>
                  <input type="radio" name="defaultNormalTarget" value={p} checked={defaultNormal === p}
                    onChange={() => setDefaultNormal(p)} className="sr-only" />
                  <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                    defaultNormal === p ? "border-emerald-400" : "border-white/20"
                  }`}>
                    {defaultNormal === p && <span className="w-2 h-2 rounded-full bg-emerald-400" />}
                  </span>
                  <span>{formatNormalUploadTarget(p)}</span>
                </label>
                {index < targets.length - 1 ? (
                  <span className="self-center text-xs text-slate-600">/</span>
                ) : null}
              </Fragment>
            ))}
          </div>

          <div className="flex items-center gap-3 flex-wrap mb-4">
            <span className="text-xs text-slate-500">敏感内容单独去向：</span>
            <select
              value={nsfwProvider}
              onChange={(e) => setNsfwProvider(e.target.value)}
              className={selectCls}
            >
              <option value="">未绑定</option>
              <option value="nsfw-dedicated">敏感内容专用位置</option>
            </select>
          </div>

          <form
            action={async (formData: FormData) => {
              formData.set("provider", nsfwProvider);
              formData.set("defaultNormalTarget", defaultNormal);
              await submitCloudProviderAction({ ok: true, message: "" }, formData);
            }}
            className="flex items-center gap-3"
          >
            <button type="submit" className={btnPrimary}>保存上传位置</button>
          </form>
        </div>

        <p className="text-[11px] text-slate-500">
          {`当前普通内容默认保存到 ${formatNormalUploadTarget(defaultNormal)}，敏感内容单独去向为 ${formatSpecialUploadTarget(nsfwProvider)}`}
        </p>
      </div>
    </section>
  );
}

function formatBytes(bytes: number): string {
  if (bytes >= 1e12) return (bytes / 1e12).toFixed(1) + " TB";
  if (bytes >= 1e9) return (bytes / 1e9).toFixed(1) + " GB";
  if (bytes >= 1e6) return (bytes / 1e6).toFixed(1) + " MB";
  return (bytes / 1e3).toFixed(1) + " KB";
}
