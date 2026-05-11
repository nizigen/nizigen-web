"use client";

import { useActionState, useState, useEffect } from "react";
import type { SettingsVm, DiscoverSourceSettings } from "@/modules/settings/services/settings-service";
import {
  saveLanguageAction,
  saveThemeAction,
  saveNotificationToggleAction,
  submitDiscoverSourceAction,
  submitCloudProviderAction,
  saveAccountSecurityAction,
  clearCacheAction,
  importBackupAction,
  type SettingsFormState
} from "@/app/settings/actions";

// ── General ──

export function GeneralControls() {
  const [state, formAction] = useActionState<SettingsFormState, FormData>(saveLanguageAction, { ok: true, message: "" });
  const lastRef = useActionFeedback(state);

  return (
    <section className="space-y-4">
      <h3 className="text-lg font-semibold text-white">General</h3>
      <form action={formAction} className="rounded-xl border border-white/10 p-4">
        <label className="block text-sm text-slate-300 mb-2">Language / 语言</label>
        <select name="language" defaultValue="zh-CN" className="rounded-lg bg-white/[0.06] border border-white/10 px-3 py-2 text-sm text-white">
          <option value="zh-CN">简体中文 (zh-CN)</option>
          <option value="en-US">English (en-US)</option>
        </select>
        <button type="submit" className="rounded-full border border-white/12 px-4 py-2 text-xs text-slate-200 ml-3 transition hover:bg-white/[0.06]">
          Save
        </button>
        {lastRef}
      </form>
    </section>
  );
}

// ── Appearance ──

export function AppearanceControls() {
  const [state, formAction] = useActionState<SettingsFormState, FormData>(saveThemeAction, { ok: true, message: "" });
  const lastRef = useActionFeedback(state);

  return (
    <section className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Appearance</h3>
      <form action={formAction} className="rounded-xl border border-white/10 p-4">
        <label className="block text-sm text-slate-300 mb-2">Theme / 主题</label>
        <select name="theme" defaultValue="system" className="rounded-lg bg-white/[0.06] border border-white/10 px-3 py-2 text-sm text-white">
          <option value="system">跟随系统</option>
          <option value="light">浅色</option>
          <option value="dark">深色</option>
        </select>
        <button type="submit" className="rounded-full border border-white/12 px-4 py-2 text-xs text-slate-200 ml-3 transition hover:bg-white/[0.06]">
          Save
        </button>
        {lastRef}
      </form>
    </section>
  );
}

// ── Notifications ──

export function NotificationsControls() {
  const [state, formAction] = useActionState<SettingsFormState, FormData>(saveNotificationToggleAction, { ok: true, message: "" });
  const lastRef = useActionFeedback(state);

  return (
    <section className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Notifications</h3>
      <form action={formAction} className="rounded-xl border border-white/10 p-4">
        <label className="flex items-center gap-3 text-sm text-slate-300">
          <input type="checkbox" defaultChecked={false} className="rounded" />
          Enable in-app notifications
        </label>
        <input type="hidden" name="key" value="inAppEnabled" />
        <input type="hidden" name="enabled" value="true" />
        <button type="submit" className="rounded-full border border-white/12 px-4 py-2 text-xs text-slate-200 mt-3 transition hover:bg-white/[0.06]">
          Save
        </button>
        {lastRef}
      </form>
    </section>
  );
}

// ── Data & Backup ──

