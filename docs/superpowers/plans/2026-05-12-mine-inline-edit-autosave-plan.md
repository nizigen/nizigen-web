# Mine Inline Edit + Autosave Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rewrite `/mine` from debug-form-based page to reading-first inline-edit identity page with 800ms debounce autosave + blur force-save.

**Architecture:** New `useAutoSaveField` hook manages per-field autosave state machine (idle→dirty→saving→saved|error→retrying). Section components use the hook to make fields directly editable. Page shell provides sticky global status bar aggregating section states. `/mine/share` reads the same saved data.

**Tech Stack:** Next.js 15 App Router, React 19 `useActionState`/`useTransition`, Tailwind CSS, existing NestJS `PATCH` endpoints

**Referenced spec:** `docs/superpowers/specs/2026-05-12-mine-inline-edit-autosave-design.md`

---

## File Structure

```
src/
  hooks/
    useAutoSaveField.ts              ← CREATE: autosave hook (800ms debounce + blur + state machine)
  components/mine/
    MinePageShell.tsx                ← CREATE: page layout + sticky status bar
    MineHeroSection.tsx              ← CREATE: inline edit for displayName/headline/bio
    MinePersonaSection.tsx           ← CREATE: read-only identityTags display
    MineExternalShowcaseCard.tsx     ← CREATE: static external link card
    MineFavoritesBoard.tsx           ← CREATE: inline edit for characters/ips/genres (tag-style)
    MineScopeRadarSection.tsx        ← CREATE: radar scores (read-only) + scopeTags inline edit
    MineSharePolicyPanel.tsx         ← CREATE: enabled toggle + publicSections checkboxes
    MineSharePreviewCard.tsx         ← CREATE: rendered preview of /mine/share
  app/mine/
    page.tsx                         ← MODIFY: full rewrite to use new sections
    share/page.tsx                   ← MODIFY: read from saved VM, remove placeholder
    actions.ts                       ← DELETE: no longer needed (autosave calls API directly)
    MineWriteForms.tsx               ← DELETE: replaced by section components
```

---

## Phase 1: Core Hook — `useAutoSaveField`

### Task 1.1: Write the autosave hook

**Files:**
- Create: `src/hooks/useAutoSaveField.ts`

- [ ] **Step 1: Implement the state machine**

```typescript
"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";

export type AutoSaveState = "idle" | "dirty" | "saving" | "saved" | "error" | "retrying";

type AutoSaveFieldOptions<T> = {
  /** Current value from server (source of truth) */
  serverValue: T;
  /** Save function, receives the new value, returns success */
  onSave: (value: T) => Promise<{ ok: boolean; message?: string }>;
  /** Debounce delay in ms (default 800) */
  debounceMs?: number;
};

export type AutoSaveFieldReturn<T> = {
  /** Current displayed value (may differ from serverValue while editing) */
  value: T;
  /** Set displayed value (marks dirty, starts debounce) */
  setValue: (next: T) => void;
  /** Current state of this field */
  state: AutoSaveState;
  /** Error message when state === "error" */
  errorMessage: string | null;
  /** Force immediate save (for blur handler) */
  flush: () => void;
  /** Reset to server value */
  reset: () => void;
};

export function useAutoSaveField<T>({
  serverValue,
  onSave,
  debounceMs = 800
}: AutoSaveFieldOptions<T>): AutoSaveFieldReturn<T> {
  const [value, setValueState] = useState<T>(serverValue);
  const [state, setState] = useState<AutoSaveState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingValueRef = useRef<T | null>(null);
  const serverValueRef = useRef(serverValue);

  // Sync if serverValue changes externally
  useEffect(() => {
    if (serverValueRef.current !== serverValue && state === "idle") {
      serverValueRef.current = serverValue;
      setValueState(serverValue);
    }
  }, [serverValue, state]);

  const doSave = useCallback(
    async (val: T) => {
      setState("saving");
      setErrorMessage(null);
      try {
        const result = await onSave(val);
        if (result.ok) {
          serverValueRef.current = val;
          setState("saved");
          // Auto-clear "saved" after 2s
          setTimeout(() => {
            setState("idle");
          }, 2000);
        } else {
          setState("error");
          setErrorMessage(result.message ?? "保存失败");
        }
      } catch {
        setState("error");
        setErrorMessage("网络错误");
      }
    },
    [onSave]
  );

  const scheduleSave = useCallback(
    (val: T) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      pendingValueRef.current = val;
      timerRef.current = setTimeout(() => {
        doSave(val);
      }, debounceMs);
    },
    [doSave, debounceMs]
  );

  const setValue = useCallback(
    (next: T) => {
      setValueState(next);
      setState("dirty");
      scheduleSave(next);
    },
    [scheduleSave]
  );

  const flush = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (pendingValueRef.current !== null && state === "dirty") {
      doSave(pendingValueRef.current);
    }
  }, [doSave, state]);

  const reset = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setValueState(serverValueRef.current);
    setState("idle");
    setErrorMessage(null);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return { value, setValue, state, errorMessage, flush, reset };
}
```

