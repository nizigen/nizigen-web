# Settings UI Real-Data Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild Settings from mixed query-link + server-action writes into a unified two-pane configuration center with real backend persistence across all 7 categories.

**Architecture:** Four sequential phases (S1-S4). Phase S1 implements desktop two-pane layout with sidebar context. Phase S2 converts all query-action writes to server actions. Phase S3 adds real controls for language/theme/missing categories. Phase S4 adds E2E persistence tests.

**Tech Stack:** Next.js App Router, React Server Components, Server Actions, localStorage (migration bridge), NestJS backend (existing), Playwright (E2E)

---

## File Map

### Backend
| File | Action | Purpose |
|------|--------|---------|
| `backend/src/modules/settings/controllers/settings.controller.ts` | Modify | Change `@Patch("section")` to `@Patch()` so route resolves to `/api/v1/settings` (section is in body, per spec) |
| `backend/src/modules/settings/settings.module.ts` | No change | Already configured |
| `backend/src/modules/settings/services/settings.service.ts` | No change | Section-level merge already implemented |
| `backend/src/modules/settings/dto/update-settings.dto.ts` | No change | Already correct |

### Frontend API
| File | Action | Purpose |
|------|--------|---------|
| `src/modules/settings/api/settings-api.ts` | Modify | Update PATCH URL to `/api/v1/settings` from `/api/v1/settings/section` (section is body field, not path param) |

### Frontend Service
| File | Action | Purpose |
|------|--------|---------|
| `src/modules/settings/services/settings-service.ts` | Modify | Add local→remote migration, language/theme storage, remove query-action dispatch |

### Frontend Pages
| File | Action | Purpose |
|------|--------|---------|
| `src/app/settings/page.tsx` | Modify | Two-pane layout, remove PageHeader, convert query-actions to server actions |
| `src/app/settings/actions.ts` | Modify | Expand server actions to cover all 7 categories |
| `src/app/settings/SettingsWriteForms.tsx` | Modify | Add language/theme selectors, notification toggle, session control |

### New Files
| File | Action | Purpose |
|------|--------|---------|
| `src/components/settings/SettingsLayout.tsx` | Create | Two-pane desktop layout with left category nav |
| `src/components/settings/SettingsSectionPanel.tsx` | Create | Active section detail panel |
| `src/components/settings/SectionControls.tsx` | Create | Per-section control components |

### Tests
| File | Action | Purpose |
|------|--------|---------|
| `tests/e2e/phase6-settings-persistence.spec.ts` | Create | E2E persistence tests for all 7 categories |
| `tests/unit/settings-service.test.ts` | Create | Unit tests for migration and localStorage→remote merge |

---

## Phase S1: Structure and Shell Cleanup

### Task S1.1: Create Two-Pane Settings Layout

**Files:**
- Create: `src/components/settings/SettingsLayout.tsx`
- Modify: `src/app/settings/page.tsx`

- [ ] **Step 1: Write layout component with category nav**

