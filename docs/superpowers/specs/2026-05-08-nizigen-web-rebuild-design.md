# Nizigen Web Rebuild Design (Phase 1)

Date: 2026-05-08
Status: Draft for page-by-page refinement

## 1. Goal

Build a production-grade Web MVP first, then Android later.

Primary outcome:
- Replace Flutter-first delivery with a Web-first product flow that is easier to iterate and test.
- Keep product identity around ACGN tracking/collection.
- Establish a reusable design system and interaction contract for future Android parity.

## 2. Strategy Decision

Chosen stack:
- Next.js + TypeScript + Tailwind

Chosen data strategy (Phase 1):
- Mock data + local persistence (IndexedDB/LocalStorage)

Reason:
- Fastest route to stabilize UX and page workflow before backend/API coupling.

## 3. Scope

Included in Web MVP:
- Dashboard
- Library (Anime / Comic / Novel / Game / Goods)
- Detail
- Add/Edit
- Settings

Deferred to Phase 2+:
- Real backend integration
- Android client
- Cross-device sync, account system

## 4. Information Architecture

Top-level navigation:
- Dashboard
- Library
- Discover (optional in MVP, can be hidden until defined)
- Calendar (optional in MVP, can be hidden until defined)
- Mine / Settings

Core flow:
1. Enter dashboard
2. Jump to a category in library
3. Open detail
4. Edit progress/status/tags
5. Save and return with visible state updates

## 5. Design System Contract (Global)

Layout:
- Max width: 1200-1280
- Page horizontal padding: desktop 24-32, mobile 16
- Section spacing: 16/20/24 tiered rhythm

Components:
- Button height: 40 (default), 32 (small), 48 (large)
- Input/select height: 40
- Card radius: 14-18
- Card padding: 16-20
- Card shadow: subtle, single system shadow

State coverage:
- hover / active / focus-visible / disabled / loading / empty / error

Visual tone:
- Soft blue-violet + pale pink + gray-white
- Lightweight glass/card feel
- Avoid admin-dashboard look

## 6. Routing Contract (Web)

Proposed routes:
- /dashboard
- /library
- /library/[category]
- /detail/[category]/[id]
- /edit/[category]/[id]
- /create/[category]
- /settings

Rules:
- Every nav entry must resolve.
- Detail back action returns to source context.
- No dead links or blank pages; unfinished pages must have meaningful empty state.

## 7. Page-by-Page Spec Template (To fill with you)

For each page we will lock:
1. Primary user intent
2. Required modules/sections
3. Core actions/buttons
4. Field-level constraints/validation
5. Empty/error/loading behavior
6. Entry/exit navigation paths

### 7.1 Dashboard (TBD with user)
- Intent:
- Sections:
- KPIs:
- Quick actions:
- Content cards:

### 7.2 Library (TBD with user)
- Intent:
- Category tabs behavior:
- Card schema:
- Filters/sort/search:
- Bulk actions:

### 7.3 Detail (TBD with user)
- Intent:
- Header metadata:
- Progress/status controls:
- Related content:
- Edit/delete/archive actions:

### 7.4 Add/Edit (TBD with user)
- Intent:
- Required fields:
- Optional fields:
- Validation rules:
- Save/cancel behavior:

### 7.5 Settings (TBD with user)
- Intent:
- Theme/language/preferences:
- Data import/export:
- Risk actions (clear/reset):

## 8. Testing and Quality Gate

Phase 1 testing baseline:
- Unit: utility/data transforms
- Component: core interactive components
- E2E: critical user journey
  - create item -> open detail -> update progress -> return list reflects changes

Done criteria for Web MVP:
- All planned routes reachable
- No obvious interaction dead zones
- Responsive baseline (desktop/mobile)
- No blocking TypeScript/build errors

## 9. Execution Plan (High level)

1. Initialize Next.js project skeleton under this repo
2. Build global design tokens and layout shell
3. Implement routes and placeholder pages with complete state handling
4. Implement Dashboard and Library first
5. Implement Detail and Add/Edit
6. Implement Settings
7. Add test baseline and CI scripts
8. Review and freeze for Android phase mapping

## 10. Open Decisions Requiring User Input