export function DataBackupControls({ backupJson }: { backupJson: string }) {
  const importAdapter = async (_prev: SettingsFormState, fd: FormData) => importBackupAction(fd);
  const [state, formAction] = useActionState(importAdapter, { ok: true, message: "" });
  const cacheFormAdapter = async (_prev: SettingsFormState, _fd: FormData) => clearCacheAction();
  const [cacheState, cacheFormAction] = useActionState(cacheFormAdapter, { ok: true, message: "" });
  const importFeedback = useActionFeedback(state);
  const cacheFeedback = useActionFeedback(cacheState);

  return (
    <section className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Data & Backup</h3>
      <div className="rounded-xl border border-white/10 p-4 space-y-4">
        <div>
          <p className="text-sm text-slate-300 mb-2">Export settings</p>
          <button
            onClick={() => {
              const blob = new Blob([backupJson], { type: "application/json" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url; a.download = "nizigen-settings-backup.json";
              a.click(); URL.revokeObjectURL(url);
            }}
            className="rounded-full border border-white/12 px-4 py-2 text-xs text-slate-200 transition hover:bg-white/[0.06]"
          >
            Download JSON
          </button>
        </div>

        <div>
          <p className="text-sm text-slate-300 mb-2">Import settings</p>
          <form action={formAction}>
            <input type="file" name="backup" accept=".json" className="text-xs text-slate-300 mb-2 block" />
            <button type="submit" className="rounded-full border border-white/12 px-4 py-2 text-xs text-slate-200 transition hover:bg-white/[0.06]">Import</button>
            {importFeedback}
          </form>
        </div>

        <div>
          <p className="text-sm text-slate-300 mb-2">Clear cache</p>
          <form action={cacheFormAction}>
            <button type="submit" className="rounded-full border border-rose-300 bg-rose-50/70 px-4 py-2 text-xs text-rose-700 hover:bg-rose-100">
              Clear cache
            </button>
            {cacheFeedback}
          </form>
        </div>
      </div>
    </section>
  );
}

// ── Discover Sources ──

const modules = ["anime", "comic", "novel", "game", "goods"] as const;

export function DiscoverSourcesControls({
  vm,
  sourceSettings
}: {
  vm: SettingsVm;
  sourceSettings: DiscoverSourceSettings;
}) {
  const [feedback, setFeedback] = useState<Record<string, string>>({});

  return (
    <section className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Discover Sources</h3>
      {modules.map((mod) => {
        const config = sourceSettings[mod] ?? { priority: [], enabled: {} };
        return (
          <div key={mod} className="rounded-xl border border-white/10 p-4">
            <h4 className="text-sm font-medium text-white mb-1">{mod}</h4>
            <p className="text-xs text-slate-400 mb-3">Priority: {config.priority.join(" > ")}</p>
            {config.priority.map((source) => {
              const enabled = config.enabled[source] ?? true;
              return (
                <form
                  key={`${mod}-${source}`}
                  action={async (formData: FormData) => {
                    const result = await submitDiscoverSourceAction({ ok: true, message: "" }, formData);
                    setFeedback((prev) => ({ ...prev, [`${mod}-${source}`]: result.message }));
                  }}
                  className="flex items-center gap-3 mb-1"
                >
                  <input type="hidden" name="module" value={mod} />
                  <input type="hidden" name="source" value={source} />
                  <input type="hidden" name="mode" value={enabled ? "disable" : "enable"} />
                  <button type="submit" className="flex items-center gap-2 text-left">
                    <span className="text-sm text-slate-300 min-w-[80px]">{enabled ? "✓" : "✗"} {source}</span>
                    <span className="text-xs text-slate-500">{enabled ? "(disable)" : "(enable)"}</span>
                  </button>
                </form>
              );
            })}
            {config.priority.map((source) => (
              <form
                key={`pin-${mod}-${source}`}
                action={async (formData: FormData) => {
                  const result = await submitDiscoverSourceAction({ ok: true, message: "" }, formData);
                  setFeedback((prev) => ({ ...prev, [`pin-${mod}`]: result.message }));
                }}
                className="inline"
              >
                <input type="hidden" name="module" value={mod} />
                <input type="hidden" name="source" value={source} />
                <input type="hidden" name="mode" value="prefer" />
                <button type="submit" className="rounded-full border border-white/12 px-3 py-1 text-xs text-slate-300 ml-[104px] mt-1 transition hover:bg-white/[0.06]">
                  Pin top
                </button>
              </form>
            ))}
          </div>
        );
      })}
    </section>
  );
}

// ── Account & Security ──

export function AccountSecurityControls() {
  const [state, formAction] = useActionState<SettingsFormState, FormData>(saveAccountSecurityAction, { ok: true, message: "" });
  const lastRef = useActionFeedback(state);

  return (
    <section className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Account & Security</h3>
      <form action={formAction} className="rounded-xl border border-white/10 p-4">
        <p className="text-sm text-slate-300 mb-3">Session management</p>
        <input type="hidden" name="key" value="lastSessionReset" />
        <input type="hidden" name="value" value={new Date().toISOString()} />
        <button type="submit" className="rounded-full border border-white/12 px-4 py-2 text-xs text-slate-200 transition hover:bg-white/[0.06]">
          Reset other sessions
        </button>
        {lastRef}
      </form>
    </section>
  );
}

// ── Cloud Storage ──

export function CloudStorageControls({ vm }: { vm: SettingsVm }) {
  const [state, formAction] = useActionState<SettingsFormState, FormData>(submitCloudProviderAction, { ok: true, message: "" });
  const lastRef = useActionFeedback(state);
  const config = vm.cloudStorage;

  return (
    <section className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Cloud Storage</h3>
      <div className="rounded-xl border border-white/10 p-4 space-y-4">
        <div>
          <h4 className="text-sm font-medium text-white mb-1">Normal storage</h4>
          <p className="text-xs text-slate-400">Providers: {config.normalProviders.join(", ")}</p>
          <p className="text-xs text-slate-400">Default: {config.defaultNormalTarget ?? "-"}</p>
        </div>

        <form action={formAction}>
          <h4 className="text-sm font-medium text-white mb-2">NSFW storage lane</h4>
          <select name="provider" defaultValue={config.nsfwProvider ?? ""} className="rounded-lg bg-white/[0.06] border border-white/10 px-3 py-2 text-sm text-white">
            <option value="">未绑定</option>
            <option value="nsfw-dedicated">nsfw-dedicated</option>
          </select>
          <button type="submit" className="rounded-full border border-white/12 px-4 py-2 text-xs text-slate-200 ml-3 transition hover:bg-white/[0.06]">
            Save
          </button>
          {lastRef}
        </form>

        <p className="text-xs text-slate-500">Classification: {config.classificationPolicy}</p>
      </div>
    </section>
  );
}

// ── Shared feedback helper ──

function useActionFeedback(state: SettingsFormState) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (state.message) { setVisible(true); const t = setTimeout(() => setVisible(false), 4000); return () => clearTimeout(t); }
  }, [state.message]);

  if (!state.message || !visible) return null;
  return (
    <span className={`ml-2 text-xs ${state.ok ? "text-emerald-400" : "text-rose-400"}`}>
      {state.ok ? "✓" : "✗"} {state.message}
    </span>
  );
}