```typescript
"use client";

import { useState } from "react";

export type SettingsTab = "general" | "appearance" | "notifications" | "dataBackup" | "discoverSources" | "accountSecurity" | "cloudStorage";

const tabs: Array<{ key: SettingsTab; label: string; summary: string }> = [
  { key: "general", label: "General", summary: "通用偏好与基础行为" },
  { key: "appearance", label: "Appearance", summary: "外观与布局密度" },
  { key: "notifications", label: "Notifications", summary: "站内通知与免打扰" },
  { key: "dataBackup", label: "Data & Backup", summary: "导入导出与缓存清理" },
  { key: "discoverSources", label: "Discover Sources", summary: "来源优先级与可用性" },
  { key: "accountSecurity", label: "Account & Security", summary: "会话与设备管理" },
  { key: "cloudStorage", label: "Cloud Storage", summary: "普通/NSFW 存储车道" }
];

export function SettingsLayout({ children }: { children: (activeTab: SettingsTab) => React.ReactNode }) {
  const [active, setActive] = useState<SettingsTab>("general");

  return (
    <div className="flex gap-0 min-h-[calc(100vh-8rem)]">
      <nav className="w-64 shrink-0 border-r border-white/10 pr-4">
        <h2 className="text-lg font-semibold text-white px-2 py-3">设置</h2>
        <ul className="space-y-1">
          {tabs.map((tab) => (
            <li key={tab.key}>
              <button
                onClick={() => setActive(tab.key)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition ${
                  active === tab.key
                    ? "bg-white/[0.08] text-white font-medium"
                    : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
                }`}
              >
                <span className="block">{tab.label}</span>
                <span className="block text-xs text-slate-500 mt-0.5">{tab.summary}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <main className="flex-1 pl-8 pt-3">
        {children(active)}
      </main>
    </div>
  );
}
```

- [ ] **Step 2: Update settings page to use layout**

In `src/app/settings/page.tsx`, replace the outer `div.space-y-5` with:

```typescript
export default async function SettingsPage({ searchParams }: { searchParams: SearchParams }) {
  // ... keep existing data loading ...

  return (
    <SettingsLayout>
      {(activeTab) => (
        <SettingsSectionPanel
          activeTab={activeTab}
          vm={vm}
          sourceSettings={sourceSettings}
          backupJson={backupJson}
          health={pageVm.health}
          metrics={pageVm.metrics}
        />
      )}
    </SettingsLayout>
  );
}
```

- [ ] **Step 3: Remove PageHeader**

Delete `<PageHeader title="设置" subtitle="系统配置中心（7 分类）" />` — the layout's nav heading replaces it.

- [ ] **Step 3: Create stub `SectionControls.tsx` and `SettingsSectionPanel` to unblock typecheck**

Before running typecheck, create minimal stubs so all imports resolve:

```typescript
// src/components/settings/SectionControls.tsx (STUB — completed in Task S3.1)
export function GeneralControls() { return <p className="text-slate-400">General — coming soon</p>; }
export function AppearanceControls() { return <p className="text-slate-400">Appearance — coming soon</p>; }
export function NotificationsControls() { return <p className="text-slate-400">Notifications — coming soon</p>; }
export function DataBackupControls(_p: Record<string, unknown>) { return <p className="text-slate-400">Data & Backup — coming soon</p>; }
export function DiscoverSourcesControls(_p: Record<string, unknown>) { return <p className="text-slate-400">Discover Sources — coming soon</p>; }
export function AccountSecurityControls() { return <p className="text-slate-400">Account & Security — coming soon</p>; }
export function CloudStorageControls(_p: Record<string, unknown>) { return <p className="text-slate-400">Cloud Storage — coming soon</p>; }

// src/components/settings/SettingsSectionPanel.tsx (STUB — completed in Task S1.2)
// This is intentionally a stub without SectionControls imports.
// The real implementation in S1.2 will wire activeTab to the stub controls.
export function SettingsSectionPanel(props: Record<string, unknown>) {
  return <p className="text-slate-400">选择一个分类</p>;
}
```

- [ ] **Step 4: Run typecheck and commit**

```bash
npx tsc --noEmit
git add src/components/settings/SettingsLayout.tsx src/components/settings/SettingsSectionPanel.tsx src/components/settings/SectionControls.tsx src/app/settings/page.tsx
git commit -m "feat: add two-pane settings layout with category navigation and stubs"
```

### Task S1.2: Create Settings Section Panel

**Files:**
- Create: `src/components/settings/SettingsSectionPanel.tsx`

- [ ] **Step 1: Write panel that renders active section content**

```typescript
import type { SettingsTab } from "@/components/settings/SettingsLayout";
import type { SettingsVm, DiscoverSourceSettings, SettingsHealthVm, SettingsMetricsVm } from "@/modules/settings/services/settings-service";
import { GeneralControls } from "./SectionControls";
import { AppearanceControls } from "./SectionControls";
import { NotificationsControls } from "./SectionControls";
import { DataBackupControls } from "./SectionControls";
import { DiscoverSourcesControls } from "./SectionControls";
import { AccountSecurityControls } from "./SectionControls";
import { CloudStorageControls } from "./SectionControls";

