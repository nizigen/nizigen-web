# Nizigen Web MVP Detailed Spec

Date: 2026-05-08
Status: Draft-Ready (based on confirmed discussion)
Scope: Web first (Next.js + TypeScript + Tailwind), Android later

---

## 1. Product Direction

### 1.1 Goal
Build a modern ACGN recording product on Web first, with:
- Unified visual system
- Smooth navigation and interactions
- Module-specific detail modeling (not one schema for all)
- Strong personal diary feeling (Moments + screenshots + rating)

### 1.2 Core Principles
- Keep overall page layout style consistent across modules
- Differentiate mainly by field semantics and interaction details
- Avoid irrelevant copied modules from reference products
- No dead links, no blank pages, no fake interactions
- Reference-only design adoption rule:
  - external UI samples are visual/interaction reference only
  - do NOT import any entry/module/action not defined in this spec IA/routing contract
  - if a reference contains extra sections, map them to existing project modules or drop them
  - route/nav authority is this spec (Section 2), not reference screenshots

### 1.3 Tech Decisions
- Framework: Next.js + TypeScript + Tailwind
- Data strategy (Phase 1): Mock + local persistence
- Album cloud semantics in MVP: use a mock cloud adapter to simulate upload/verify/cleanup lifecycle
- External source strategy: source adapter interface + 1 default source
- Manga discover default source: Bangumi API (metadata/discover only)

---

## 2. Global IA, Routing, and Navigation

### 2.1 Primary Navigation (Top-level)
- 首页 (Dashboard)
- 内容库 (Library)
- 发现 (Discover)
- 日历 (Calendar)
- 朋友圈 (Circle)
- 相册 (Album)
- 我的 (Mine)
- 设置 (Settings)  // standalone entry (NOT inside Mine)

### 2.2 Routing Contract
- `/dashboard`
- `/library`
- `/library/[category]`
- `/discover`
- `/calendar`
- `/circle`
- `/album`
- `/mine`
- `/settings`
- `/share/circle/[shareId]`
- `/detail/[module]/[id]`
- `/edit/[module]/[id]`
- `/create/[module]`

Rules:
- Every nav item must route to a valid page.
- Detail back action returns to the previous logical context.
- Unfinished pages must still have meaningful empty states.
- IA compliance rule:
  - no additional top-level nav items may be introduced unless spec is explicitly updated
  - no hidden/side entry may bypass this routing contract for MVP

---

## 3. Global UI System

### 3.1 Layout
- Two-column shell for desktop:
  - Left: fixed sidebar nav
  - Right: main content
- Mobile: nav collapses to top/bottom pattern (to be finalized later)

### 3.2 Spacing and Size
- Content max width: 1200-1280
- Horizontal padding: 24-32 desktop, 16 mobile
- Section gaps: 16/20/24 scale
- Card radius: 14-18
- Card padding: 16-20
- Input/Button height: 40 default

### 3.3 Visual Style
- Soft blue-violet + pale pink + gray-white
- Clean, subtle card shadows
- Cover-first card layout for ACGN assets
- Avoid heavy dashboard/admin look

### 3.4 Interaction States (must exist)
- hover
- active
- focus-visible
- selected
- disabled
- loading
- empty
- error

---

## 4. Shared Data Model Baseline (Legacy-aligned)

From legacy project:
- `content_item` base: title/subtitle/status/source/cover/notes/favorite/timestamps
- `progress_record`: current/total/unit/status/last_progress
- `media_asset`: image_path/thumbnail/image_note/captured_at/exif
- module enum: anime/comic/novel/game/goods/(others deferred)

New Web additions (required by discussion):
- `item_moment` (private diary-like entries)
- `item_rating` (10-point, precision 0.1)
- tags standardization for anime/comic/novel
- multi-user ownership baseline:
  - all persisted entities must include `ownerUserId`
  - audit-sensitive entities should include `createdByUserId` and `updatedByUserId`
  - all read/write queries are owner-scoped by default unless explicitly public-projected

---

## 5. Dashboard Spec (Approved)

### 5.1 Layout
Two-column app shell + Dashboard main content blocks.
Do NOT copy irrelevant reference buttons/modules.

### 5.2 Blocks
1. Hero Carousel (large)
2. Stats block
3. Collection snapshots
4. Recently watched anime (horizontal strip)
5. Today airing/update timeline

### 5.3 Hero Carousel
- Default slide count: 3
- Source rule:
  - Use user-custom images first
  - If less than 3, fill with system recommendations

### 5.4 Stats
- Show both weekly and monthly together
- Metrics:
  - watch duration
  - episode count

### 5.5 Collection Snapshot
- Show recent records per module
- Count: 3 items per module

### 5.6 Recent Anime
- Horizontal poster row
- Card: cover + title + progress
- Horizontal scroll interaction

### 5.7 Today Airing/Updates
- Timeline list
- Item format: time + title + episode index

---

## 6. Library Spec (Approved)