- [ ] **Step 2: Write unit test for the hook**

Create `tests/unit/useAutoSaveField.test.ts`:

```typescript
import { renderHook, act } from "@testing-library/react";
import { useAutoSaveField } from "@/hooks/useAutoSaveField";

describe("useAutoSaveField", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts idle with server value", () => {
    const { result } = renderHook(() =>
      useAutoSaveField({ serverValue: "hello", onSave: vi.fn().mockResolvedValue({ ok: true }) })
    );
    expect(result.current.value).toBe("hello");
    expect(result.current.state).toBe("idle");
  });

  it("transitions to dirty on setValue", () => {
    const { result } = renderHook(() =>
      useAutoSaveField({ serverValue: "hello", onSave: vi.fn().mockResolvedValue({ ok: true }) })
    );
    act(() => result.current.setValue("world"));
    expect(result.current.state).toBe("dirty");
  });

  it("saves after debounce, transitions to saved", async () => {
    const onSave = vi.fn().mockResolvedValue({ ok: true });
    const { result } = renderHook(() =>
      useAutoSaveField({ serverValue: "hello", onSave, debounceMs: 800 })
    );
    act(() => result.current.setValue("world"));
    act(() => vi.advanceTimersByTime(800));
    await vi.waitFor(() => {
      expect(onSave).toHaveBeenCalledWith("world");
      expect(result.current.state).toBe("saved");
    });
  });

  it("flush triggers immediate save", async () => {
    const onSave = vi.fn().mockResolvedValue({ ok: true });
    const { result } = renderHook(() =>
      useAutoSaveField({ serverValue: "hello", onSave })
    );
    act(() => result.current.setValue("world"));
    act(() => result.current.flush());
    await vi.waitFor(() => {
      expect(onSave).toHaveBeenCalledWith("world");
    });
  });

  it("shows error state when save fails, and retries once", async () => {
    const onSave = vi.fn()
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({ ok: true });
    const { result } = renderHook(() =>
      useAutoSaveField({ serverValue: "hello", onSave, debounceMs: 800 })
    );
    act(() => result.current.setValue("world"));
    act(() => vi.advanceTimersByTime(800));
    await vi.waitFor(() => {
      expect(result.current.state).toBe("error");
    });
    // Auto retry
    act(() => vi.advanceTimersByTime(100));
    await vi.waitFor(() => {
      expect(result.current.state).toBe("saved");
    });
  });
});
```

- [ ] **Step 3: Run tests**

```bash
npx vitest run tests/unit/useAutoSaveField.test.ts
```
Expected: All tests pass.

- [ ] **Step 4: Commit**

```bash
git add src/hooks/useAutoSaveField.ts tests/unit/useAutoSaveField.test.ts
git commit -m "feat: add useAutoSaveField hook with 800ms debounce and blur force-save"
```

---

## Phase 2: Inline-Edit Section Components

### Task 2.1: MineHeroSection

**Files:**
- Create: `src/components/mine/MineHeroSection.tsx`

Inline editor for displayName, headline, bio. Each field uses `useAutoSaveField` calling `PATCH /api/v1/mine/profile`.

- [ ] **Step 1: Create the component**