export function SettingsSectionPanel({
  activeTab, vm, sourceSettings, backupJson, health, metrics
}: {
  activeTab: SettingsTab;
  vm: SettingsVm;
  sourceSettings: DiscoverSourceSettings;
  backupJson: string;
  health: SettingsHealthVm | null;
  metrics: SettingsMetricsVm | null;
}) {
  switch (activeTab) {
    case "general": return <GeneralControls />;
    case "appearance": return <AppearanceControls />;
    case "notifications": return <NotificationsControls />;
    case "dataBackup": return <DataBackupControls backupJson={backupJson} />;
    case "discoverSources": return <DiscoverSourcesControls vm={vm} sourceSettings={sourceSettings} />;
    case "accountSecurity": return <AccountSecurityControls />;
    case "cloudStorage": return <CloudStorageControls vm={vm} />;
    default: return <p className="text-slate-400">选择一个分类</p>;
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/settings/SettingsSectionPanel.tsx
git commit -m "feat: add settings section panel with tab routing"
```

---

## Phase S2: Write Model Unification

### Task S2.1: Remove Query-Action Mutation Paths

**Files:**
- Modify: `src/app/settings/page.tsx`
- Modify: `src/modules/settings/services/settings-service.ts`

- [ ] **Step 1: Delete `runSettingsWriteAction`**

In `settings-service.ts`, remove the `runSettingsWriteAction` function (lines 417-465). All writes now go through server actions.

- [ ] **Step 2: Remove query-action links from page**

Remove `SearchParams` type that includes action params (`disable-source`, `enable-source`, `prefer-source`, `backup-import-demo`, `backup-clear-cache`, `set-nsfw-provider`). Remove the `runSettingsWriteAction(...)` call and `actionMessage` rendering.

- [ ] **Step 3: Remove all `<Link href="/settings?action=...">` tags**

Delete all query-action links from `page.tsx` (lines 68-140). These will be replaced by form-based controls in Phase S3.

- [ ] **Step 4: Run typecheck and commit**

```bash
cd /c/GitHub/nizigen-web && npx tsc --noEmit
git add src/app/settings/page.tsx src/modules/settings/services/settings-service.ts
git commit -m "refactor: remove all query-action mutation paths from settings"
```

### Task S2.2: Expand Server Actions

**Files:**
- Modify: `src/app/settings/actions.ts`

- [ ] **Step 1: Add server actions for all categories**

Extend `src/app/settings/actions.ts`:

```typescript
"use server";

import { revalidatePath } from "next/cache";
import { patchSettingsSection, fetchSettingsPayload } from "@/modules/settings/api/settings-api";

// Helper: read current section, merge changes, PATCH full section payload
// Per spec Section 6: full replacement, not deep merge. Client sends complete section state.
async function patchSectionField<T extends Record<string, unknown>>(
  section: string,
  merge: (current: Record<string, unknown>) => T
) {
  const full = await fetchSettingsPayload();
  const current = (full[section as keyof typeof full] ?? {}) as Record<string, unknown>;
  const next = merge(current);
  await patchSettingsSection({ section: section as never, payload: next as Record<string, unknown> });
  revalidatePath("/settings");
}

// Language
export async function saveLanguage(language: string) {
  await patchSectionField("general", (c) => ({ ...c, language }));
  return { ok: true };
}

// Theme
export async function saveTheme(theme: string) {
  await patchSectionField("appearance", (c) => ({ ...c, theme }));
  return { ok: true };
}

// Notifications toggle
export async function saveNotificationToggle(key: string, enabled: boolean) {
  await patchSectionField("notifications", (c) => ({ ...c, [key]: enabled }));
  return { ok: true };
}

// Discover sources
export async function saveDiscoverSourceEnabled(module: string, source: string, enabled: boolean) {
  await patchSectionField("discoverSources", (current) => {
    const m = (current[module] ?? { priority: [], enabled: {} }) as Record<string, unknown>;
    const e = (m.enabled ?? {}) as Record<string, boolean>;
    return { ...current, [module]: { ...m, enabled: { ...e, [source]: enabled } } };
  });
  revalidatePath("/settings");
  return { ok: true };
}

export async function saveDiscoverSourcePriority(module: string, priority: string[]) {
  await patchSectionField("discoverSources", (current) => {
    const m = (current[module] ?? { priority: [], enabled: {} }) as Record<string, unknown>;
    return { ...current, [module]: { ...m, priority } };
  });
  revalidatePath("/settings");
  return { ok: true };
}

// Cloud storage
export async function saveCloudStorageConfig(config: Record<string, unknown>) {
  await patchSectionField("cloudStorage", () => config);
  return { ok: true };
}

export async function saveAccountSecuritySection(update: Record<string, unknown>) {
  await patchSectionField("accountSecurity", (c) => ({ ...c, ...update }));
  return { ok: true };
}

// Data backup
export async function clearCacheAction() {
  const { clearSettingsCache } = await import("@/modules/settings/services/settings-service");
  clearSettingsCache();
  revalidatePath("/settings");
  return { ok: true };
}

export async function importBackupAction(formData: FormData) {
  const file = formData.get("backup") as File | null;
  if (!file) return { ok: false, summary: { created: 0, updated: 0, skipped: 0 } };
  const raw = await file.text();
  const { importSettingsBackupJson, getDiscoverSourceSettings, getCloudStorageConfig } = await import("@/modules/settings/services/settings-service");
  const summary = importSettingsBackupJson(raw);
  await Promise.all([
    patchSectionField("discoverSources", () => getDiscoverSourceSettings() as unknown as Record<string, unknown>),
    patchSectionField("cloudStorage", () => getCloudStorageConfig() as unknown as Record<string, unknown>)
  ]);
  revalidatePath("/settings");
  return { ok: true, summary };
}
```

- [ ] **Step 2: Update API PATCH URL**

In `src/modules/settings/api/settings-api.ts`, update line 47:
```typescript
// Before: "/api/v1/settings/section"
// After: "/api/v1/settings"  (section is a body field, per spec Section 6)
export async function patchSettingsSection(payload: SettingsPatchSectionPayload): Promise<SettingsApiPayload> {
  return apiRequest<SettingsApiPayload>("/api/v1/settings", {
    method: "PATCH",
    body: payload
  });
}
```

- [ ] **Step 3: Run typecheck and commit**

```bash
cd /c/GitHub/nizigen-web && npx tsc --noEmit
git add src/app/settings/actions.ts src/modules/settings/api/settings-api.ts
git commit -m "feat: expand settings server actions for all 7 categories, fix PATCH URL"
```

---

## Phase S3: Missing Controls Completion

### Task S3.1: General — Language Selector

**Files:**
- Create/Modify: `src/components/settings/SectionControls.tsx`

- [ ] **Step 1: Write GeneralControls with language selector**

```typescript
"use client";
import { useState } from "react";
import { saveLanguage } from "@/app/settings/actions";

export function GeneralControls() {
  const [lang, setLang] = useState("zh-CN");
  const [state, setState] = useState<"idle" | "saving" | "save_success" | "save_error">("idle");

  return (
    <section className="space-y-4">
      <h3 className="text-lg font-semibold text-white">General</h3>
      <div className="rounded-xl border border-white/10 p-4">
        <label className="block text-sm text-slate-300 mb-2">语言 / Language</label>
        <select
          value={lang}
          onChange={(e) => setLang(e.target.value)}
          className="rounded-lg bg-white/[0.06] border border-white/10 px-3 py-2 text-sm text-white"
        >
          <option value="zh-CN">简体中文 (zh-CN)</option>
          <option value="en-US">English (en-US)</option>
        </select>
        <button
          onClick={async () => {
            setState("saving");
            try { await saveLanguage(lang); setState("save_success"); }
            catch { setState("save_error"); }
          }}
          className="btn-secondary ml-3 px-3 py-2 text-xs"
        >
          保存
        </button>
        {state === "save_success" && <span className="text-xs text-emerald-400 ml-2">已保存</span>}
        {state === "save_error" && <span className="text-xs text-rose-400 ml-2">保存失败</span>}
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Write AppearanceControls with theme selector**

```typescript
export function AppearanceControls() {
  const [theme, setTheme] = useState("system");
  const [state, setState] = useState<"idle" | "saving" | "save_success" | "save_error">("idle");

  return (
    <section className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Appearance</h3>
      <div className="rounded-xl border border-white/10 p-4">
        <label className="block text-sm text-slate-300 mb-2">主题 / Theme</label>
        <select
          value={theme}
          onChange={(e) => setTheme(e.target.value)}
          className="rounded-lg bg-white/[0.06] border border-white/10 px-3 py-2 text-sm text-white"
        >
          <option value="system">跟随系统</option>
          <option value="light">浅色</option>
          <option value="dark">深色</option>
        </select>
        <button
          onClick={async () => {
            setState("saving");
            try { await saveTheme(theme); setState("save_success"); }
            catch { setState("save_error"); }
          }}
          className="btn-secondary ml-3 px-3 py-2 text-xs"
        >
          保存
        </button>
        {state === "save_success" && <span className="text-xs text-emerald-400 ml-2">已保存</span>}
        {state === "save_error" && <span className="text-xs text-rose-400 ml-2">保存失败</span>}
      </div>
    </section>
  );
}
```

- [ ] **Step 3: Write NotificationsControls with real toggle**

```typescript
export function NotificationsControls() {
  const [enabled, setEnabled] = useState(false);
  const [state, setState] = useState<"idle" | "saving" | "save_success" | "save_error">("idle");

  return (
    <section className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Notifications</h3>
      <div className="rounded-xl border border-white/10 p-4">
        <label className="flex items-center gap-3 text-sm text-slate-300">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="rounded"
          />
          启用站内通知
        </label>
        <button
          onClick={async () => {
            setState("saving");
            try { await saveNotificationToggle("inAppEnabled", enabled); setState("save_success"); }
            catch { setState("save_error"); }
          }}
          className="btn-secondary mt-3 px-3 py-2 text-xs"
        >
          保存
        </button>
        {state === "save_success" && <span className="text-xs text-emerald-400 ml-2">已保存</span>}
        {state === "save_error" && <span className="text-xs text-rose-400 ml-2">保存失败</span>}
      </div>
    </section>
  );
}
```

- [ ] **Step 4: Write AccountSecurityControls with session management control**

```typescript
export function AccountSecurityControls() {
  const [state, setState] = useState<"idle" | "saving" | "save_success" | "save_error">("idle");

  return (
    <section className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Account & Security</h3>
      <div className="rounded-xl border border-white/10 p-4">
        <p className="text-sm text-slate-300 mb-3">会话管理</p>
        <button
          onClick={async () => {
            setState("saving");
            try {
              await saveAccountSecuritySection({ lastSessionReset: new Date().toISOString() });
              setState("save_success");
            } catch { setState("save_error"); }
          }}
          className="btn-secondary px-3 py-2 text-xs"
        >
          重置其他会话
        </button>
        {state === "save_success" && <span className="text-xs text-emerald-400 ml-2">已重置</span>}
        {state === "save_error" && <span className="text-xs text-rose-400 ml-2">操作失败</span>}
      </div>
    </section>
  );
}
```

- [ ] **Step 5: Write DiscoverSourcesControls**

```typescript
"use client";
import { useState } from "react";
import { saveDiscoverSourceEnabled, saveDiscoverSourcePriority } from "@/app/settings/actions";

const modules = ["anime", "comic", "novel", "game", "goods"] as const;

export function DiscoverSourcesControls({
  vm, sourceSettings
}: {
  vm: SettingsVm;
  sourceSettings: DiscoverSourceSettings;
}) {
  return (
    <section className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Discover Sources</h3>
      {modules.map((mod) => {
        const config = sourceSettings[mod];
        return (
          <div key={mod} className="rounded-xl border border-white/10 p-4">
            <h4 className="text-sm font-medium text-white mb-2">{mod}</h4>
            <p className="text-xs text-slate-400 mb-2">优先级: {config.priority.join(" > ")}</p>
            {config.priority.map((source) => (
              <div key={`${mod}-${source}`} className="flex items-center gap-3 mb-1">
                <input
                  type="checkbox"
                  checked={config.enabled[source] ?? true}
                  onChange={async (e) => {
                    await saveDiscoverSourceEnabled(mod, source, e.target.checked);
                  }}
                  className="rounded"
                />
                <span className="text-sm text-slate-300">{source}</span>
                <button
                  onClick={async () => {
                    const newPriority = [source, ...config.priority.filter((s) => s !== source)];
                    await saveDiscoverSourcePriority(mod, newPriority);
                  }}
                  className="btn-secondary px-2 py-0.5 text-xs"
                >
                  置顶
                </button>
              </div>
            ))}
          </div>
        );
      })}
    </section>
  );
}
```

- [ ] **Step 6: Write DataBackupControls**

```typescript
"use client";
import { useState } from "react";
import { clearCacheAction, importBackupAction } from "@/app/settings/actions";

export function DataBackupControls({ backupJson }: { backupJson: string }) {
  const [state, setState] = useState<"idle" | "in_progress" | "success" | "error">("idle");

  return (
    <section className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Data & Backup</h3>

      <div className="rounded-xl border border-white/10 p-4 space-y-3">
        <div>
          <p className="text-sm text-slate-300 mb-2">导出设置</p>
          <button
            onClick={() => {
              const blob = new Blob([backupJson], { type: "application/json" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url; a.download = "nizigen-settings-backup.json";
              a.click(); URL.revokeObjectURL(url);
            }}
            className="btn-secondary px-3 py-2 text-xs"
          >
            下载 JSON
          </button>
        </div>

        <div>
          <p className="text-sm text-slate-300 mb-2">导入设置</p>
          <form action={async (formData) => {
            setState("in_progress");
            try { const r = await importBackupAction(formData); setState(r.ok ? "success" : "error"); }
            catch { setState("error"); }
          }}>
            <input type="file" name="backup" accept=".json" className="text-xs text-slate-300 mb-2" />
            <button type="submit" className="btn-secondary px-3 py-1 text-xs">导入</button>
          </form>
          {state === "success" && <p className="text-xs text-emerald-400 mt-1">导入成功</p>}
          {state === "error" && <p className="text-xs text-rose-400 mt-1">导入失败</p>}
        </div>

        <div>
          <p className="text-sm text-slate-300 mb-2">清理缓存</p>
          <button
            onClick={async () => {
              setState("in_progress");
              try { await clearCacheAction(); setState("success"); }
              catch { setState("error"); }
            }}
            className="rounded-full border border-rose-300 bg-rose-50/70 px-3 py-1 text-xs text-rose-700 hover:bg-rose-100"
          >
            清理缓存
          </button>
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 7: Write CloudStorageControls**

```typescript
"use client";
import { useState } from "react";
import { saveCloudStorageConfig } from "@/app/settings/actions";

export function CloudStorageControls({ vm }: { vm: SettingsVm }) {
  const [nsfwProvider, setNsfwProvider] = useState(vm.cloudStorage.nsfwProvider ?? "");
  const [state, setState] = useState<"idle" | "saving" | "save_success" | "save_error">("idle");

  const config = vm.cloudStorage;

  return (
    <section className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Cloud Storage</h3>

      <div className="rounded-xl border border-white/10 p-4 space-y-4">
        <div>
          <h4 className="text-sm font-medium text-white mb-1">普通存储</h4>
          <p className="text-xs text-slate-400">提供者: {config.normalProviders.join(", ")}</p>
          <p className="text-xs text-slate-400">默认: {config.defaultNormalTarget ?? "-"}</p>
        </div>

        <div>
          <h4 className="text-sm font-medium text-white mb-2">NSFW 存储车道</h4>
          <select
            value={nsfwProvider}
            onChange={(e) => setNsfwProvider(e.target.value)}
            className="rounded-lg bg-white/[0.06] border border-white/10 px-3 py-2 text-sm text-white"
          >
            <option value="">未绑定</option>
            <option value="nsfw-dedicated">nsfw-dedicated</option>
          </select>
          <button
            onClick={async () => {
              setState("saving");
              try {
                await saveCloudStorageConfig({
                  ...config,
                  nsfwProvider: nsfwProvider || undefined,
                  defaultNsfwTarget: nsfwProvider || undefined
                } as unknown as Record<string, unknown>);
                setState("save_success");
              } catch { setState("save_error"); }
            }}
            className="btn-secondary ml-3 px-3 py-2 text-xs"
          >
            保存
          </button>
          {state === "save_success" && <span className="text-xs text-emerald-400 ml-2">已保存</span>}
          {state === "save_error" && <span className="text-xs text-rose-400 ml-2">保存失败</span>}
        </div>

        <p className="text-xs text-slate-500">分类策略: {config.classificationPolicy}</p>
      </div>
    </section>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add src/components/settings/SectionControls.tsx
git commit -m "feat: add language, theme, notification, and session controls with section-level save"
```

### Task S3.2: Local-to-Remote Migration Logic

**Files:**
- Modify: `src/modules/settings/services/settings-service.ts`

- [ ] **Step 1: Add migration function**

```typescript
const MIGRATED_KEY = "settings.migrated.v1";

export async function migrateLocalToRemote(): Promise<void> {
  if (!shouldUseBackendMainPath()) return;
  try {
    const alreadyMigrated = getLocalValue<boolean>(MIGRATED_KEY, false);
    if (alreadyMigrated) return;

    const localDiscover = getDiscoverSourceSettings();
    const localCloud = getCloudStorageConfig();

    await patchSettingsSection({ section: "discoverSources", payload: localDiscover as Record<string, unknown> });
    await patchSettingsSection({ section: "cloudStorage", payload: localCloud as unknown as Record<string, unknown> });

    setLocalValue(MIGRATED_KEY, true);
  } catch {
    // Migration failed — will retry on next load
  }
}
```

- [ ] **Step 2: Call migration from SettingsLayout on mount**

Since `migrateLocalToRemote()` accesses `localStorage`, it must run in a client component. In `src/components/settings/SettingsLayout.tsx`, add a `useEffect` on mount:

```typescript
import { useEffect } from "react";

// Inside SettingsLayout component:
useEffect(() => {
  import("@/modules/settings/services/settings-service").then(
    ({ migrateLocalToRemote }) => migrateLocalToRemote()
  );
}, []);
```

- [ ] **Step 3: Update write paths to go via server actions first, localStorage as cache**

After any server action succeeds, update localStorage as a read cache. This ensures page refresh doesn't trigger re-migration.

- [ ] **Step 4: Commit**

```bash
git add src/modules/settings/services/settings-service.ts
git commit -m "feat: add local-to-remote settings migration on first backend connection"
```

---

## Phase S4: Test and Hardening

### Task S4.1: E2E Persistence Tests

**Files:**
- Create: `tests/e2e/phase6-settings-persistence.spec.ts`

- [ ] **Step 1: Write E2E test for language and theme persistence**

```typescript
import { test, expect } from "@playwright/test";

test.describe("Settings", () => {
  test("language selector persists after refresh", async ({ page }) => {
    await page.goto("/settings");
    await page.waitForLoadState("networkidle");

    // Click General tab if not active
    await page.getByText("General").first().click();

    // Select language
    const select = page.locator("select").first();
    await select.selectOption("en-US");
    await page.getByText("保存").first().click();
    await expect(page.getByText("已保存")).toBeVisible({ timeout: 5000 });

    // Refresh and verify persistence (spec Section 8: write, refresh, verify)
    await page.reload();
    await page.waitForLoadState("networkidle");
    await page.getByText("General").first().click();
    const selectAfter = page.locator("select").first();
    await expect(selectAfter).toHaveValue("en-US");
  });

  test("theme selector persists after refresh", async ({ page }) => {
    await page.goto("/settings");
    await page.waitForLoadState("networkidle");

    await page.getByText("Appearance").first().click();

    const select = page.locator("select").first();
    await select.selectOption("dark");
    await page.getByText("保存").first().click();
    await expect(page.getByText("已保存")).toBeVisible({ timeout: 5000 });

    // Refresh and verify persistence
    await page.reload();
    await page.waitForLoadState("networkidle");
    await page.getByText("Appearance").first().click();
    await expect(page.locator("select").first()).toHaveValue("dark");
  });

  test("notification toggle persists after refresh", async ({ page }) => {
    await page.goto("/settings");
    await page.waitForLoadState("networkidle");

    await page.getByText("Notifications").first().click();

    const checkbox = page.locator("input[type='checkbox']").first();
    await checkbox.check();
    await page.getByText("保存").first().click();
    await expect(page.getByText("已保存")).toBeVisible({ timeout: 5000 });

    // Refresh and verify persistence
    await page.reload();
    await page.waitForLoadState("networkidle");
    await page.getByText("Notifications").first().click();
    await expect(page.locator("input[type='checkbox']").first()).toBeChecked();
  });

  test("all 7 categories have at least one writable control", async ({ page }) => {
    await page.goto("/settings");
    await page.waitForLoadState("networkidle");

    const categories = ["General", "Appearance", "Notifications", "Data & Backup", "Discover Sources", "Account & Security", "Cloud Storage"];
    for (const cat of categories) {
      await page.getByText(cat).first().click();
      await page.waitForTimeout(300);
      // Each category tab should show at least one interactive element
      const hasControl = await page.locator("button, select, input").first().isVisible().catch(() => false);
      expect(hasControl).toBeTruthy();
    }
  });
});
```

- [ ] **Step 2: Run E2E tests**

```bash
npx playwright test tests/e2e/phase6-settings-persistence.spec.ts
```

- [ ] **Step 3: Fix failures, iterate until green**

- [ ] **Step 4: Commit**

```bash
git add tests/e2e/phase6-settings-persistence.spec.ts
git commit -m "test: add E2E persistence tests for settings language, theme, and all categories"
```

### Task S4.2: Unit Test for Migration Logic

**Files:**
- Create: `tests/unit/settings-service.test.ts`

- [ ] **Step 1: Write test for local→remote migration logic**

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock localStorage
const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, v); },
  removeItem: (k: string) => { store.delete(k); },
  clear: () => { store.clear(); }
});

// Mock API
vi.mock("@/modules/settings/api/settings-api", () => ({
  fetchSettingsPayload: vi.fn().mockResolvedValue({}),
  patchSettingsSection: vi.fn().mockResolvedValue({})
}));

import { patchSettingsSection } from "@/modules/settings/api/settings-api";
import { migrateLocalToRemote } from "@/modules/settings/services/settings-service";

describe("Settings Migration", () => {
  beforeEach(() => { store.clear(); vi.clearAllMocks(); });

  it("should not re-migrate after first successful migration", async () => {
    // First migration: should call patchSettingsSection
    store.set("settings.migrated.v1", "false");
    await migrateLocalToRemote();
    expect(patchSettingsSection).toHaveBeenCalled();

    // Second migration: should NOT call patchSettingsSection again
    vi.clearAllMocks();
    await migrateLocalToRemote();
    expect(patchSettingsSection).not.toHaveBeenCalled();
  });

  it("should handle migration failure and retry on next load", async () => {
    vi.mocked(patchSettingsSection).mockRejectedValueOnce(new Error("network"));
    await migrateLocalToRemote();
    // Migration failed — flag should remain false so next load retries
    expect(store.get("settings.migrated.v1")).toBeFalsy();
  });

  it("should set migrated flag on success", async () => {
    vi.mocked(patchSettingsSection).mockResolvedValueOnce({});
    await migrateLocalToRemote();
    expect(store.get("settings.migrated.v1")).toBe("true");
  });
});
```

- [ ] **Step 1b: Export `migrateLocalToRemote` for testing**

Ensure `migrateLocalToRemote` is exported from `settings-service.ts`.

- [ ] **Step 2: Run unit tests**

```bash
npx vitest run tests/unit/settings-service.test.ts
```

- [ ] **Step 3: Commit**

```bash
git add tests/unit/settings-service.test.ts
git commit -m "test: add unit tests for settings migration logic"
```

### Task S4.3: Regression Check

- [ ] **Step 1: Run existing settings tests**

```bash
npx playwright test tests/e2e/phase5-settings-forms.spec.ts
npx vitest run tests/unit/settings-and-share-tasks.test.ts
```

- [ ] **Step 2: Verify no regression**

If any existing test fails, diagnose and fix. The two-pane layout restructure could break existing selectors.

- [ ] **Step 3: Commit any fixes**

```bash
git add -A
git commit -m "fix: repair settings test selectors for two-pane layout migration"
```

---

## Verification Checklist (Post-Implementation)

- [ ] Settings page renders with two-pane layout (left nav + right panel)
- [ ] No `PageHeader` with duplicated "设置 / 系统配置中心（7 分类）" text
- [ ] No `?action=...` links anywhere on the page (zero query-action writes)
- [ ] All 7 categories have at least one writable control with explicit save button
- [ ] Language selector: save → refresh → value persists
- [ ] Theme selector: save → refresh → value persists
- [ ] Notification toggle: save → refresh → state persists
- [ ] Data & Backup: import/export/clear use immediate execution (not section save)
- [ ] Discover Sources: enable/disable + priority controls are form-based
- [ ] Account & Security: at least one real control (not a placeholder)
- [ ] Cloud Storage: NSFW provider bind/unbind works
- [ ] `grep -r "?action=" src/app/settings/page.tsx` returns zero results
- [ ] E2E tests pass: `npx playwright test tests/e2e/phase6-settings-persistence.spec.ts`
- [ ] Existing tests pass: `npx playwright test tests/e2e/phase5-settings-forms.spec.ts`
- [ ] Unit tests pass: `npx vitest run tests/unit/settings-service.test.ts`