### 6.1 Entry and Flow
- Default entry: aggregated overview page (not direct anime)
- Then user enters category page

### 6.2 Aggregated Overview
- Per-category preview count: 6 cards

### 6.3 Category Page
- Default sort: recent updated
- User can change sorting preference

### 6.4 Filters
- status
- tags
- score range
- year

### 6.5 Card Design
- Vertical poster card (cover-first)
- Card fields:
  - title
  - current progress
  - status
  - score

### 6.6 Card Action
- Click -> Detail page

### 6.7 Ranking (from rating)
- Per module leaderboard generated from user ratings:
  - Red list Top 10
  - Black list Bottom 10

---

## 7. Detail Page: Shared Frame

### 7.1 Shared Layout (all modules)
- Keep same page composition/style across modules
- Differences should be mostly field semantics

### 7.2 Shared Regions
1. Header info
2. Progress/Status action area
3. Recommendation area
4. Moments area (private diary)

### 7.3 Header Common Fields
- title
- subtitle
- status
- progress summary
- user rating
- favorite toggle
- tags
- source metadata

### 7.4 Rating
- 10-point scale
- precision: 0.1
- control: slider + numeric input

### 7.5 Moments (shared rule)
- Private personal entries (not social comments)
- No external user interaction
- Binding is optional
- Supports pure text / image-only / combined

---

## 8. Detail-Anime Spec (Approved)

### 8.1 Header + Main
- Shared header fields + tags/source
- Body order (final):
  1. Progress area
  2. Moments
  3. Today airing / recommendation

### 8.2 Progress
- Controls: `-1 / +1` + manual input
- Anchor unit for anime moments: episode index only (no timestamp)

### 8.3 Moments
- Anchor optional
- Can bind episode and screenshot simultaneously
- Sorting: switchable (newest / episode order)
- Create form fields:
  - episode (optional)
  - text content
  - multiple screenshots
  - caption per screenshot
  - mood tag

---

## 9. Detail-Comic Spec (Approved)

### 9.1 Shared Layout
Use same layout as Anime Detail.

### 9.2 Progress semantics
- Section title: 阅读进度
- Fields:
  - current chapter (required)
  - current volume (optional)
  - total chapters (optional)
  - status
- Defaults:
  - volume = 0
  - chapter = 1
- Interaction:
  - dual controls for volume and chapter

### 9.3 Info extensions
- include author field (if available)
- include tags

### 9.4 Moments
- Optional anchor
- Anchor structure: volume (optional) + chapter
- No page-level anchor
- Screenshot + caption supported

### 9.5 Recommendation
- External-driven (Bangumi metadata/discover chain)

---

## 10. Detail-Novel Spec (Approved)

### 10.1 Shared Layout
Use same layout as Anime/Comic.

### 10.2 Progress semantics
- Unit: volume + chapter
- Default values:
  - volume = 1
  - chapter = 1

### 10.3 Moments
- Same as Comic (optional anchor + screenshot support)

### 10.4 Info extensions
- include author
- include tags
- metadata storage strategy: structured metadata JSON (phase 1)

---

## 11. Detail-Game Spec (Approved)

### 11.1 Shared Layout
Use same detail layout baseline.

### 11.2 Progress semantics
- Main progress text (e.g. chapter/quest)
- playtime minutes

### 11.3 Moment anchor
- chapter/quest text (optional)
- screenshot support

### 11.4 Platform
- multi-platform supported
- UI control:
  - preset platform multi-select tags
  - custom platform input

---

## 12. Detail-Goods Spec (Approved)

### 12.1 Positioning
Legacy goods model is minimal; Web rebuild defines a richer but practical schema.

### 12.2 Field depth
Use standard-depth goods fields.

### 12.3 Required fields
- character (required)
- price (required)

### 12.4 Optional fields
- quantity (optional, default 1)
- manufacturer
- IP origin
- series line
- JAN code
- channel
- condition fields
- tags
- source metadata

### 12.5 Price
- single numeric value + currency
- default currency: CNY
- currency selectable

### 12.6 Status
Goods-specific status enum:
- 想入
- 已入手
- 已出手
- 暂缓

### 12.7 Moments
- image-based moments (screenshot/photos)
- with caption + diary text

---

## 13. Discover Spec (Approved)

### 13.1 Scope and positioning
- Discover is metadata/discovery only.
- No online reading/playback feature in Discover.
- Main flow: discover -> preview -> import confirmation -> write into target module.

### 13.2 IA and routing
- Entry:
  - `/discover` redirects to last visited discover module.
  - first visit default: `/discover/anime`
- Module routes:
  - `/discover/anime`
  - `/discover/comic`
  - `/discover/novel`
  - `/discover/game`
  - `/discover/goods`
- Common page structure:
  1. Header (title/description/source switch/search)
  2. Filter bar (module-specific filters in shared container)
  3. Result zone (grid/list + paging)
  4. Optional info rail (source/import hints)