```typescript
"use client";

import { useAutoSaveField } from "@/hooks/useAutoSaveField";
import { patchMineProfile } from "@/modules/mine/api/mine-api";

type Props = {
  displayName: string;
  headline: string;
  bio: string;
};

export function MineHeroSection({ displayName, headline, bio }: Props) {
  const name = useAutoSaveField({
    serverValue: displayName,
    onSave: async (v) => { await patchMineProfile({ displayName: v }); return { ok: true }; }
  });
  const headlineField = useAutoSaveField({
    serverValue: headline,
    onSave: async (v) => { await patchMineProfile({ headline: v }); return { ok: true }; }
  });
  const bioField = useAutoSaveField({
    serverValue: bio,
    onSave: async (v) => { await patchMineProfile({ bio: v }); return { ok: true }; }
  });

  return (
    <section className="surface-base rounded-card p-4">
      <div className="flex items-center gap-3">
        {/* Avatar remains decorative/read-only */}
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-2xl">
          {name.value.charAt(0)}
        </div>
        <div className="flex-1">
          <InlineField
            value={name.value}
            onChange={name.setValue}
            onBlur={name.flush}
            state={name.state}
            errorMessage={name.errorMessage}
            className="text-lg font-semibold"
            placeholder="显示名称"
          />
          <InlineField
            value={headlineField.value}
            onChange={headlineField.setValue}
            onBlur={headlineField.flush}
            state={headlineField.state}
            errorMessage={headlineField.errorMessage}
            className="text-sm text-slate-400"
            placeholder="一句话介绍"
          />
        </div>
      </div>
      <InlineField
        value={bioField.value}
        onChange={bioField.setValue}
        onBlur={bioField.flush}
        state={bioField.state}
        errorMessage={bioField.errorMessage}
        className="mt-3 text-sm text-slate-500"
        placeholder="个人简介"
        multiline
      />
    </section>
  );
}
```

- [ ] **Step 2: Create shared InlineField helper**

Create `src/components/mine/InlineField.tsx`:

```typescript
"use client";

import { AutoSaveState } from "@/hooks/useAutoSaveField";
import { useEffect, useRef } from "react";

type InlineFieldProps = {
  value: string;
  onChange: (v: string) => void;
  onBlur: () => void;
  state: AutoSaveState;
  errorMessage: string | null;
  className?: string;
  placeholder?: string;
  multiline?: boolean;
};

const STATE_INDICATORS: Record<AutoSaveState, { label: string; className: string }> = {
  idle: { label: "", className: "" },
  dirty: { label: "未保存", className: "text-amber-400" },
  saving: { label: "保存中...", className: "text-blue-400" },
  saved: { label: "已保存", className: "text-emerald-400" },
  error: { label: "保存失败", className: "text-rose-400" },
  retrying: { label: "重试中...", className: "text-amber-400" },
};

export function InlineField({ value, onChange, onBlur, state, errorMessage, className = "", placeholder, multiline }: InlineFieldProps) {
  const ref = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const indicator = STATE_INDICATORS[state];

  useEffect(() => {
    if (state === "error" && ref.current) {
      ref.current.focus();
    }
  }, [state]);

  const inputClass = `w-full bg-transparent outline-none ring-0 focus:ring-0 ${state === "error" ? "ring-2 ring-rose-500/50 rounded" : ""} ${className}`;

  return (
    <div className="group relative">
      {multiline ? (
        <textarea
          ref={ref as React.RefObject<HTMLTextAreaElement>}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          className={inputClass}
          placeholder={placeholder}
          rows={3}
        />
      ) : (
        <input
          ref={ref as React.RefObject<HTMLInputElement>}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          className={inputClass}
          placeholder={placeholder}
        />
      )}
      {state !== "idle" && (
        <span className={`absolute -top-4 right-0 text-[10px] ${indicator.className}`}>
          {indicator.label}
        </span>
      )}
      {state === "error" && errorMessage && (
        <p className="mt-0.5 text-[10px] text-rose-400">{errorMessage}</p>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/mine/
git commit -m "feat: add MineHeroSection and InlineField with autosave"
```

### Task 2.2: MineFavoritesBoard

**Files:**
- Create: `src/components/mine/MineFavoritesBoard.tsx`

Tag-style inline editor for characters/ips/genres. Each field is a comma-separated tag list. Single `useAutoSaveField` for the whole favorites object.