1. Whether Discover/Calendar appears in MVP nav from day 1
2. Exact fields per category (Anime/Comic/Novel/Game/Goods)
3. Progress model per category (episode/chapter/volume/hours/owned count)
4. Scoring model (5-star, 10-point, custom)
5. Tag system and custom status vocabulary

---

## 11. Dashboard Decisions Locked (from user)

### 11.1 Layout
- Use **two-column** layout:
  - Left: persistent sidebar navigation
  - Right: main content area (all widgets inside)
- Do not copy reference site's exact module buttons; keep only modules relevant to our product.

### 11.2 Hero / Carousel
- Dashboard top section includes a large carousel.
- Carousel supports:
  - user-customized image set
  - default fallback recommendation set (anime/game)

### 11.3 Core Dashboard Content
- Statistics:
  - weekly/monthly watch time
  - episode count statistics
- Collection snapshots:
  - per-module recent progress summary
  - recently watched anime

### 11.4 Optional Inspirations Adopted
- Learn from reference card grid arrangement (visual rhythm, spacing, cover-first card structure)
- Include "today airing / today updates" style module as optional content block
- Keep implementation product-specific; no blind UI cloning

### 11.5 Navigation finalization
- Keep existing project-style entry set, but **Settings must be a standalone top-level nav item**.
- Final primary nav for Web MVP:
  - 首页
  - 模块
  - 发现
  - 日历
  - 我的
  - 设置

### 11.6 Carousel default
- Default carousel size: **3 slides**.

## 12. Detail Page Data Mapping (from legacy DB)

### 12.1 Shared base fields (all modules)
From `content_item` + `progress_record`:
- id
- module_type (`anime/comic/novel/game/goods/realWorld/creation`)
- title / sub_title
- status (`in_progress/completed/dropped/backlog`)
- source_type / source_id
- cover_url
- notes
- favorite
- created_at / updated_at
- progress: current_value / total_value / unit_label / last_progress_at

### 12.2 Module-specific fields (existing)
- game:
  - platform
  - playtime_minutes
  - progress_text
  - completion_status
  - last_played_at
- goods:
  - goodsQuantity (legacy stored via notes parsing `quantity=N`)
- realWorld / creation:
  - album_meta: album_date / location / tags_json
- media assets:
  - image_path / thumbnail / image_note / captured_at / exif_json

### 12.3 New Detail capabilities requested by user
1. 评论区（item-level discussion）
2. 带图注截图（记录情感、上下文）
3. 用户评分 + 模块内红黑榜（基于评分自动排序）

### 12.4 Detail render rule
- Base info block always shown
- Module-specific block rendered by `module_type`
- New social-memory blocks (comment/screenshot/rating) shared across all content modules

### 12.5 Proposed new local-first entities (Web MVP)
- `item_comment`
  - id, item_id, body, mood(optional), created_at, updated_at
- `item_moment`
  - id, item_id, image_uri, caption, mood_tag, created_at
- `item_rating`
  - item_id, score, rated_at, note(optional)

### 12.6 Ranking derivation rule (red/black list)
- Per module ranking source: `item_rating.score`
- Red list: highest scored items (Top N)
- Black list: lowest scored items (Bottom N)
- tie-breaker: latest rated_at first

## 13. Legacy UI Audit Notes (Detail / Module / AddEdit)

### 13.1 Legacy Detail page sections (current Flutter)
Observed section order:
1. Header (cover/title/status/favorite)
2. Info section (source/sourceId/addedAt + goods quantity)
3. Status section
4. Progress section
5. Game section (conditional)
6. Reading notes section (if notes exists)
7. Related placeholder
8. Comments placeholder

### 13.2 Legacy module field behavior
- anime/comic/novel are all treated as progress-modules in shared logic
- progress unit currently has rough mapping in UI:
  - anime -> 集
  - comic/novel -> 卷 (too coarse for new design)
- add/edit currently uses common progress fields `currentValue` + `totalValue`

### 13.3 Legacy gaps to fix in rebuild
1. Per-module field granularity is insufficient (comic/novel need separate semantics)
2. Comments are placeholders, not true private moment diary
3. Rating and module leaderboard do not exist
4. Related section is placeholder; no real external recommendation integration

### 13.4 Rebuild policy confirmed
- Not all modules share the same detail schema.
- Design must be page-by-page and module-by-module.
- Keep old project as baseline, then evolve with your new ACGN diary/ranking requirements.