- Rule:
  - no cross-module mixed feed
  - each module owns its own query cache/state/error handling

### 13.3 Source strategy by module
- Source pattern: unified orchestrator + per-module source adapters.
- Anime:
  - Bangumi
  - AniList (ANIME)
- Comic:
  - Bangumi
  - AniList (MANGA)
- Novel:
  - Bangumi only
  - VN is NOT in novel; VN belongs to game module discover chain
- Game:
  - Steam
  - IGDB
- Goods:
  - Bangumi (IP/character/work clue)
  - image-search adapter (`ImageSearchProvider`) for candidate clues only
  - no model-based recognition in phase 1
  - import requires manual confirmation

### 13.4 Unified discover data contract
- Shared item model:
  - `module`
  - `source`
  - `sourceItemId`
  - `title`
  - `subtitle` (optional)
  - `coverUrl` (optional)
  - `summary` (optional)
  - `tags[]`
  - `score` (optional, normalized display scale)
  - `releaseDate` (optional)
  - `meta` (module extension fields)
  - `actions` (`preview/import/open_source/image_search`)
  - `provenance` (`sourceName/sourceUrl/fetchedAt`)
- Module `meta` extensions:
  - anime: `episodes/season/studio/format`
  - comic: `chapters/volumes/author/publisher/format`
  - novel: `volumes/author/imprint/isbn?`
  - game: `platforms[]/developers[]/publishers[]/playModes[]`
  - goods: `ipTitle/characterNames[]/brand/series/priceHint/imageSearchEvidence[]`
- Import minimum payload:
  - required: `module/title/source/sourceItemId`
  - recommended: `coverUrl/subtitle/tags/summary`
  - optional: module `meta`

### 13.5 Interaction and state machine
- Common states:
  - `idle`
  - `loading`
  - `ready`
  - `empty`
  - `error`
  - `paging`
  - `previewing`
  - `importing`
  - `import_success`
  - `import_error`
- Interaction rules:
  - module switch: reset active source/filter; restore module-local history cache
  - source switch: clear current results and run new query
  - search submit: snapshot = `query + source + filters + sort`
  - pagination enabled only when source supports it
  - import idempotency key: `ownerUserId + module + source + sourceItemId`
  - duplicate import prompts "already exists, update or keep"
- Error handling:
  - network error: retry action
  - rate limit: cooldown hint
  - single-item mapping error: degrade that card only
  - import error: keep preview/inputs, no context loss

### 13.6 Component and adapter breakdown
- Page components:
  - `DiscoverPageShell`
  - `DiscoverModuleHeader`
  - `DiscoverSourceSwitch`
  - `DiscoverSearchBar`
  - `DiscoverFilterBar`
  - `DiscoverResultGrid`
  - `DiscoverResultCard`
  - `DiscoverPreviewDrawer` (or dialog)
  - `DiscoverImportConfirmDialog`
  - `DiscoverStatePanel` (loading/empty/error)
- Orchestration/data layers:
  - `DiscoverController`
  - `DiscoverService`
  - `SourceAdapter`
  - `DiscoverItemMapper`
- Adapter list (phase 1):
  - `AnimeBangumiAdapter`
  - `AnimeAnilistAdapter`
  - `ComicBangumiAdapter`
  - `ComicAnilistAdapter`
  - `NovelBangumiAdapter`
  - `GameSteamAdapter`
  - `GameIgdbAdapter`
  - `GoodsBangumiAdapter`
  - `GoodsImageSearchAdapter` (provider abstraction)

### 13.7 Responsive behavior
- Breakpoints:
  - mobile `<640`
  - tablet `640-1023`
  - desktop `1024-1439`
  - wide `>=1440`
- Grid columns:
  - mobile: 2
  - tablet: 3
  - desktop: 4
  - wide: 5
- Responsive rules:
  - mobile: source switch horizontal scroll; search/filter collapsible
  - desktop+: full header/filter exposed; preview prefers right drawer
  - clickable target min size: 44px
  - image failure always has placeholder + text fallback

---

## 14. Interaction Logic and State Rules

### 14.1 Save / Cancel
- Save writes local persistence immediately
- Cancel reverts unsaved edits
- Dirty-state prompt on leave with unsaved changes

### 14.2 Empty/Error
- No blank zones
- Every section has explicit fallback copy + action

### 14.3 Clickability
- Every clickable element has clear visual feedback
- Keyboard focus styles required for all controls

### 14.4 Data freshness
- Local-first updates reflected immediately in UI
- Derived views (rankings/stats) recompute after write
- Multi-user guardrail:
  - all default data access paths must enforce owner scope automatically
  - any cross-user output must be explicit readonly projection via share contracts

---

## 15. Legacy Alignment and Upgrade Notes

### 15.1 Legacy constraints identified
- goods quantity currently encoded in notes (`quantity=N`) in old project
- comments/recommendation placeholders exist but are not real features
- comic/novel progress semantics are too coarse in old UI

