# Frontend Mental-Model Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor the main frontend routes so they read like user-facing product pages rather than placeholder, debug, or implementation-driven interfaces.

**Architecture:** The work is split into five phases. Phase A fixes shared shell semantics. Phase B refactors core content routes with the largest mental-model gaps. Phase C replaces placeholder/public routes with honest product-facing surfaces. Phase D trims existing improved pages without changing their real backend flows. Phase E verifies behavior and updates project tracking docs.

**Tech Stack:** Next.js App Router, React Server Components, client components, existing backend-connected service layer, Playwright, Vitest, Tailwind CSS

---

## File Map

### Shared shell and states
- Modify: `src/components/layout/AppShell.tsx`
- Modify: `src/components/ui/PageHeader.tsx`
- Modify: `src/lib/page-fallback.tsx`
- Modify: `src/components/state/StatePanel.tsx`
- Modify: `src/app/error.tsx`
- Modify: `src/app/not-found.tsx`

### Core routes
- Modify: `src/app/dashboard/page.tsx`
- Modify: `src/app/library/page.tsx`
- Modify: `src/app/library/[category]/page.tsx`
- Modify: `src/components/library/LibraryCard.tsx`
- Modify: `src/app/discover/[module]/page.tsx`
- Modify: `src/app/discover/[module]/preview/page.tsx`
- Modify: `src/components/discover/DiscoverResultCard.tsx`
- Modify: `src/app/calendar/page.tsx`
- Modify: `src/components/calendar/CalendarAxisList.tsx`
- Modify: `src/app/detail/[module]/[id]/page.tsx`
- Modify: `src/components/detail/DetailSharedFrame.tsx`

### Placeholder/public routes
- Modify: `src/app/create/[module]/page.tsx`
- Modify: `src/app/edit/[module]/[id]/page.tsx`
- Modify: `src/app/share/circle/[shareId]/page.tsx`

### Secondary trims
- Modify: `src/components/settings/SettingsLayout.tsx`
- Modify: `src/components/settings/SectionControls.tsx`
- Modify: `src/app/album/page.tsx`
- Modify: `src/app/album/trash/page.tsx`
- Modify: `src/components/album/EmptyState.tsx`
- Modify: `src/components/circle/CircleEmptyState.tsx`
- Modify: `src/components/mine/MineExternalShowcaseCard.tsx`
- Modify: `src/components/mine/MineFavoritesBoard.tsx`
- Modify: `src/components/mine/MinePersonaSection.tsx`
- Modify: `src/components/mine/MineScopeRadarSection.tsx`
- Modify: `src/components/mine/MineSharePolicyPanel.tsx`
- Modify: `src/components/mine/MineSharePreviewCard.tsx`

### Tracking docs
- Modify: `task_plan.md`
- Modify: `progress.md`
- Modify: `findings.md`

---

## Phase A: Shared Shell Semantics

### Task A1: Remove developer-facing global wording

**Files:**
- Modify: `src/components/layout/AppShell.tsx`
- Modify: `src/components/ui/PageHeader.tsx`

- [ ] Replace `workspace` and similar shell labels with calmer product-facing copy.
- [ ] Remove `Nizigen Interface` style framing from the default page header.
- [ ] Keep layout structure intact while reducing "design/demo" tone.
- [ ] Verify navigation labels remain unchanged and readable on desktop/mobile.

### Task A2: Unify fallback, error, and not-found states

**Files:**
- Modify: `src/lib/page-fallback.tsx`
- Modify: `src/components/state/StatePanel.tsx`
- Modify: `src/app/error.tsx`
- Modify: `src/app/not-found.tsx`

- [ ] Replace generic placeholder copy with honest next-step guidance.
- [ ] Bring error and 404 pages back into the same dark-shell visual system.
- [ ] Remove any light-theme surfaces that break visual continuity.

---

## Phase B: Core Route Refactor

### Task B1: Reframe dashboard as a daily home

**Files:**
- Modify: `src/app/dashboard/page.tsx`

- [ ] Remove marketing/landing-page tone.
- [ ] Reframe the top section around "today / continue / recent updates".
- [ ] Keep existing real data modules, but change the copy hierarchy and CTA meaning.

### Task B2: Reframe library as a collection browser

**Files:**
- Modify: `src/app/library/page.tsx`
- Modify: `src/app/library/[category]/page.tsx`
- Modify: `src/components/library/LibraryCard.tsx`