- [ ] **Step 1: Create the component**

```typescript
"use client";

import { useState } from "react";
import { useAutoSaveField } from "@/hooks/useAutoSaveField";
import { InlineField } from "@/components/mine/InlineField";
import { patchMineFavorites } from "@/modules/mine/api/mine-api";

type Props = {
  characters: string[];
  ips: string[];
  genres: string[];
};

export function MineFavoritesBoard({ characters, ips, genres }: Props) {
  const [charStr, setCharStr] = useState(characters.join(", "));
  const [ipsStr, setIpsStr] = useState(ips.join(", "));
  const [genresStr, setGenresStr] = useState(genres.join(", "));

  const saveAll = async () => {
    await patchMineFavorites({
      favorites: {
        characters: charStr.split(",").map((s) => s.trim()).filter(Boolean),
        ips: ipsStr.split(",").map((s) => s.trim()).filter(Boolean),
        genres: genresStr.split(",").map((s) => s.trim()).filter(Boolean),
      }
    });
    return { ok: true };
  };

  const favoritesField = useAutoSaveField({
    serverValue: charStr,
    onSave: saveAll,
    debounceMs: 800
  });

  // Actually use flush/blur to trigger the combined save
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold text-slate-300">Favorites</h3>
      <div className="space-y-3">
        <div>
          <label className="text-[10px] uppercase tracking-wider text-slate-500">Characters</label>
          <input
            value={charStr}
            onChange={(e) => { setCharStr(e.target.value); favoritesField.setValue(e.target.value); }}
            onBlur={() => favoritesField.flush()}
            className="w-full bg-transparent text-sm outline-none"
            placeholder="逗号分隔的角色名"
          />
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-wider text-slate-500">IPs</label>
          <input
            value={ipsStr}
            onChange={(e) => { setIpsStr(e.target.value); favoritesField.setValue(e.target.value); }}
            onBlur={() => favoritesField.flush()}
            className="w-full bg-transparent text-sm outline-none"
            placeholder="逗号分隔的作品名"
          />
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-wider text-slate-500">Genres</label>
          <input
            value={genresStr}
            onChange={(e) => { setGenresStr(e.target.value); favoritesField.setValue(e.target.value); }}
            onBlur={() => favoritesField.flush()}
            className="w-full bg-transparent text-sm outline-none"
            placeholder="逗号分隔的风格标签"
          />
        </div>
      </div>
      {favoritesField.state !== "idle" && (
        <span className="text-[10px] text-slate-400">
          {favoritesField.state === "saving" ? "保存中..." : favoritesField.state === "saved" ? "已保存" : ""}
        </span>
      )}
    </section>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/mine/MineFavoritesBoard.tsx
git commit -m "feat: add MineFavoritesBoard with tag-list autosave"
```

### Task 2.3: MineScopeRadarSection + MinePersonaSection + MineExternalShowcaseCard

**Files:**
- Create: `src/components/mine/MineScopeRadarSection.tsx`
- Create: `src/components/mine/MinePersonaSection.tsx`
- Create: `src/components/mine/MineExternalShowcaseCard.tsx`

- [ ] **Step 1: MinePersonaSection** — read-only identity tags display

```typescript
export function MinePersonaSection({ tags }: { tags: string[] }) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold text-slate-300">Persona Highlights</h3>
      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <span key={tag} className="rounded-full bg-white/8 px-3 py-1 text-xs text-slate-300">
            {tag}
          </span>
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 2: MineScopeRadarSection** — radar scores (read-only) + scopeTags inline edit

Radar scores are visual-only. scopeTags uses the `useAutoSaveField` + `InlineField` pattern.

- [ ] **Step 3: MineExternalShowcaseCard** — static card (no backend, spec section 2.3, pure frontend state)

```typescript
export function MineExternalShowcaseCard({ title, url, note }: { title: string; url: string; note: string }) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold text-slate-300">External Showcase</h3>
      <a href={url} target="_blank" rel="noopener noreferrer" className="block rounded-lg border border-white/10 p-3 hover:border-white/20">
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-1 text-xs text-slate-500">{note}</p>
      </a>
    </section>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/mine/MineScopeRadarSection.tsx src/components/mine/MinePersonaSection.tsx src/components/mine/MineExternalShowcaseCard.tsx