### 15.2 Rebuild upgrade policy
- Keep base schema compatibility where useful
- Introduce module-specific metadata extensions
- Avoid old placeholders; implement real feature behavior

---

## 16. Mine Spec (Approved)

### 16.1 Positioning
- Mine is a personal ACG identity page:
  - private profile for self
  - share mode for public-facing identity card
- It should represent user's "ACG density" through structured display.

### 16.2 IA and routing
- Routes:
  - `/mine` (private default)
  - `/mine/share` (public/share view)
- Page shape:
  - single long-scroll page
- Section order:
  1. Hero Profile
  2. Persona Highlights
  3. External Showcase
  4. Favorites Board
  5. ACG Scope
  6. Share Controls

### 16.3 Share policy
- Dual-mode rule:
  - private mode: full content + edit controls
  - share mode: only public whitelist sections
- Default public policy:
  - show: profile public subset, persona highlights, external showcase, favorites board, ACG scope
  - hide: private notes, internal timeline, editing traces

### 16.4 Data contract
- `MineProfile`
  - `ownerUserId`
  - `displayName/avatarUrl/headline/bio/identityTags[]/favoriteQuote?`
- `PersonaResult` (display top 3)
  - `ownerUserId`
  - `title/summary/matchCharacter/score?/sourceType/sourceUrl?/evidence?`
  - source types: internal quiz or external result
- `ExternalShowcaseCard` (single primary card)
  - `ownerUserId`
  - `title/url/coverImageUrl?/note/updatedAt`
  - examples: oshigrid/acgti links + result snapshot
- `FavoritesBoard`
  - `ownerUserId`
  - `favoriteCharacters[]`
  - `favoriteIps[]`
  - `favoriteGenres[]`
  - `favoriteCreators[]` (optional)
- `AcgScopeSnapshot`
  - `ownerUserId`
  - `radarDimensions` (anime/comic/novel/game/goods)
  - `radarScores` (0-100)
  - `scopeTags[]`
  - `scopeNote?`
- `SharePolicy`
  - `ownerUserId/shareEnabled/publicSections[]/hideSensitiveByDefault/shareId`
  - `shareId` must be non-enumerable token, not user-readable slug

### 16.5 Interaction and state machine
- Core flow:
  1. load private profile
  2. edit profile/favorites/scope
  3. maintain persona highlights (top 3)
  4. maintain one external showcase card
  5. configure public whitelist
  6. preview and publish share view
- States:
  - `loading_profile`
  - `ready_private`
  - `editing_section`
  - `saving_section`
  - `save_success`
  - `save_error`
  - `share_preview`
  - `share_published`
  - `share_disabled`
- Rules:
  - per-section save (not full-page hard submit)
  - external URL soft-validation (warn but allow save)
  - persona entries >3 show latest 3
  - share preview updates immediately from whitelist changes
  - private/share view toggle must preserve edit context

### 16.6 Components and responsive behavior
- Components:
  - `MinePageShell`
  - `MineHeroSection`
  - `MinePersonaSection`
  - `MineExternalShowcaseCard`
  - `MineFavoritesBoard`
  - `MineScopeRadarSection`
  - `MineSharePolicyPanel`
  - `MineSharePreviewCard`
  - `MineStatePanel`
- Data/orchestration:
  - `MineController`
  - `MineService`
  - `PersonaSourceAdapter`
  - `ShareViewComposer`
- Responsive:
  - mobile `<640`: single-column long scroll, favorites horizontal card rail
  - tablet `640-1023`: enhanced single-column with optional small side-by-side blocks
  - desktop `>=1024`: main content + right-side share preview rail
  - min touch target: 44px
  - avatar/cover load fallback required

---

## 17. Calendar Spec (Approved)

### 17.1 Positioning and scope
- Calendar is an aggregated timeline page, not an editing center.
- It must show both:
  - Past axis: user record history
  - Future axis: upcoming updates from followed content
- Calendar does not duplicate write flows from detail/edit pages.

### 17.2 IA and routing
- Route:
  - `/calendar`
- Entry behavior:
  - desktop: dual-column view by default
  - mobile: axis tab view by default (`past` / `future`)
- URL state:
  - `/calendar?axis=past|future`
  - `/calendar?date=YYYY-MM-DD`
  - `/calendar?view=month|agenda`
- Common page structure:
  1. Header (title/date jump/view switch/refresh)
  2. Left calendar navigator (month grid + selected date)
  3. Axis timelines (desktop dual columns or mobile tab)
  4. Event preview drawer (right side on desktop, bottom sheet on mobile)

### 17.3 Data contract and fields
- `CalendarEvent` (normalized)
  - `id`
  - `ownerUserId`
  - `axis` (`past` | `future`)
  - `module` (`anime` | `comic` for future axis; past can include all module records)
  - `eventType`
  - `itemId` (internal content id, if mapped)
  - `title`
  - `subtitle?`
  - `coverUrl?`
  - `occurAt` (event datetime)
  - `occurDate` (YYYY-MM-DD, for date grouping)
  - `source` (`internal` | external source id)
  - `sourceItemId?`
  - `payload` (event-specific extension JSON)
  - `isUserAdjusted` (future axis override flag)
  - `provenance` (`fetchedAt/sourceUrl?`)
