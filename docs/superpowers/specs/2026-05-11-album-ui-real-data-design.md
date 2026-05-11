# Nizigen Album UI Real-Data Redesign Spec

Date: 2026-05-11  
Status: Draft-Approved-in-Conversation  
Scope: Album page redesign + real backend data integration + write-flow verification

---

## 1. Objectives

This spec defines a phased redesign for Album to solve current placeholder-heavy UI and weak write verification.

Confirmed rollout strategy:
- Phase A: real data first (backend + frontend data path)
- Phase B: Google Photos style UI restructure
- Phase C: write-flow closure and strict verification

Confirmed user decisions:
- Use phased merge (`A -> B -> C`), not one-shot rewrite.
- Phase A first chain: `/album` -> `/album/system/[module]/[itemId]` -> `/album/trash`.
- System detail supports both module-level and item-level.
- Backend query capability must be added (no frontend fake aggregation fallback).
- Real thumbnails required (not placeholder-only).
- Detail default sort: latest import first.
- Trash `purge`: immediate hard delete with secondary confirmation.
- Homepage main action entry: bottom-right FAB expand menu.
- Verification level: persistence + DB evidence.
- Global shell rule: remove repeated page-top module title/intro blocks on default pages when sidebar already indicates current module; rely on sidebar active highlight as primary context.

---

## 2. Phase Plan

### Phase A: Real Data Chain

Goal:
- Make homepage, system detail, and trash page fully driven by backend real data.

Deliverables:
- Backend API extensions/new endpoints for overview/system-level/item-level/trash pagination.
- Frontend routes consume real API only for these pages.
- Real thumbnail rendering support.

Acceptance:
- No placeholder-only list source in these pages.
- Paging works with `page/pageSize/hasMore`.
- System module-level and item-level queries return correct scoped data.
- **No mock fallback on real data paths**: when backend is reachable, standard pages must never fall back to hardcoded demo assets. If the backend returns empty results, render empty state — not hidden demo data.
- **No placehold.co URLs**: frontend VM must map `thumbnailUrl` from the API response directly; hardcoded `placehold.co` fallback in the service layer must be removed for production paths.

Frontend data mapping rules:
- `AlbumAssetVm.url` must use the real `thumbnailUrl` from the API response, never `placehold.co` or similar placeholder domains.
- `AlbumAssetVm.title` must use `originalFilename` from the API response, falling back to a truncated `id` label only.
- Date range labels on collection cards must be computed from `importedAt` values of the assets in that scope (min/max aggregation), not from a hardcoded string.

### Phase B: UI Restructure (Google Photos Direction)

Goal:
- Shift page emphasis to visual content-first browsing and simplify tool noise.

Deliverables:
- Homepage re-layout to strong album cards + weak utility chrome.
- FAB-driven main actions (`upload`, `create folder`, optional `go trash`).
- Remove top-level action clutter and legacy query-action button prominence.
- Replace/remove leftover demo/debug links (`create-demo-asset`, `create-folder-demo`, `show-references`, etc.) from standard page templates by Phase B completion.
- Apply global shell cleanup rule: for module default pages, remove duplicated top title+intro bands and keep context through active sidebar highlight.

Acceptance:
- Primary browsing flow is content-first.
- Main write entry is FAB, not dispersed debug links.
- No demo/development-only links visible on standard album pages.

### Phase C: Write Flow Closure + Verification

Goal:
- All core album writes are unified and verifiable end-to-end.

Deliverables:
- Unified write interaction model (form/action + pending/success/error).
- E2E persistence assertions and DB evidence checks.

Acceptance:
- Every core write action passes:
  - action success feedback
  - page refresh persistence
  - DB state evidence

---

## 3. Backend API and Contract Changes (Phase A)

### 3.1 Extend `GET /api/v1/album/assets`

Add query:
- `scope=active|trash` (default `active`)
- `page` (default `1`)
- `pageSize` (default `24`, max `60`)
- `sort=importedAt_desc` (Phase A fixed default)

Response shape:
- `data.items[]`
- `data.meta = { page, pageSize, total, hasMore }`

`items[]` required fields:
- `id`
- `hash`
- `thumbnailUrl`
- `originalFilename`
- `sourceType`
- `importedAt`
- `createdAt`
- `deletedAt`
- `width`
- `height`

### 3.2 Add `GET /api/v1/album/system/:module`

Purpose:
- Module-level system album query (paged).

Filter semantics:
- `album_references.refType = system`
- `album_references.module = :module`

Query:
- `page`, `pageSize`, `sort`

Response:
- Same `items + meta` envelope shape as assets.

### 3.3 Add `GET /api/v1/album/system/:module/:itemId`