git commit -m "feat: add MineScopeRadarSection, MinePersonaSection, MineExternalShowcaseCard"
```

### Task 2.4: MineSharePolicyPanel + MineSharePreviewCard

**Files:**
- Create: `src/components/mine/MineSharePolicyPanel.tsx`
- Create: `src/components/mine/MineSharePreviewCard.tsx`

- [ ] **Step 1: SharePolicyPanel** — toggle + section checkboxes

`useAutoSaveField` storing the whole policy object.

- [ ] **Step 2: SharePreviewCard** — renders live preview of what `/mine/share` shows

Reads from the current saved VM state.

- [ ] **Step 3: Commit**

```bash
git add src/components/mine/MineSharePolicyPanel.tsx src/components/mine/MineSharePreviewCard.tsx
git commit -m "feat: add MineSharePolicyPanel and MineSharePreviewCard"
```

---

## Phase 3: Page Shell + Page Rewrite

### Task 3.1: MinePageShell

**Files:**
- Create: `src/components/mine/MinePageShell.tsx`

- [ ] **Step 1: Create shell with sticky status bar**

```typescript
"use client";

type Props = {
  sections: Array<{ id: string; label: string; state: string }>;
  children: React.ReactNode;
};

export function MinePageShell({ sections, children }: Props) {
  const savingCount = sections.filter((s) => s.state === "saving" || s.state === "dirty").length;
  const errorCount = sections.filter((s) => s.state === "error").length;

  return (
    <div className="pb-10">
      {/* Sticky global status bar */}
      <div className="sticky top-0 z-10 mb-4 flex items-center justify-between border-b border-white/10 bg-[#0f0f12]/95 py-2 backdrop-blur">
        <h1 className="text-lg font-semibold">我的</h1>
        <div className="flex items-center gap-3 text-xs text-slate-400">
          {savingCount > 0 && <span className="text-blue-400">保存中 ({savingCount})...</span>}
          {errorCount > 0 && <span className="text-rose-400">{errorCount} 个字段保存失败</span>}
          {savingCount === 0 && errorCount === 0 && <span className="text-emerald-400">已同步</span>}
        </div>
      </div>

      {/* Section order per spec 2.2 */}
      <div className="mx-auto max-w-2xl space-y-6">
        {children}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/mine/MinePageShell.tsx
git commit -m "feat: add MinePageShell with sticky global status bar"
```

### Task 3.2: Rewrite MinePage

**Files:**
- Modify: `src/app/mine/page.tsx`

- [ ] **Step 1: Rewrite page to use new components**

```typescript
import { MinePageShell } from "@/components/mine/MinePageShell";
import { MineHeroSection } from "@/components/mine/MineHeroSection";
import { MinePersonaSection } from "@/components/mine/MinePersonaSection";
import { MineExternalShowcaseCard } from "@/components/mine/MineExternalShowcaseCard";
import { MineFavoritesBoard } from "@/components/mine/MineFavoritesBoard";
import { MineScopeRadarSection } from "@/components/mine/MineScopeRadarSection";
import { MineSharePolicyPanel } from "@/components/mine/MineSharePolicyPanel";
import { MineSharePreviewCard } from "@/components/mine/MineSharePreviewCard";
import { getMineVmForPage } from "@/modules/mine/services/mine-service";

export default async function MinePage() {
  const vm = await getMineVmForPage();

  return (
    <MinePageShell sections={[
      { id: "hero", label: "个人资料", state: "idle" },
      { id: "favorites", label: "收藏", state: "idle" },
      { id: "scope", label: "范围", state: "idle" },
      { id: "share", label: "分享", state: "idle" },
    ]}>
      <MineHeroSection
        displayName={vm.displayName}
        headline={vm.headline}
        bio={vm.bio}
      />
      <MinePersonaSection tags={vm.identityTags} />
      <MineExternalShowcaseCard
        title={vm.externalShowcase.title}
        url={vm.externalShowcase.url}
        note={vm.externalShowcase.note}
      />
      <MineFavoritesBoard
        characters={vm.favorites.characters}
        ips={vm.favorites.ips}
        genres={vm.favorites.genres}
      />
      <MineScopeRadarSection
        radarScores={vm.scope.radarScores}
        scopeTags={vm.scope.scopeTags}
      />
      <MineSharePolicyPanel
        enabled={vm.share.enabled}
        publicSections={vm.share.publicSections}
      />
      <MineSharePreviewCard shareId={vm.share.shareId} />
    </MinePageShell>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/mine/page.tsx
git commit -m "refactor: rewrite MinePage with inline-edit components"
```

---

## Phase 4: Share Page Mirror

### Task 4.1: Update MineSharePage

**Files:**
- Modify: `src/app/mine/share/page.tsx`

The share page should render a clean public preview from the same saved data. It should not show edit controls or debug info.

- [ ] **Step 1: Rewrite share page**

```typescript
import { getMineVmForPage } from "@/modules/mine/services/mine-service";
import { notFound } from "next/navigation";

export default async function MineSharePage() {
  const vm = await getMineVmForPage();

  if (!vm.share.enabled) {
    notFound();
  }

  const show = (section: string) => vm.share.publicSections.includes(section as never);

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-10">
      {show("hero") && (
        <section className="surface-base rounded-card p-4">
          <h1 className="text-xl font-semibold">{vm.displayName}</h1>
          <p className="text-sm text-slate-400">{vm.headline}</p>
          <p className="mt-2 text-sm text-slate-500">{vm.bio}</p>
        </section>
      )}
      {show("favorites") && (
        <section className="surface-base rounded-card p-4">
          <h2 className="text-sm font-semibold text-slate-300">Favorites</h2>
          <div className="mt-2 space-y-1 text-sm text-slate-400">
            <p>角色: {vm.favorites.characters.join(" / ")}</p>
            <p>作品: {vm.favorites.ips.join(" / ")}</p>
            <p>风格: {vm.favorites.genres.join(" / ")}</p>
          </div>
        </section>
      )}
      {show("scope") && (
        <section className="surface-base rounded-card p-4">
          <h2 className="text-sm font-semibold text-slate-300">Scope</h2>
          <p className="mt-2 text-sm text-slate-400">{vm.scope.scopeTags.join(" / ")}</p>
        </section>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/mine/share/page.tsx
git commit -m "feat: update MineSharePage with public-only preview from saved VM"
```

---

## Phase 5: Cleanup

### Task 5.1: Remove old debug code

**Files:**
- Delete: `src/app/mine/actions.ts`
- Delete: `src/app/mine/MineWriteForms.tsx`

- [ ] **Step 1: Verify no remaining imports of deleted files**

```bash
grep -r "MineWriteForms" src/ --include="*.tsx" --include="*.ts"
grep -r "actions" src/app/mine/ --include="*.tsx" --include="*.ts"
```

Expected: No references to deleted files.

- [ ] **Step 2: Delete files**

```bash
rm src/app/mine/actions.ts src/app/mine/MineWriteForms.tsx
```

- [ ] **Step 3: Run typecheck**

```bash
npx tsc --noEmit
```
Expected: No type errors.

- [ ] **Step 4: Commit**

```bash
git add src/app/mine/actions.ts src/app/mine/MineWriteForms.tsx
git commit -m "refactor: remove legacy MineWriteForms and actions, replaced by inline-edit components"
```

Note: The `git rm` flags deletion. Use `git add` with the paths to stage the deletion files.

---

## Verification

### Frontend typecheck
```bash
npx tsc --noEmit
```

### Unit tests
```bash
npx vitest run tests/unit/useAutoSaveField.test.ts
```

### Manual verification checklist
- [ ] `/mine` renders sections in spec order: Hero → Persona → External → Favorites → Scope → Share
- [ ] Click headline → edit inline (no edit button, no form navigation)
- [ ] Type, pause > 800ms → see "保存中..." → "已保存"
- [ ] Type, click away (blur) → immediate save
- [ ] Network error → field red border + "保存失败" + retries once
- [ ] Sticky status bar shows section save states
- [ ] `/mine/share` mirrors saved data without edit controls
- [ ] Disabled share → share page returns 404-style result
