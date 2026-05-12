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
  fetchProviderAccountsAction,
  startProviderAuthAction,
  pollProviderTokenAction,
  unlinkProviderAction,
  testProviderConnectionAction,
  type SettingsFormState,
  type ProviderAccountInfo
} from "@/app/settings/actions";

const btnPrimary = "rounded-xl bg-gradient-to-b from-white/[0.10] to-white/[0.04] border border-white/12 px-5 py-2 text-sm font-medium text-white shadow-[0_2px_8px_rgba(0,0,0,0.3)] transition-all hover:from-white/[0.14] hover:to-white/[0.06] hover:border-white/20 hover:shadow-[0_4px_16px_rgba(0,0,0,0.4)] active:scale-[0.97]";

const btnDanger = "rounded-xl border border-rose-500/30 bg-rose-500/[0.08] px-5 py-2 text-sm font-medium text-rose-300 shadow-[0_2px_8px_rgba(0,0,0,0.3)] transition-all hover:bg-rose-500/[0.14] hover:border-rose-500/50 hover:text-rose-200 active:scale-[0.97]";

const selectCls = "rounded-xl bg-[#0f1626] border border-white/15 px-4 py-2.5 text-sm text-slate-100 shadow-[inset_0_1px_3px_rgba(0,0,0,0.4)] focus:outline-none focus:border-white/30 focus:ring-1 focus:ring-white/10 transition-all appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2212%22%20height%3D%2212%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%2394a3b8%22%20stroke-width%3D%222%22%3E%3Cpath%20d%3D%22m6%209%206%206%206-6%22%2F%3E%3C%2Fsvg%3E')] bg-[length:12px] bg-[right_12px_center] bg-no-repeat pr-10";

const sectionCard = "rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 shadow-[0_4px_24px_rgba(0,0,0,0.2)] backdrop-blur-sm";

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
        <h3 className="text-lg font-semibold text-white">General</h3>
        <p className="text-sm text-slate-400 mt-1">通用偏好与基础行为设置</p>
      </div>
      <form action={formAction} className={sectionCard}>
        <label className="block text-sm font-medium text-slate-200 mb-3">Language / 语言</label>
        <div className="flex items-center gap-3">
          <select key={currentLang} name="language" defaultValue={currentLang} className={selectCls}>
            <option value="zh-CN">简体中文 (zh-CN)</option>
            <option value="en-US">English (en-US)</option>
          </select>
          <button type="submit" className={btnPrimary}>Save</button>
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
        <h3 className="text-lg font-semibold text-white">Appearance</h3>
        <p className="text-sm text-slate-400 mt-1">外观主题与布局密度</p>
      </div>
      <form action={formAction} className={sectionCard}>
        <label className="block text-sm font-medium text-slate-200 mb-3">Theme / 主题</label>
        <div className="flex items-center gap-3">
          <select key={currentTheme} name="theme" defaultValue={currentTheme} className={selectCls}>
            <option value="system">跟随系统</option>
            <option value="light">浅色</option>
            <option value="dark">深色</option>
          </select>
          <button type="submit" className={btnPrimary}>Save</button>
          {feedbackRef}
        </div>
      </form>
    </section>
  );
}

// ── Notifications ──

export function NotificationsControls({ vm }: { vm: SettingsVm }) {
  const currentEnabled = !!vm.notifications?.inAppEnabled;
  const [state, formAction] = useActionState<SettingsFormState, FormData>(saveNotificationToggleAction, { ok: true, message: "" });
  const [checked, setChecked] = useState(currentEnabled);
  const feedbackRef = useActionFeedback(state);

  return (
    <section className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold text-white">Notifications</h3>
        <p className="text-sm text-slate-400 mt-1">站内通知与免打扰设置</p>
      </div>
      <form action={formAction} className={sectionCard}>
        <label className="flex items-center gap-3 cursor-pointer">
          <div className="relative">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
            />
            <div className="h-6 w-11 rounded-full border border-white/15 bg-white/[0.06] transition-colors peer-checked:bg-emerald-500/40 peer-checked:border-emerald-500/50" />
            <div className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white/60 shadow-[0_1px_3px_rgba(0,0,0,0.3)] transition-transform peer-checked:translate-x-5 peer-checked:bg-white" />
          </div>
          <span className="text-sm font-medium text-slate-200">启用站内通知</span>
        </label>
        <input type="hidden" name="key" value="inAppEnabled" />
        <input type="hidden" name="enabled" value={String(checked)} />
        <div className="mt-4 flex items-center gap-3">
          <button type="submit" className={btnPrimary}>Save</button>
          {feedbackRef}
        </div>
      </form>
    </section>
  );
}