Purpose:
- Item-level system album query (paged).

Filter semantics:
- `refType = system`
- `module = :module`
- `itemId = :itemId`

Query/Response:
- Same as above.

### 3.4 Add `GET /api/v1/album/overview`

Purpose:
- Homepage aggregated payload, avoid frontend N-request stitching.

Response sections with field-level shape:
- `featuredCollections`: `Array<{ id: string, title: string, subtitle: string, href: string, countLabel: string, coverThumbnails: string[], dateRangeLabel?: string }>`
- `systemCollections`: `Array<{ id: string, title: string, module: string, href: string, itemCount: number, coverThumbnails: string[] }>`
- `customCollections`: `Array<{ id: string, name: string, href: string, itemCount: number, coverThumbnails: string[] }>`
- `recentImports`: `Array<{ id: string, thumbnailUrl: string, originalFilename: string, importedAt: string }>` (latest 12 items)
- `totals`: `{ totalAssets: number, totalCollections: number }`

### 3.5 Error/Validation rules

- Invalid module/paging params -> `422 VALIDATION_ERROR` — response body: `{ statusCode: 422, message: string, error: "VALIDATION_ERROR" }`
- Not found resource -> `404 NOT_FOUND` — response body: `{ statusCode: 404, message: string, error: "NOT_FOUND" }`
- Conflict semantics reserved for reference/asset dedupe paths -> `409 CONFLICT` — response body: `{ statusCode: 409, message: string, error: "CONFLICT" }`

---

## 4. Frontend Page and Interaction Redesign

### 4.1 `/album` homepage

Information hierarchy:
1. Header summary (`title`, `total`, concise status)
2. System collections
3. Custom collections
4. Recent imports
5. Weakened low-frequency tools area

Interaction:
- Content-first cards with real thumbnails.
- Main write entry by bottom-right FAB.
- Keep low-priority developer/debug actions visually de-emphasized.
- Do not render redundant "module title + subtitle" strip if it only repeats current nav context.

Data source:
- Prefer `GET /api/v1/album/overview`.
- Recent import stream can use `GET /album/assets?scope=active`.

### 4.2 `/album/system/[module]/[itemId]`

Two-layer semantics:
- Module-level view when route resolves to module scope.
- Item-level view for concrete bound item scope.

Layout:
- Header (`title`, `count`, `latest-first` hint, back action)
- Masonry/grid content list
- Explicit "load more" pagination action

Data source:
- Module-level -> `GET /album/system/:module`
- Item-level -> `GET /album/system/:module/:itemId`

### 4.3 `/album/trash`

Layout:
- Header + pending count
- Trash asset list (paged)
- Card actions: `restore`, `purge`

Rules:
- `purge` must open secondary confirmation.
- Post-success remove row immediately and keep list/meta consistent.

Data source:
- `GET /album/assets?scope=trash`

### 4.4 Unified write model

Replace link-query writes with unified action forms:
- create asset
- create folder
- create reference
- trash
- restore
- purge

Standard feedback states:
- `pending`
- `success`
- `error`

### 4.5 Shared Shell Constraint (cross-module)

For default pages reached from sidebar module clicks:
- Remove repeated top banner that only restates module name/intro.
- Keep module orientation through:
  - active sidebar item highlight
  - page-local section headings where needed
- Exception:
  - detail/create/edit pages can retain explicit page title because they are deeper contexts than module homepage.

---

## 5. Testing and Evidence Matrix

### 5.1 API contract tests

- Pagination and validation behavior
- Module-level and item-level query scope correctness
- `scope=active|trash` separation correctness

### 5.2 E2E flow tests

- Album homepage real sections render from backend payload
- System module-level page pagination works
- System item-level page pagination works
- Trash page restore/purge behavior works with confirmation
- FAB entry actions accessible and functional

### 5.3 Persistence checks

For each write:
1. perform action
2. refresh page / revisit route
3. verify state is still correct

Mandatory coverage:
- create asset
- create folder
- create reference
- trash
- restore
- purge

### 5.4 DB evidence checks

Verify state transitions in:
- `album_assets`
- `album_folders`
- `album_references`

Key assertions:
- create asset => record exists
- create folder => record exists
- create reference => mapping exists
- trash/restore => `deleted_at` toggles correctly
- purge => record removed or non-queryable

---

## 6. Out of Scope (Current Spec)

- New cloud provider integration design
- Non-MVP media editing pipeline
- Full original-image delivery policy redesign
- Cross-module UI rewrites outside album pages

---

## 7. Next Step

Generate implementation plan from this spec with executable tasks:
- backend API tasks
- frontend page/component tasks
- test tasks (E2E + DB evidence)