- Past axis event types:
  - `progress_updated`
  - `moment_created`
  - `discover_imported`
- Future axis event types:
  - `airing_release` (anime)
  - `chapter_release` (comic)
- Future aggregation unit:
  - key = `module + sourceItemId(or title fallback) + occurDate`
  - merged row supports expandable source details

### 17.4 Interaction rules
- Two-axis rule:
  - past and future are separated views, never mixed in one list.
- Synchronization:
  - past axis is read-only aggregation from system records and updates in near real-time.
  - future axis syncs from external sources and supports manual single-event datetime override.
- Default interactions:
  - click row -> open preview drawer
  - drawer action -> jump to `/detail/[module]/[id]` when mapped
  - future row supports:
    - `refresh from source`
    - `adjust datetime`
    - `reset to source time`
- Calendar write policy:
  - no direct "create record" in calendar
  - no duplicated progress/moment creation form inside calendar

### 17.5 State machine and error handling
- Core states:
  - `loading_calendar`
  - `ready_dual_axis`
  - `switching_date`
  - `switching_axis` (mobile)
  - `syncing_future`
  - `preview_open`
  - `adjusting_future_event`
  - `save_adjust_success`
  - `save_adjust_error`
  - `empty_past`
  - `empty_future`
  - `calendar_error`
- Error rules:
  - external sync failure does not block past axis rendering
  - single event mapping failure degrades that row only
  - manual adjust failure keeps form context and original value visible
  - all empty/error states must include clear retry/navigation actions

### 17.6 Components and orchestration
- Page components:
  - `CalendarPageShell`
  - `CalendarHeaderBar`
  - `CalendarMonthNavigator`
  - `CalendarAxisTabs` (mobile)
  - `CalendarPastTimeline`
  - `CalendarFutureTimeline`
  - `CalendarEventGroupCard`
  - `CalendarEventRow`
  - `CalendarEventPreviewDrawer`
  - `CalendarFutureAdjustDialog`
  - `CalendarStatePanel`
- Data/orchestration:
  - `CalendarController`
  - `CalendarService`
  - `CalendarEventNormalizer`
  - `CalendarPastAggregator`
  - `CalendarFutureSyncService`
  - `CalendarFutureMergeService`

### 17.7 Responsive behavior
- Breakpoints:
  - mobile `<640`
  - tablet `640-1023`
  - desktop `>=1024`
- Desktop:
  - left: month navigator
  - center-left: past axis timeline
  - center-right: future axis timeline
  - right overlay/drawer for event preview
- Mobile:
  - top date/month controls + axis tabs
  - one axis list visible at a time
  - preview opens as bottom sheet
- Shared rules:
  - min touch target 44px
  - event rows must keep cover/title/time visible without truncating critical identity
  - date selection keeps axis context (no forced reset to another axis)

---

## 18. Settings Spec (Approved)

### 18.1 Positioning
- Settings is the centralized control plane for app behavior, account, data, source, and storage policies.
- Mine remains identity-facing; Settings remains system/configuration-facing.

### 18.2 IA and routing
- Route:
  - `/settings`
- Desktop layout:
  - left category nav + right detail panel
- Mobile layout:
  - category list -> section detail page pattern
- Shell context rule:
  - when Settings is entered from sidebar and sidebar active state is visible, do not render a redundant top banner that only repeats module name/intro
  - keep orientation via sidebar highlight + in-panel section headings
- Categories (MVP):
  1. `General`
  2. `Appearance`
  3. `Notifications`
  4. `Data & Backup`
  5. `Discover Sources`
  6. `Account & Security`
  7. `Cloud Storage`

### 18.3 Account and sync policy
- Account model (MVP):
  - email login
  - logout
  - session management
  - basic profile (display name/avatar)
  - OAuth/2FA deferred
- Cross-device sync conflict policy:
  - `last_write_wins` based on `updated_at`
- Session rules:
  - current device visible
  - optional "logout other devices"

### 18.4 Notifications
- Notification scope (MVP):
  - future update notifications (anime/comic)
  - daily summary
  - system messages (version/maintenance)
- Delivery channel:
  - in-app notification center only
- Controls:
  - master enable/disable
  - per-type toggles
  - quiet hours window

### 18.5 Data & backup
- MVP capabilities:
  - manual export JSON
  - manual import JSON
  - clear local cache
- Safety:
  - import pre-check with schema/version hint
  - clear-cache confirmation required
  - post-import result summary (created/updated/skipped)

### 18.6 Discover sources
- Source controls:
  - per-module source priority ordering
  - source enable/disable
  - source health/status hint
