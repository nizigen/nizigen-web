# Nizigen Calendar Week-Grid Redesign Spec

Date: 2026-05-11  
Status: Superseded (never implemented)
Superseded by: docs/superpowers/specs/2026-05-17-calendar-redesign.md
Scope: Calendar future-axis week-grid view + real backend aggregation + write-flow verification

> **Note (2026-05-17):** 本 spec 未落地。后续 brainstorm 发现其保留的 `past/future` 双轴 IA 仍违背用户心智，且视觉系统已经经历 Bangumi 风重设计。新 spec 见 `2026-05-17-calendar-redesign.md`——单一 `/calendar` 路由、Kebab 写操作、绝对 ISO 周参数。本文件保留作历史参考。

---

## 1. Objectives

Add a "追番周表" style view for Calendar while preserving existing dual-axis IA.

Core positioning:
- Keep current Calendar IA (`past` / `future`) unchanged.
- Add week-grid as a secondary view under `future`.
- Keep `future` default view as timeline.

---

## 2. Confirmed Decisions

- Future week-grid supports module switch: `anime` / `comic`.
- Week range supports: `prev` / `current` / `next`.
- Card primary action: direct navigation to detail.
- Card info density: title + airing time + one-line summary.
- Fallback priority: time first (summary optional).
- Weekday tabs use local filtering on loaded week data.
- Cross-week switch triggers backend request.
- Mobile layout: fixed two-column poster grid.
- Card write entry uses light menu (`adjust` / `reset`) rather than exposed inline buttons.
- Verification level: persistence + DB evidence.
- Implementation strategy: backend-first.

---

## 3. Phase Plan

### Phase A: Backend First

Goal:
- Provide week-grid-ready future aggregation API.

Deliverables:
- New week-grid endpoint.
- Stable 7-day response structure.
- Parameter validation and error semantics.

### Phase B: Frontend Week-Grid Integration

Goal:
- Add future view switch and week-grid UX with real backend data.

Deliverables:
- `future` view toggle (`timeline` / `week-grid`).
- Module switch, week switch, weekday tabs.
- Week-grid cards and local day filtering.

### Phase C: Write Verification and Evidence

Goal:
- Ensure `adjust/reset` from week-grid is persistent and provable.

Deliverables:
- E2E write-flow checks.
- DB evidence assertions for future event adjustments.

---

## 4. Backend API and Contract

### 4.1 New endpoint

`GET /api/v1/calendar/future/week-grid`

Query:
- `module=anime|comic`
- `week=prev|current|next`
- `tz=Asia/Shanghai` (defaultable on server)

Response shape:
- `data.weekMeta`
  - `weekKey`
  - `startDate`
  - `endDate`
  - `module`
  - `timezone`
- `data.days[]` (always 7 rows, Monday -> Sunday)
  - `dayOfWeek` (`mon..sun`)
  - `date` (`YYYY-MM-DD`)
  - `items[]`

Item fields:
- `eventId`
- `module`
- `itemId?`
- `title`
- `subtitle?`
- `coverUrl?`
- `occurAt`
- `occurDate`
- `mappedDetailPath?`
- `source`
- `isUserAdjusted`

### 4.2 Existing endpoints kept unchanged

- `GET /api/v1/calendar` (timeline source)
- `POST /api/v1/calendar/future/:eventId/adjust`
- `POST /api/v1/calendar/future/:eventId/reset`

### 4.3 Aggregation and sorting rules

- Aggregate only `future` axis and requested module.
- Week range is computed by provided/derived timezone.
- Items in each day sorted by `occurAt` ascending.
- Empty day still returns with `items: []`.

### 4.4 Error semantics

- Invalid module/week/tz -> `422 VALIDATION_ERROR`
- Missing target for adjust/reset -> `404 NOT_FOUND`
- Source sync failure should degrade gracefully (empty day rows + warning metadata), not block endpoint with `500`.

---

## 5. Frontend Design

### 5.1 Future dual-view structure

Under `/calendar?axis=future`:
- Keep timeline as default.
- Add week-grid as secondary view.

### 5.2 Week-grid controls

- Module switch: `anime` / `comic`
- Week switch: `prev` / `current` / `next`
- Weekday tabs: `周一..周日`

Behavior:
- Module/week change => request new week-grid payload.
- Weekday tab change => local filter on current payload.

### 5.3 Week-grid card behavior

Primary click:
- go to `mappedDetailPath` directly when available.

Display fields:
- poster
- title
- airing time
- one-line summary (optional)

Fallback:
- no summary => hide summary line
- no cover => render standard fallback cover
- time remains mandatory visible identity

### 5.4 Write actions in week-grid

Card menu actions:
- `adjust datetime`
- `reset to source time`

Post-action behavior:
- success: inline/toast feedback + local refresh
- failure: keep current filters/state and show error feedback

### 5.5 Responsive layout

- Desktop: high-density poster grid
- Tablet: medium-density grid
- Mobile: fixed two-column grid
- Minimum interactive target: 44px

### 5.6 Shared shell constraint

For default Calendar page:
- avoid redundant top banner that only repeats module name/intro if sidebar active context is already clear.
- keep contextual orientation via sidebar active state and section-level labels.

---

## 6. Verification and Testing

### 6.1 API contract tests

- Validate module/week/tz constraints.
- Validate stable 7-day response structure.
- Validate sorting and field completeness for card rendering.

### 6.2 E2E tests

- Switch future view to week-grid.
- Switch module anime/comic.
- Switch week prev/current/next.
- Local weekday tab filtering.
- Card primary click routes to detail.
- Week-grid adjust/reset action flow.

### 6.3 Persistence checks

For adjust/reset:
1. trigger action
2. refresh or revisit page
3. verify state/time remains correct

### 6.4 DB evidence checks

Verify in `calendar_events`:
- `occur_at` changes after adjust
- `is_user_adjusted = true` after adjust
- source-time restoration and flag normalization after reset

### 6.5 Regression checks

- Existing past-axis behaviors intact.
- Existing timeline view intact.
- Existing calendar route tests remain passing.

---

## 7. Out of Scope

- Full playback/trailer integration in calendar cards
- Cross-module mixed week-grid feed
- New content creation forms inside calendar

---

## 8. Next Step

Generate executable implementation plan from this spec:
- backend endpoint tasks
- frontend week-grid tasks
- E2E + DB evidence task breakdown