- [ ] Rewrite category index copy from taxonomy language to collection language.
- [ ] Replace hard developer-style filters (`status`, `score range`, `year`) with user-language chips.
- [ ] Make card meta read naturally in Chinese.

### Task B3: Reframe discover as "find what to watch/read/play next"

**Files:**
- Modify: `src/app/discover/[module]/page.tsx`
- Modify: `src/app/discover/[module]/preview/page.tsx`
- Modify: `src/components/discover/DiscoverResultCard.tsx`

- [ ] Replace the current search placeholder and source-heavy framing.
- [ ] Keep source switching functional, but visually demote it.
- [ ] Make preview page feel like a collect/decision page instead of a raw source-data profile.

### Task B4: Reframe calendar as recall vs upcoming

**Files:**
- Modify: `src/app/calendar/page.tsx`
- Modify: `src/components/calendar/CalendarAxisList.tsx`

- [ ] Rename visible axis/view labels to user-facing Chinese labels.
- [ ] Keep current query semantics intact.
- [ ] Reword per-card actions away from technical phrasing like `adjust/reset`.

### Task B5: Rebuild detail semantics without fake placeholder language

**Files:**
- Modify: `src/app/detail/[module]/[id]/page.tsx`
- Modify: `src/components/detail/DetailSharedFrame.tsx`

- [ ] Remove explicit placeholder/developer copy.
- [ ] Reframe sections around "我的进度 / 我的评分 / 这一刻的感想".
- [ ] Keep real write entry points, but change presentation hierarchy.
- [ ] Remove or soften non-real recommendation language.

---

## Phase C: Placeholder and Public Route Cleanup

### Task C1: Replace fake create/edit pages with honest guidance

**Files:**
- Modify: `src/app/create/[module]/page.tsx`
- Modify: `src/app/edit/[module]/[id]/page.tsx`

- [ ] Replace generic placeholder fallback with route-specific guidance.
- [ ] `create` should direct users to discover/import if that is the real supported path.
- [ ] `edit` should direct users to detail inline editing if that is the real supported path.

### Task C2: Rebuild public share route as a real share page

**Files:**
- Modify: `src/app/share/circle/[shareId]/page.tsx`

- [ ] Remove `shareId`, `generatedAt`, and whitelist/debug framing from the main surface.
- [ ] Render content as a clean public post view.
- [ ] Keep only user-facing content and media.

---

## Phase D: Final Semantic Trim On Existing Improved Routes

### Task D1: Settings wording pass

**Files:**
- Modify: `src/components/settings/SettingsLayout.tsx`
- Modify: `src/components/settings/SectionControls.tsx`

- [ ] Translate the most visible English section names, headings, and button labels.
- [ ] Reduce backend/provider jargon in visible copy.
- [ ] Keep real actions intact.

### Task D2: Album, circle, and mine cleanup

**Files:**
- Modify: `src/app/album/page.tsx`
- Modify: `src/app/album/trash/page.tsx`
- Modify: `src/components/album/EmptyState.tsx`
- Modify: `src/components/circle/CircleEmptyState.tsx`
- Modify: `src/components/mine/MineExternalShowcaseCard.tsx`
- Modify: `src/components/mine/MineFavoritesBoard.tsx`
- Modify: `src/components/mine/MinePersonaSection.tsx`
- Modify: `src/components/mine/MineScopeRadarSection.tsx`
- Modify: `src/components/mine/MineSharePolicyPanel.tsx`
- Modify: `src/components/mine/MineSharePreviewCard.tsx`

- [ ] Remove remaining demo/support/control-panel wording.
- [ ] Keep these pages within their current improved layouts.
- [ ] Make empty and supporting copy calmer and more product-facing.

---

## Phase E: Verification and Tracking

### Task E1: Run targeted verification

**Files:**
- No code changes required unless fixes are needed.

- [ ] Run `npm run typecheck:frontend`.
- [ ] Run `npx vitest run tests/unit/settings-and-share-tasks.test.ts`.
- [ ] Run `npx playwright test tests/e2e/routes.spec.ts --project=chromium` if the local environment stays healthy.
- [ ] If browser E2E cannot run reliably, document exact reason and fall back to typecheck + targeted spot verification.

### Task E2: Update project tracking docs

**Files:**
- Modify: `task_plan.md`
- Modify: `progress.md`
- Modify: `findings.md`

- [ ] Record the new frontend mental-model convergence phase.
- [ ] Summarize route-level findings and the pages changed.
- [ ] Add any new lessons learned from the refactor and verification.