- Rules:
  - changes apply to subsequent discover queries
  - does not rewrite already imported items
  - this section only manages metadata discovery sources (e.g. Bangumi/AniList)
  - no storage-account binding entry is exposed here

### 18.7 Cloud storage (normal + NSFW split)
- Storage model:
  - normal data storage providers:
    - `Quark`
    - `Baidu Netdisk`
  - NSFW storage provider:
    - separate dedicated provider binding (`nsfwCapable = true`)
- Policy:
  - normal and NSFW storage accounts are isolated in configuration
  - NSFW media never falls back to normal storage providers implicitly
  - default lane is normal storage; NSFW lane is entered only by explicit manual switch
  - when item is switched to NSFW, only new uploads use NSFW provider (no historical file migration in MVP)
- Controls:
  - bind/unbind provider account
  - connection test
  - default target selection (normal/nsfw lanes separately)

### 18.8 Data contract and state machine
- `SettingsProfile`
  - `ownerUserId`
  - `general`
  - `appearance`
  - `notifications`
  - `dataBackup`
  - `discoverSources`
  - `accountSecurity`
  - `cloudStorage`
- `CloudStorageConfig`
  - `ownerUserId`
  - `normalProviders[]` (`quark` | `baidu`)
  - `nsfwProvider` (single binding in MVP)
  - `defaultNormalTarget`
  - `defaultNsfwTarget`
  - `classificationPolicy` (`normal_default_manual_nsfw`)
- States:
  - `loading_settings`
  - `ready`
  - `editing_section`
  - `saving_section`
  - `save_success`
  - `save_error`
  - `binding_storage`
  - `binding_error`
  - `importing_backup`
  - `import_error`

### 18.9 Components and responsive behavior
- Components:
  - `SettingsPageShell`
  - `SettingsCategoryNav`
  - `SettingsSectionPanel`
  - `SettingsAccountPanel`
  - `SettingsNotificationPanel`
  - `SettingsBackupPanel`
  - `SettingsSourcePanel`
  - `SettingsCloudStoragePanel`
  - `SettingsStatePanel`
- Responsive:
  - mobile `<640`: category list -> section detail, sticky section title/actions
  - tablet `640-1023`: compact two-pane where possible
  - desktop `>=1024`: stable left nav + right panel
  - min touch target 44px
- Shared page-title constraint:
  - default module pages (including `/settings`) should avoid duplicated top-level module name+intro strip when it only repeats nav context
  - deeper pages (`/detail`, `/create`, `/edit`) may keep explicit page title

---

## 19. Open Items (Not finalized yet)

1. final mobile breakpoints and small-screen interaction details

---

## 20. Circle and Album Spec (Approved)

### 20.1 Circle Module (朋友圈)
- Positioning and scope:
  - personal image-text recording feed with "write once, distribute to social platforms" as core value
  - circle is record/distribution-oriented, not relationship-graph social networking
  - no friend graph, no public square, no auto-send to third-party platform in MVP
- Route and URL contract:
  - route: `/circle`
  - query:
    - `view=list|grid` (default `list`)
    - `filter=all|with_media|text_only|bound_item`
    - `module=all|anime|comic|novel|game|goods`
    - `tag=<tagName>`
    - `month=YYYY-MM`
  - deep-link anchor: `#post-<id>`
  - back rule: preserve scroll + filters when returning from detail pages
- IA:
  1. top action bar (composer entry + filters + view switch)
  2. feed timeline zone (descending by create time)
  3. side utility rail/drawer (tag filters + month archive)
- Data contract:
  - `CirclePost`
    - `id`
    - `ownerUserId`
    - `createdByUserId`
    - `contentText` (0-2000, optional if media exists)
    - `visibility` (MVP default `private`; external share does not change internal visibility)
    - `mood?` (`happy|calm|sad|excited|tired`)
    - `tags[]` (max 10)
    - `createdAt`
    - `updatedAt`
    - `boundItem?`:
      - `module`
      - `itemId`
      - `itemTitleSnapshot`
      - `itemCoverSnapshot?`
    - `media[]` (0-9)
  - `CircleMedia`
    - `id`
    - `postId`
    - `ownerUserId`
    - `assetUrl`
    - `thumbnailUrl`
    - `width`
    - `height`
    - `caption?`
    - `orderIndex`
  - `CircleSharePayload`
    - `postId`
    - `ownerUserId`
    - `shareMode` (`raw` | `card`)
    - `cardStyle` (`auto_mixed`)
    - `exportText`
    - `exportImages[]`
    - `shareId?` (for public readonly landing)
    - `shareLandingMode` (`none` | `public_readonly`)
    - `generatedAt`
- Media source and album sync policy:
  - circle image picker uses dual entry:
    - select from Album asset library
    - local temporary upload
  - any image used for circle posting is synced into Album assets automatically
  - Album-uploaded images are immediately reusable by Circle
  - dedupe follows Album strict hash policy (defined in Album section)