// ── Data & Backup ──

export function DataBackupControls({ backupJson: _unused }: { backupJson: string }) {
  const [exportMsg, setExportMsg] = useState<SettingsFormState | null>(null);
  const [importMsg, setImportMsg] = useState<SettingsFormState | null>(null);
  const cacheAdapter = async (_prev: SettingsFormState, _fd: FormData) => clearCacheAction();
  const [cacheState, cacheFormAction] = useActionState(cacheAdapter, { ok: true, message: "" });
  const cacheFeedback = useActionFeedback(cacheState);

  return (
    <section className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold text-white">Data & Backup</h3>
        <p className="text-sm text-slate-400 mt-1">从后端真实数据导入导出，非 localStorage</p>
      </div>

      <div className={sectionCard + " space-y-6"}>
        <div>
          <p className="text-sm font-medium text-slate-200 mb-1">导出设置</p>
          <p className="text-xs text-slate-500 mb-3">读取后端所有 settings 数据，生成 JSON 备份文件</p>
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
                setExportMsg({ ok: true, message: "Backup downloaded" });
              } catch (err) {
                setExportMsg({ ok: false, message: `Export failed: ${err}` });
              }
            }}
            className={btnPrimary}
          >
            Export from Backend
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
          <p className="text-xs text-slate-500 mb-3">上传备份 JSON，PATCH 所有 7 个分节到后端</p>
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
                  setImportMsg({ ok: false, message: `Import failed: ${err}` });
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
          <p className="text-sm font-medium text-slate-200 mb-1">清理缓存</p>
          <p className="text-xs text-slate-500 mb-3">清除本地 localStorage 中的 settings 缓存</p>
          <form action={cacheFormAction} className="flex items-center gap-3">
            <button type="submit" className={btnDanger}>Clear cache</button>
            <span className="text-xs text-slate-500">（仅本地缓存，不影响后端数据）</span>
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
  const [feedback, setFeedback] = useState<Record<string, { ok: boolean; msg: string }>>({});

  return (
    <section className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold text-white">Discover Sources</h3>
        <p className="text-sm text-slate-400 mt-1">发现页数据源优先级与可用性</p>
      </div>
      <div className="space-y-3">
        {modules.map((mod) => {
          const config = sourceSettings[mod] ?? { priority: [], enabled: {} };
          return (
            <div key={mod} className={sectionCard}>
              <h4 className="text-sm font-semibold text-white mb-1 capitalize">{mod}</h4>
              <p className="text-xs text-slate-500 mb-4">
                Priority: {config.priority.map((s) => (
                  <span key={s} className="inline-flex items-center rounded-full bg-white/[0.04] border border-white/[0.06] px-2 py-0.5 text-xs text-slate-300 mr-1">{s}</span>
                ))}
              </p>
              <div className="flex flex-wrap gap-2">
                {config.priority.map((source) => {
                  const enabled = config.enabled[source] ?? true;
                  const key = `${mod}-${source}`;
                  const f = feedback[key];
                  return (
                    <div key={key} className="flex items-center gap-1.5">
                      <form
                        action={async (formData: FormData) => {
                          const result = await submitDiscoverSourceAction({ ok: true, message: "" }, formData);
                          setFeedback((prev) => ({ ...prev, [key]: { ok: result.ok, msg: result.message } }));
                        }}
                      >
                        <input type="hidden" name="module" value={mod} />
                        <input type="hidden" name="source" value={source} />
                        <input type="hidden" name="mode" value={enabled ? "disable" : "enable"} />
                        <button type="submit" className={`rounded-xl px-4 py-2 text-xs font-medium transition-all border ${
                          enabled
                            ? "border-emerald-500/20 bg-emerald-500/[0.08] text-emerald-300 hover:bg-emerald-500/[0.14] hover:border-emerald-500/40"
                            : "border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/[0.06] hover:text-slate-200"
                        }`}>
                          {enabled ? "✓" : "✗"} {source}
                        </button>
                      </form>
                      <form
                        action={async (formData: FormData) => {
                          const result = await submitDiscoverSourceAction({ ok: true, message: "" }, formData);
                          setFeedback((prev) => ({ ...prev, [key]: { ok: result.ok, msg: result.message } }));
                        }}
                      >
                        <input type="hidden" name="module" value={mod} />
                        <input type="hidden" name="source" value={source} />
                        <input type="hidden" name="mode" value="prefer" />
                        <button type="submit" className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2 py-1 text-[10px] text-slate-500 transition hover:text-slate-300 hover:border-white/15 hover:bg-white/[0.05]">
                          Pin ↑
                        </button>
                      </form>
                      {f && (
                        <span className={`text-[10px] ${f.ok ? "text-emerald-400" : "text-rose-400"}`}>
                          {f.ok ? "✓" : "✗"}
                        </span>
                      )}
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
        <h3 className="text-lg font-semibold text-white">Account & Security</h3>
        <p className="text-sm text-slate-400 mt-1">会话与设备安全管理</p>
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
  const [defaultNormal, setDefaultNormal] = useState<"quark" | "baidu">(
    (config.normalProviders.includes("quark") ? "quark" : "baidu") as "quark" | "baidu"
  );
  const [nsfwProvider, setNsfwProvider] = useState(config.nsfwProvider ?? "");

  // Baidu OAuth state
  const [accounts, setAccounts] = useState<ProviderAccountInfo[]>([]);
  const [authStep, setAuthStep] = useState<"idle" | "qr" | "polling" | "done" | "error">("idle");
  const [authData, setAuthData] = useState<{ deviceCode: string; userCode: string; qrcodeUrl: string; verificationUrl: string; expiresIn: number } | null>(null);
  const [authMsg, setAuthMsg] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchProviderAccountsAction().then((res) => {
      if (!cancelled && res.ok) setAccounts(res.data);
      if (!cancelled) setLoading(false);
    }).catch(() => { if (!cancelled) setLoading(false); });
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

  return (
    <section className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold text-white">Cloud Storage</h3>
        <p className="text-sm text-slate-400 mt-1">云存储账号绑定</p>
      </div>

      <div className={sectionCard + " space-y-5"}>

        {/* Baidu account section */}
        <div>
          <h4 className="text-sm font-medium text-white mb-3">百度网盘</h4>

          {loading ? (
            <p className="text-xs text-slate-500">Loading...</p>
          ) : baiduAccount && baiduAccount.isActive ? (
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.04] p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 text-lg font-bold">
                  {baiduAccount.userName?.charAt(0) ?? "B"}
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-200">{baiduAccount.userName ?? "百度网盘"}</p>
                  <p className="text-xs text-emerald-400">Connected</p>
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
                    if (res.ok && res.data.connected) setAuthMsg("Connected: " + (res.data.userName ?? ""));
                    else setAuthMsg("Connection failed — token may be expired");
                    setTimeout(() => setAuthMsg(""), 4000);
                    const accs = await fetchProviderAccountsAction();
                    if (accs.ok) setAccounts(accs.data);
                  }}
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/[0.08]"
                >
                  Test Connection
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
                  Unbind
                </button>
              </div>
              {baiduAccount.tokenExpired && (
                <p className="text-xs text-amber-400">Token expired. Re-authorize to continue.</p>
              )}
              {authMsg && <p className="text-xs text-slate-400">{authMsg}</p>}
            </div>
          ) : authStep === "idle" ? (
            <div>
              <p className="text-xs text-slate-500 mb-3">Bind your Baidu Netdisk account for cloud uploads</p>
              <button
                onClick={async () => {
                  setLoading(true);
                  try {
                    const res = await startProviderAuthAction();
                    if (res.ok) {
                      setAuthData(res.data);
                      setAuthStep("qr");
                      setAuthMsg("Scan the QR code with Baidu App, or visit: " + res.data.verificationUrl);
                    } else {
                      setAuthStep("error");
                      setAuthMsg("Failed: " + res.message);
                    }
                  } catch (err) {
                    setAuthStep("error");
                    setAuthMsg("Failed: " + (err instanceof Error ? err.message : "Unknown"));
                  }
                  setLoading(false);
                }}
                disabled={loading}
                className={btnPrimary}
              >
                {loading ? "Connecting..." : "Bind Baidu Netdisk"}
              </button>
              {authMsg && <p className="text-xs text-slate-400 mt-2">{authMsg}</p>}
            </div>
          ) : authStep === "qr" && authData ? (
            <div className="space-y-3">
              <img src={authData.qrcodeUrl} alt="Scan to authorize" className="w-48 h-48 rounded-xl border border-white/10 mx-auto" />
              <p className="text-xs text-slate-400 text-center">
                Scan with Baidu App, or enter code: <span className="text-slate-200 font-mono">{authData.userCode}</span>
              </p>
              <p className="text-xs text-slate-500 text-center">Expires in {Math.floor(authData.expiresIn / 60)} min</p>
              <button
                onClick={async () => {
                  setAuthStep("polling");
                  const poll = async () => {
                    try {
                      const res = await pollProviderTokenAction(authData.deviceCode);
                      if (res.ok) {
                        if (res.data.status === "success") {
                          setAuthStep("done");
                          setAuthMsg("Bound successfully!");
                          const accs = await fetchProviderAccountsAction();
                          if (accs.ok) setAccounts(accs.data);
                          return;
                        }
                        if (res.data.status === "expired") {
                          setAuthStep("error");
                          setAuthMsg("QR code expired. Try again.");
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
                Check status
              </button>
              <button
                onClick={() => { setAuthStep("idle"); setAuthData(null); setAuthMsg(""); }}
                className="text-xs text-slate-500 hover:text-slate-300"
              >
                Cancel
              </button>
              {authMsg && <p className="text-xs text-slate-400 text-center">{authMsg}</p>}
            </div>
          ) : authStep === "polling" ? (
            <div className="text-center py-6 space-y-2">
              <div className="inline-block h-8 w-8 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin" />
              <p className="text-xs text-slate-400">Waiting for scan on phone...</p>
            </div>
          ) : (
            <div>
              <p className="text-xs text-rose-400 mb-2">{authMsg}</p>
              <button onClick={() => { setAuthStep("idle"); setAuthMsg(""); }} className="btn-secondary px-3 py-1.5 text-xs">
                Try again
              </button>
            </div>
          )}
        </div>

        <hr className="border-white/[0.06]" />

        {/* Upload lane config */}
        <div>
          <h4 className="text-sm font-medium text-white mb-3">Upload lane settings</h4>
          <div className="flex flex-wrap gap-3 mb-4">
            <span className="text-xs text-slate-500 w-full">Default normal target provider:</span>
            {(["quark", "baidu"] as const).map((p) => (
              <label key={p} className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm cursor-pointer transition-all ${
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
                <span className="capitalize">{p}</span>
              </label>
            ))}
          </div>

          <div className="flex items-center gap-3 flex-wrap mb-4">
            <span className="text-xs text-slate-500">NSFW lane provider:</span>
            <select
              value={nsfwProvider}
              onChange={(e) => setNsfwProvider(e.target.value)}
              className={selectCls}
            >
              <option value="">未绑定</option>
              <option value="nsfw-dedicated">nsfw-dedicated</option>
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
            <button type="submit" className={btnPrimary}>Save Lane Config</button>
          </form>
        </div>

        <p className="text-[11px] text-slate-500">
          Classification: {config.classificationPolicy} &middot; Lane: normal={defaultNormal} / nsfw={nsfwProvider || "none"}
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