- Feed interaction rules:
  - create post:
    - open composer dialog/sheet
    - edit text + pick images + optional bound item + tags/mood
    - optimistic insert at top after success
  - edit post:
    - editable: text/tags/mood/visibility/media order and deletion
  - delete post:
    - confirm before delete + 5-second undo toast
  - media viewer:
    - open fullscreen/lightbox with swipe/keyboard navigation
  - bound item:
    - click bound card -> `/detail/[module]/[id]`
- Share interaction (MVP core):
  - entry: post action `share`
  - share mode:
    - `raw`: original text + original images
    - `card`: generated card image then share
  - card style: `auto_mixed`
    - with bound item -> record-style card (cover + progress/rating + short comment)
    - without bound item -> diary-poster card (hero image + text + time + mood)
  - platform delivery:
    - use system share sheet to send to WeChat/QQ/others
    - final send action is completed by user on target platform
  - optional public landing:
    - can generate readonly public page at `/share/circle/[shareId]`
    - landing must expose only whitelisted post data
  - failure downgrade:
    - card generation failure -> fallback to `raw`
    - share sheet launch failure -> fallback actions: copy text + save images
- Public share field whitelist (`/share/circle/[shareId]`):
  - allowed:
    - post render payload:
      - `contentText` (after optional user edit for share)
      - `media[]` public derivative URLs (watermarked/size-limited variants)
      - `mood?`
      - `tags[]` (user-approved subset)
      - `boundItem.itemTitleSnapshot?`
      - `boundItem.module?`
      - `createdAt` (display-level precision)
    - share metadata:
      - `shareId`
      - `shareLandingMode`
      - `generatedAt`
  - forbidden (must never be exposed):
    - identity and ownership:
      - `ownerUserId`
      - `createdByUserId`
      - internal account/profile identifiers
    - internal storage/runtime:
      - `assetUrl` origin/private storage keys
      - `storageKey`
      - dedupe `hash`
      - any internal DB ids except opaque `shareId`
    - private context:
      - edit history and moderation traces
      - hidden/private tags
      - internal notes and source provenance not explicitly approved
  - transform and safety rules:
    - all media URLs in public share must be signed/derived URLs with expiry or CDN aliasing
    - timestamp precision should avoid leaking fine-grained activity patterns (e.g. minute-level optional)
    - if a bound item is private/deleted, render plain text fallback without deep-linking
    - share revoke must invalidate landing immediately
- State machine:
  - page states:
    - `loading`
    - `ready`
    - `empty`
    - `error`
    - `loading_more`
  - composer states:
    - `drafting`
    - `submitting`
    - `submit_success`
    - `submit_error`
  - edit/delete states:
    - `editing`
    - `saving`
    - `save_error`
    - `deleting`
    - `delete_success`
    - `delete_error`
  - share states:
    - `preparing_share`
    - `share_ready`
    - `share_sheet_opened`
    - `share_cancelled`
    - `share_failed`
  - error rules:
    - submit failure keeps draft and selected media
    - single-media upload failure is per-item retryable
    - share cancel does not alter post state
- Components and services:
  - page/components:
    - `CirclePageShell`
    - `CircleComposerEntry`
    - `CircleFilterBar`
    - `CircleFeedList`
    - `CirclePostCard`
    - `CircleMediaGrid`
    - `CircleImageViewer`
    - `CirclePostEditorDialog`
    - `CircleShareActionSheet`
    - `CircleStatePanel`
  - orchestration/services:
    - `CircleController`
    - `CircleService`
    - `CircleDraftStore`
    - `CircleShareService`
    - `CircleCardRenderer`
    - `CircleSharePayloadBuilder`
- Responsive behavior:
  - breakpoints:
    - mobile `<640`
    - tablet `640-1023`
    - desktop `>=1024`
  - layout:
    - mobile: single-column feed + collapsed filters + sticky composer entry
    - tablet: single-column feed + horizontal filter strip
    - desktop: feed + right-side utility rail
  - interaction:
    - min touch target 44px
    - mobile viewer supports gesture close
    - desktop viewer supports `Esc` close
    - long text collapses at 3 lines with expand/collapse
- Relationship with Moments and Detail pages:
  - moments in detail page are item-scoped context notes
  - circle is cross-item global timeline
  - optional bridge:
    - detail moment creation can expose "also publish to circle" toggle
  - snapshot policy:
    - bound item title/cover uses post-time snapshot and does not auto-mutate historical post rendering
- Multi-user isolation rules:
  - all circle reads/writes are scoped by `ownerUserId`
  - cross-user direct id access returns not-found/forbidden
  - public share page is readonly projection and must not expose internal private metadata

### 20.2 Album Module (相册)
- Positioning and scope:
  - creator-oriented visual asset library inspired by QQ album interaction patterns
  - core value: ingest once, cloud-first storage, cross-module reuse
  - target users: coser / doujin creators managing convention/event/character materials
- IA and routing:
  - `/album`: overview (recent imports + folder tree + quick filters)
  - `/album/system/[module]/[itemId]`: system folder per bound content item
  - `/album/custom/[folderId]`: user-defined folder page
  - `/album/trash`: recycle bin and restore panel
- Folder model (dual-system):
  - system folders (auto-managed):
    - `Anime/<item>`
    - `Comic/<item>`
    - `Novel/<item>`
    - `Game/<item>`
    - `Goods/<item>`
    - images created from detail/circle flows auto-link here
  - custom folders (user-managed):
    - user can create and organize custom folders for workflow convenience
  - same asset can appear in multiple folders by reference
- Storage model and dedupe:
  - single-instance storage:
    - one physical asset object, multiple folder references
  - strict dedupe:
    - same file hash -> keep one `AlbumAsset` record only
  - references are lightweight mappings, not file copies
- Data contract:
  - `AlbumAsset`
    - `id`
    - `ownerUserId`
    - `createdByUserId`
    - `hash`
    - `storageKey`
    - `cloudProvider`
    - `originalFilename`
    - `mimeType`
    - `sizeBytes`
    - `width`
    - `height`
    - `caption?`
    - `sourceType` (`circle_local_upload|circle_album_ref|detail_capture|album_local_upload|external_import`)
    - `createdAt`
    - `importedAt`
    - `localFileDeletedAt?`
  - `AlbumReference`
    - `id`
    - `ownerUserId`
    - `assetId`
    - `folderId`
    - `refType` (`system|custom`)
    - `module?`
    - `itemId?`
    - `createdAt`
  - `AlbumFolder`
    - `id`
    - `ownerUserId`
    - `name`
    - `folderType` (`system|custom`)
    - `parentId?`
    - `module?`
    - `itemId?`
    - `coverAssetId?`
  - `AssetTag`
    - `assetId`
    - `tags[]`
- Upload and cloud sync pipeline (MVP core):
  1. ingest source:
    - local file import
    - circle post sync
    - detail/moment sync
  2. preprocessing:
    - hash + thumbnail + metadata extraction
  3. cloud upload
  4. verify cloud success
  5. create/get deduped `AlbumAsset`
  6. create folder `AlbumReference`
  7. local cleanup according to policy
- Local file cleanup policy (confirmed):
  - auto cleanup enabled for:
    - `circle_local_upload`
    - `detail_capture`
  - auto cleanup disabled by default for:
    - manual album local import (`album_local_upload`)
  - cleanup only happens after upload verification success
  - upload failure keeps local temp source intact
- Integration with Circle and other modules:
  - Circle:
    - circle picker supports:
      - choose from Album
      - local temporary upload
    - any image used in circle post syncs into Album
  - Detail modules:
    - image created under a content item auto-syncs into corresponding system folder
  - shared reuse:
    - album assets selectable from circle/detail flows
- Multi-user isolation rules:
  - all album queries/mutations are scoped by `ownerUserId`
  - assets/folders/references are never cross-user visible
  - public sharing entry is only via Circle share projection, not raw Album browsing
- Interaction rules:
  - batch import:
    - multi-select upload + batch edit captions/tags
  - folder operations:
    - create/rename/move for custom folders
    - system folders are non-deletable (can collapse/hide)
  - asset operations:
    - add/remove references
    - soft delete to trash
    - restore from trash
  - viewer:
    - fullscreen preview + keyboard navigation + caption quick edit
- Creator-friendly organization:
  - quick templates for import metadata (e.g., event return set)
  - recommended naming style:
    - `YYYYMMDD_<event>_<character>_<index>`
  - high-priority filters:
    - `event`
    - `character`
    - `usage`
  - event-oriented workflow supported via tags and custom folders, while item-bound system folders remain authoritative auto-classification
- State machine:
  - page states:
    - `loading`
    - `ready`
    - `empty`
    - `error`
  - upload states:
    - `queueing`
    - `uploading`
    - `verifying`
    - `synced`
    - `failed`
  - reference states:
    - `linking`
    - `linked`
    - `unlink_failed`
  - cleanup states:
    - `cleanup_pending`
    - `cleanup_success`
    - `cleanup_failed`
  - trash states:
    - `trashed`
    - `restored`
    - `purged`
- Components and services:
  - page/components:
    - `AlbumPageShell`
    - `AlbumFolderTree`
    - `AlbumAssetGrid`
    - `AlbumImportPanel`
    - `AlbumUploadQueuePanel`
    - `AlbumAssetViewer`
    - `AlbumBatchEditor`
    - `AlbumTrashPanel`
    - `AlbumStatePanel`
  - orchestration/services:
    - `AlbumController`
    - `AlbumService`
    - `AlbumIngestPipeline`
    - `AlbumDedupService`
    - `AlbumReferenceService`
- Responsive behavior:
  - mobile `<640`:
    - folder drawer + 2-column asset grid + bottom action bar for batch ops
  - tablet `640-1023`:
    - compact left folder rail + main grid
  - desktop `>=1024`:
    - folder tree + asset grid + right detail panel
  - min touch target 44px
