# Nizigen Task Plan

Date: 2026-05-31
Status: Active

## Current Objective

Execute the audit-driven simplification plan without removing existing functionality. Keep Detail quick recording in its current form, defer full production login, and append unfinished broad capabilities behind the current simplification work.

## 2026-06-05 Venera Library And Source Favorites Parity

Status: In progress

- [x] Compare Venera local favorites, network favorites, history, local comic, follow updates, and source parser contracts against the current Library/Discover implementation.
- [x] Write the parity checklist: `docs/superpowers/plans/2026-06-05-venera-library-source-parity.md`.
- [x] Start the first narrow adapter slice by wiring nHentai source favorites into the existing Library source-favorites page.
- [x] Verify backend build, frontend typecheck, focused adapter unit test, and browser page/console smoke.
- [ ] Extend backend source favorite contracts toward Venera `FavoriteData`: remote folders, add/delete folder, add/remove favorite.
  - [x] Added the read-only `listFavoriteFolders` contract and `folderId` favorite-list filtering.
  - [x] Added the first remote favorite mutation slice: nHentai remove favorite.
  - [x] Added CopyManga remove favorite.
  - [x] Added Baozi remove favorite.
  - [x] Added Picacg remove favorite.
  - [x] Added E-Hentai remove favorite.
  - [x] Added JM remove favorite.
  - [x] Added the first remote add favorite slice: nHentai add favorite.
  - [x] Added CopyManga add favorite.
  - [x] Added Baozi add favorite.
  - [x] Added Picacg add favorite, guarded by detail favorite state because the upstream endpoint is a toggle.
  - [x] Added E-Hentai add favorite to the default remote folder.
  - [x] Added JM add favorite to the default remote folder.
  - [x] Added the first remote folder mutation slice: JM create/delete folder backend contract.
  - [x] Added the first JM remote folder management UI slice on the source-favorites page.
  - [x] Source-favorites page now shows remote folder management from an explicit catalog capability instead of a hard-coded source id.
  - [x] Settings source cards now show that same remote-folder capability as `远端目录` instead of leaking the internal `favoriteFolders` flag.
  - [x] Added the first remote folder selection slice for E-Hentai/JM preview-page source favorite adds.
  - [x] Added local-folder to source-folder binding, follow-up sync, and last-sync timestamp persistence.
  - [x] Added Hot Manga source favorite list plus remote add/remove favorite.
  - [x] Added Komiic multi-folder favorite list, membership lookup, add/remove favorite, and create/delete remote folder.
  - [x] Added WNACG multi-folder favorite list, add/remove favorite, and create/delete remote folder.
  - [x] Added ZaiManhua single-folder favorite list plus remote add/remove favorite.
- [x] Add E-Hentai and JM multi-folder source favorites.
  - [x] Added E-Hentai read-only remote folders and folder-scoped favorites.
  - [x] Added JM read-only remote folders and folder-scoped favorites.
- [x] Add Hot Manga and Komiic source favorites.
  - [x] Added Hot Manga CopyManga-like favorite list and remote add/remove.
  - [x] Added Komiic multi-folder favorite folders, folder-scoped favorites, add/remove, and remote folder create/delete.
  - [x] Kept ManhuaGui source favorites hidden until its full list/mutation contract is implemented.
- [x] Add WNACG source favorites.
  - [x] Added WNACG remote favorite folders, folder-scoped favorite list, add/remove favorite, and remote folder create/delete.
  - [x] WNACG now exposes catalog `favorites`, `favoriteList`, and `favoriteFolders`.
  - [x] ManhuaGui remains hidden.
- [x] Add ZaiManhua source favorites.
  - [x] Added ZaiManhua token-backed source favorite list and remote add/remove subscription mutations.
  - [x] ZaiManhua now exposes catalog `favorites` and `favoriteList`.
- [x] Add Baozi and Picacg single-folder source favorites.
  - [x] Added Baozi read-only bookshelf favorites behind logged-in source account state.
  - [x] Added Picacg read-only favorite list behind logged-in source account state.
- [x] Make source reading progress visible on source-favorite cards and import feedback.
  - [x] Covered both bulk import and single-card save progress sync.
  - [x] Detail comic progress now ignores generic one-chapter placeholders and does not turn source current progress into total chapters.
  - [x] Detail comic summary now filters CopyManga date-only notes and keeps future browse imports from using update dates as summaries.
  - [x] CopyManga Detail chapter cards now preserve source chapter ids and open the reader instead of only recording progress.
  - [x] CopyManga reader now reuses a short cached chapter image manifest for image proxy requests and avoids vertical-mode bulk preloads that can trigger source device limits.
  - [x] CopyManga reader now removes the redundant refresh button, adds bottom previous/next chapter navigation, and writes progress as soon as a chapter opens.
  - [x] MangaDex reader now resolves at-home chapter image manifests through the existing `/api/v1/comic/image` proxy and opens synced MangaDex chapters in the reader.
  - [x] Detail now renders a record-progress chapter-number fallback when CopyManga only returns a trusted total but no real chapter ids.
  - [x] Detail now exposes and displays the synced source progress summary when metadata contains source reading progress.
  - [x] Local comic cards now show source-only current progress as `读到第 N 章` instead of wording that can be mistaken for a total chapter count.
  - [x] Source-favorite cards now show `来源读到：...`, and single-card saves with source progress use `保存并同步进度`.
  - [x] Bulk source-favorite import now previews how many selected items will sync source reading progress.
  - [x] Source-favorite page and related save/import/remove actions now map source error codes to user-language messages instead of showing raw `SEARCH_FAILED`/`HTTP_401` style codes.
- [x] Add comic read/unread local filters that use trusted progress totals and source-synced current progress without guessing unknown totals.
- [x] Add local-folder to source-folder sync with page-count selection.
  - [x] Added the first persisted local-folder/source-folder binding slice with page-count selection during source-favorite bulk import.
  - [x] Added the first follow-up sync action that reads the bound source folder and imports recent pages into the local folder.
  - [x] Added last-sync timestamp persistence and folder-page display after successful sync.
  - [x] Added per-sync counts for newly imported, already-existing, failed, and progress-synced source favorites.
  - [x] Added row-level sync failure details with item titles and user-language reasons.
  - [x] Added persisted recent sync history with created/existing/failed/progress-synced counts.
- [ ] Add the Detail unified favorite panel toward Venera local/network favorite behavior.
  - [x] Added the first Detail favorite panel slice with local favorite add/remove and supported comic source-favorite add entry.
  - [x] Added the first local-folder slice: list folder add entries when available and show an honest empty state when no local folders exist.
  - [x] Added local-folder membership and single-folder removal from the Detail favorite panel without deleting the library item.
  - [x] Added remote folder selection for E-Hentai/JM source-favorite adds on the Detail favorite panel.
  - [x] Added quick favorite to the first local folder, with a local-record fallback when no folder exists.
  - [x] Added read-only source favorite status when source detail explicitly reports the item is favorited.
  - [x] Added source favorite removal from the Detail panel when the source detail explicitly reports the item is favorited.
  - [x] Added known remote folder membership/status for Detail panel folders when E-Hentai/JM folder scans find the current source item.
  - [x] Added per-remote-folder remove links for known, actionable remote folders on the Detail panel.
  - [x] Added idempotent JM per-remote-folder add/move behavior from the Detail panel.
  - [x] Added E-Hentai per-remote-folder add/move behavior from the Detail panel, backed by explicit `favcat=<folderId>` coverage.
  - [x] Removed the visible quick-favorite row from the Detail panel so local directory actions and source favorites no longer read as duplicate收藏入口.
  - [x] Added CopyManga Detail source-favorite positive fallback from the account favorites list when preview detail/cache lacks explicit favorite state.
  - [x] Sanitized stale preview cache before Detail uses it so date-only summaries and generic read-entry chapters do not leak back into the page.
- [x] Add nHentai and Picacg online reader source parity.
  - [x] nHentai now has source detail, a single gallery chapter entry, and image-reading manifest support.
  - [x] Picacg now has login-token chapter list and image-reading manifest support through episode order pages.
- [x] Add Baozi online reader source parity.
  - [x] Baozi now reads App chapter pages from synced chapter slots and maps chapter image URLs into the existing reader proxy manifest.
  - [x] Baozi now advertises the `图片` capability only after adapter and catalog tests cover the image manifest path.
- [x] Add E-Hentai online reader source parity.
  - [x] E-Hentai now exposes a single gallery reader chapter from gallery pages.
  - [x] E-Hentai image manifests now resolve gallery thumbnail image pages to full image URLs through the existing reader proxy.
  - [x] E-Hentai now advertises the `图片` capability while comments, ratings, and archive download remain hidden.
- [x] Add Komiic detail, chapter, and online reader source parity.
  - [x] Komiic detail now reads the Venera GraphQL `comicByIds` path and maps detail metadata without inventing unsupported favorite state.
  - [x] Komiic chapter sync now reads `chaptersByComicId` and preserves book/chapter grouping.
  - [x] Komiic image manifests now read `imagesByChapterId`, expose `/api/image/:kid` through the existing reader proxy, and advertise `图片` only after focused adapter/catalog tests pass.
  - [x] Komiic source favorites now read remote folders and folder-scoped comics through GraphQL, with add/remove and folder create/delete mutations.
- [x] Add ManhuaGui and Hot Manga online reader source parity.
  - [x] ManhuaGui now syncs chapters from real detail-page chapter links and maps chapter-page `files/path/e/m` manifests into reader images.
  - [x] Hot Manga now reuses CopyManga-like embedded chapter groups and `chapter2` image payloads for reader entry.
  - [x] Both sources now advertise `图片` only after focused adapter/catalog tests pass; Hot Manga source favorites are now wired, and ManhuaGui source favorites remain hidden.
- [x] Add Manwaba online reader source parity.
  - [x] Manwaba now reads the paged `/comic/image/:chapterId` image API and maps `data.images[].url` into the existing reader proxy.
  - [x] Manwaba now advertises `图片` while keeping source favorites hidden until a real remote favorite contract exists.
- [x] Add WNACG detail, single-gallery chapter, and online reader source parity.
  - [x] WNACG now reads Venera's `photos-index-page-1-aid-{id}.html` detail path and maps title, cover, summary, uploader, tags, and page count.
  - [x] WNACG now exposes a single `gallery` chapter and reads `photos-gallery-aid-{id}.html` image URLs through the existing reader proxy.
  - [x] WNACG source favorites are now wired in the follow-up source-favorite slice.
- [x] Align local Library folder bulk action with Venera multi-folder semantics.
  - [x] Backend membership coverage proves adding items to a folder preserves existing folder membership.
  - [x] Library selection UI now says `加入目录` and explains items are not removed from other folders.
  - [x] Verified with focused unit tests, frontend typecheck, backend membership test, and `opencli` page/console smoke.
- [x] Add local Library search across title, author/subtitle, tags, aliases, and a small traditional/simplified fold.
  - [x] Import normalization now preserves source tags into persisted metadata.
  - [x] Library card API/VM exposes subtitle, tags, and aliases for search.
  - [x] Main Library and folder pages preserve `q` and filter cards by title/author/tag/alias.
  - [x] Verified with focused frontend/backend unit tests, frontend typecheck, backend build, and `opencli` main/folder page smoke.
- [x] Add single local folder JSON import/export toward Venera local folder portability.
  - [x] Folder export creates a `kind: "library-folder"` package with the folder's visible items, progress records, ratings, and moments.
  - [x] Folder import accepts same-module folder JSON, restores/refreshes records, then adds restored items to the current folder without removing other folder membership.
  - [x] Folder page exposes `导出目录`, `选择 JSON`, and `导入目录`.
  - [x] Folder item counts now ignore stale references to deleted/invisible items so page count and export count match.
  - [x] Verified with focused frontend action test, backend service test, frontend typecheck, backend build, and `opencli` page/export smoke.
- [x] Add local folder reverse ordering as the first ordering slice.
  - [x] Folder pages now expose `新到旧` and `旧到新` controls alongside title and score sorting.
  - [x] `oldest_updated` reverses the default updated order without mutating card arrays or changing folder membership.
  - [x] Verified with focused unit test, frontend typecheck, backend build, and `opencli` folder-page smoke.
- [x] Add local folder manual drag ordering.
  - [x] `LibraryFolderItem.display_order` now persists per-folder item order and is backfilled by existing folder insertion order.
  - [x] Folder pages now expose `手动` sorting with drag/drop plus `上移` / `下移` controls and an explicit `保存顺序` action.
  - [x] Verified with Prisma generate/deploy, focused frontend tests, frontend typecheck, backend build/unit tests, and `opencli` folder-page smoke.

## 2026-06-05 Discover Aggregate Source Recommendations

Status: Completed

- [x] Confirm `source=all` was returning real anime/comic data but exceeded the frontend 8s Discover timeout.
- [x] Limit default aggregate recommendations to reliable real source subsets instead of waiting for every configured source.
- [x] Add per-source aggregate timeout so one slow upstream cannot empty the whole `全部来源` page.
- [x] Add a real novel `全部来源` entry backed by existing VNDB/Bangumi adapters.
- [x] Keep game/goods without fake aggregate entries because current source catalog has no honest `all` source for them.
- [x] Verify backend/frontend typecheck, backend unit tests, focused frontend unit test, Discover route E2E, API smoke, and browser checks.

## 2026-06-05 Comic Discover Common Source Surface

Status: Completed

- [x] Promote common comic sources into the default Discover source rail: 拷贝漫画、MangaDex、包子漫画、E-Hentai、nHentai、Picacg、JM。
- [x] Add the same common source set to comic `全部来源` aggregation with bounded per-source timeouts.
- [x] Keep sources that currently return no keywordless results as honest empty source pages instead of fake cards.
- [x] Verify frontend/backend typecheck, focused Discover route E2E, API smoke, and browser source visibility.

## 2026-06-05 Comic Calendar Update Refresh

Status: Completed

- [x] Let Calendar read latest synced comic chapter timestamps from `metadata.chapters.items`.
- [x] Persist a latest comic chapter summary when Detail chapter sync runs.
- [x] Add a bounded Calendar comic refresh action that reuses supported MangaDex/Venera-style chapter adapters.
- [x] Show the refresh action from the comic Calendar empty state without adding fake update rows.
- [x] Default the week grid to the first day with updates when today has none.
- [x] Verify backend/frontend typecheck, focused backend unit tests, Calendar route E2E, API smoke, and browser console check.

## 2026-06-05 Discover Streaming Loading

Status: Completed

- [x] Keep Discover list page shell immediately visible while results load asynchronously.
- [x] Keep Discover preview top navigation immediately visible while detail/favorite/related data loads asynchronously.
- [x] Replace Discover route-level spinner and loading copy with gray solid pulsing skeletons.
- [x] Keep loading states free of blue ping/spinner visuals and explanatory loading text.
- [x] Verify frontend typecheck, focused Discover route E2E, Impeccable detector, and browser console check.

## 2026-06-04 Seasonal Anime Collection Surface

Status: Completed

- [x] Add a standalone `/calendar/seasonal` page for selecting current-season anime.
- [x] Use bgmlist as the active machine source because it maps rows to Bangumi subject ids and existing calendar schedule metadata.
- [x] Keep Yuc and Hazx as visible reference sources only, without fake source switching.
- [x] Let users collect rows into `生涯记录` through the existing Bangumi Discover import contract.
- [x] Mark already imported rows and link them to Detail recording.
- [x] Keep `/calendar` as the current update center while linking its seasonal board to the standalone page.
- [x] Verify frontend/backend typecheck, backend build/unit tests, route E2E, and Impeccable detector.

## Phase 0: Documentation And Guardrails

Status: In progress

Tasks:

- [x] Read project operating rules, progress log, findings, implementation plan, API contract, and coverage matrix.
- [x] Confirm missing hard-block docs.
- [x] Create `PRD.md`.
- [x] Create `APP_FLOW.md`.
- [x] Create `TECH_STACK.md`.
- [x] Create `FRONTEND_GUIDELINES.md`.
- [x] Create `BACKEND_STRUCTURE.md`.
- [x] Recreate this `task_plan.md`.
- [x] Append progress/finding notes for Phase 0.
- [x] Run light verification for documentation-only change.

Exit criteria:

- Required docs exist and reflect the current codebase/plan.
- Next coding phase has a clear first slice and verification command.

## Phase 1: Main Path Reorganization

Status: In progress

### Step 1.1 Dashboard Daily Entry

Known status from `docs/superpowers/plans/2026-05-31-full-product-optimization-plan.md`:

- Started before this task plan was recreated.
- Needs review against current dirty worktree before further edits.

Verification:

```bash
npm run typecheck:frontend
```

### Step 1.2 Calendar Update Center

Status: Complete

Goal:

- Reframe Calendar as update center instead of generic calendar control.
- Keep adjust/reset capabilities.
- Improve empty state and update-card navigation.

Primary files:

- `src/app/calendar/page.tsx`
- `src/components/calendar/*`
- `src/modules/calendar/*`

Verification:

```bash
npm run typecheck:frontend
npx playwright test tests/e2e/calendar-week-grid.spec.ts --project=chromium
```

### Step 1.3 Discover Source Layering

Status: Complete

Goal:

- Keep all sources visible.
- Layer sources into recommended, logged-in, more, and advanced/experimental groups.
- Improve empty states by reason.
- Keep route smoke tests local and stable instead of depending on live upstream search.

Primary files:

- `src/app/discover/[module]/page.tsx`
- `src/modules/discover/core/*source-catalog.ts`
- `src/modules/settings/services/settings-service.ts`

Verification:

```bash
npm run typecheck:frontend
npx playwright test tests/e2e/routes.spec.ts --project=chromium
```

### Step 1.4 Detail First-Screen Recording

Status: Complete

Goal:

- Keep the summary in a stable first-screen position.
- Keep progress-number recording in episode/chapter navigation only.
- Keep first-screen status, rating, and moment entry actions.
- Remove duplicate progress controls and visible status save buttons.
- Keep Album image pipeline.

Checklist:

- [x] Use a real backend Detail item for verification instead of mock fallback.
- [x] Restore the summary as its own first-screen region above actions.
- [x] Remove `+1`, manual progress input, and visible progress save button from the first-screen action area.
- [x] Keep status editing in the first-screen action area.
- [x] Auto-save status changes after the status select changes.
- [x] Keep rating editing in the first-screen action area.
- [x] Keep the moment composer entry in the first-screen action area.
- [x] Keep episode/chapter navigation as the only progress-number recording surface.
- [x] Remove framed/card styling from the bottom moment list/empty state.
- [x] Let Bangumi `lain.bgm.tv` images load directly instead of through the slow local proxy.
- [x] Verify desktop Detail layout in browser.
- [x] Verify mobile Detail layout in browser.
- [x] Verify Detail E2E and route smoke.

Verification:

```bash
npm run typecheck:frontend
npx playwright test tests/e2e/routes.spec.ts --project=chromium
npx playwright test tests/e2e/phase5-detail-circle-forms.spec.ts --project=chromium
```

### Step 1.5 Mobile Navigation Alignment

Status: Complete

Goal:

- Desktop keeps all entries.
- Mobile prioritizes Dashboard, Calendar, Discover, Mine.
- Avoid overlap at 390px.

Verification:

- `npm run typecheck:frontend`
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium`
- opencli browser checks at 390x844 for `/dashboard`, `/calendar`, `/discover/anime`.

## Phase 2: Recording Loop

Status: In progress

- [x] Calendar update card -> Detail record action.
  - Calendar cards with an imported Detail target now link to `#record-progress`.
  - Detail exposes the episode/chapter navigation as the `record-progress` anchor.
  - A small client helper scrolls to the anchor after hydration so direct hash opens land on the recording surface.
  - Discover list loading has a bounded frontend API timeout so route smoke is not blocked indefinitely by slow upstream SSR.
- [x] Detail moment -> optional Circle post.
  - Detail moment composer now has an explicit `syncToCircle` checkbox.
  - The server action saves the private Detail moment first, then creates a bound Circle post only when requested.
  - Circle post media reuses the selected/uploaded album asset ids, keeping existing album reference sync behavior.
- [x] Detail/Circle/Mine images -> Album asset pipeline.
  - Detail local moment uploads already create `detail_capture` assets and auto-link into the matching content system album.
  - Mine showcase uploads now enter Album with a distinct `mine_showcase` source type.
  - Circle image posts reuse album asset ids via `album_ref` and create a `circle/postId` system album reference for the same asset.
- [x] Dashboard weekly/monthly record summary without AI.
  - Dashboard API now returns `recordSummary` from real progress, moment, rating, and calendar rows.
  - Dashboard renders a compact non-AI `记录摘要` panel for weekly/monthly progress, moments, updates, and monthly highest rating.
  - Frontend keeps a compatibility fallback when an older backend response does not yet include `recordSummary`.

## Phase 3: Advanced Capability Productization

Status: In progress

- [x] Settings normal/advanced layering.
  - Settings navigation now separates daily preferences from advanced source/account/cloud controls.
  - All existing settings sections remain directly reachable.
  - 390px mobile layout avoids horizontal overflow.
- [x] Library heavy organization.
  - Local category shelves now keep an always-visible organization center.
  - The organization center shows filtered/total counts, folder count, folder chips, and the create-folder action.
  - Empty filtered states no longer hide folder organization controls.
- [x] Mine public identity card refinement.
  - Mine identity editing now states that avatar/name/profile copy sync to Circle identity and the public profile page.
  - The right rail share card is reframed as a public identity preview.
  - Existing avatar upload, autosave, and public section controls remain unchanged.

## Phase 4: AI Task Assistance

Status: In progress

- [x] Import dedupe.
  - Duplicate discover imports now surface as "already in library, refreshed" instead of a generic import success.
  - Backend integration expectations now match the existing refresh-on-duplicate behavior.
  - The API write E2E uses the current Discover preview/action route instead of the removed list-card import link.
- [x] Title normalization.
  - Bangumi and AniList preview/import metadata now carries source-provided title candidates.
  - Discover import normalizes title candidates into `metadata.aliases` without changing the stored primary title.
  - Duplicate import refresh uses the same normalized payload path.
- [x] Moment tag suggestions.
  - Detail moment creation now returns non-persisted mood/tag suggestions.
  - Suggestions are generated from saved text and attachment presence, but do not write `moodTag`.
  - Frontend API types now expose the optional suggestions response for a later confirmation UI.
- [x] Screenshot OCR.
  - Detail moment creation now returns an honest screenshot OCR suggestion status.
  - Uploaded/attached screenshots do not block moment saving when OCR is unavailable.
  - Provided trusted OCR text can be archived into the moment anchor and bound to the selected episode/chapter.
  - The frontend success message distinguishes saved screenshots from unavailable OCR instead of fabricating text.
- [x] Chapter/section name normalization.
  - Comic chapter sync now adds `titleNormalized` metadata to each synced source chapter.
  - Original source `title` values remain unchanged for existing UI and source debugging.
  - The normalizer derives stable chapter numbers, Chinese labels, normalized display titles, and aliases without adding an AI provider dependency.

## Immediate Next Coding Slice

## Phase 5: Local First And Sync Trust

Status: In progress

- [x] Library backup preflight summary.
  - Settings content-library export now reports the backup package counts after download.
  - Settings content-library import now previews the selected JSON file before writing.
  - The preview distinguishes currently restorable records from album asset metadata that remains in the backup file.
  - Cloud/WebDAV restore paths reject unsupported backup payloads before importing and return summary-based feedback.
- [x] Local import and cloud restore result clarity.
  - Settings content-library import now reports the actual records written back after backend import.
  - Cloud and WebDAV restore feedback now includes the same write-back result instead of only repeating the backup preview.
  - Album asset, album folder, and album reference metadata counts remain explicit as retained-in-backup data that is not currently written back.
- [x] Backup operation status snapshot.
  - Successful content-library export/import/sync/restore operations now record a latest status snapshot in the existing settings `dataBackup` section.
  - Settings backup UI shows the latest content-library operation, target, time, and result message when present.
  - Google Drive browser-direct sync/restore records the same status snapshot as server-side cloud and WebDAV paths.
- [x] Unsupported backup recovery feedback.
  - Invalid content-library backups now distinguish missing `schemaVersion`, unsupported schema versions, and missing `data`.
  - Local import, cloud restore, Google Drive browser restore, and WebDAV restore use the same validation feedback.
  - Failed validation does not mutate the library or overwrite the latest successful backup operation status.
- [x] Older-backup import warning.
  - Local import preflight now compares backup `exportedAt` with the latest successful backup operation.
  - Older backup files show an overwrite-risk warning before confirmation.
  - The warning remains informational and does not block import.
- [x] Remote restore metadata visibility.
  - Cloud, Google Drive browser restore, and WebDAV restore success feedback now includes backup schema version and export time.
  - Latest backup operation status records the same remote-restore metadata after successful restore.
  - Remote restore metadata is additive and does not change backup payload shape or provider behavior.
- [x] Remote restore invalid JSON feedback.
  - Cloud, Google Drive browser restore, and WebDAV restore now distinguish invalid JSON from unsupported backup schema.
  - Invalid JSON feedback happens before any import attempt.
  - The latest successful backup operation status is not overwritten by invalid JSON failures.
- [x] Remote restore access failure feedback.
  - Cloud restore now distinguishes missing remote backup, unbound/expired provider access, and remote permission errors before parsing JSON.
  - WebDAV restore uses the same download-stage classification for missing path and permission failures.
  - Google Drive browser-direct restore reuses the same missing-file/auth/permission feedback while leaving other errors raw.
- [x] Failed restore attempt visibility.
  - Failed cloud/WebDAV restore attempts now write a separate latest-attempt snapshot.
  - Google Drive browser-direct restore records failed pull attempts through the same settings action.
  - The Settings backup UI shows failed restore attempts separately from the latest successful operation.
- [x] Failed restore attempt acknowledgement.
  - Settings backup UI now lets the user clear the stale failed-attempt feedback after reading it.
  - Clearing the failed-attempt feedback removes only `lastLibraryBackupAttempt`.
  - Latest successful operation status remains intact.
- [x] Backup status display copy.
  - Successful backup status now says it records completed operations only.
  - Failed restore status now says it is an unfinished attempt and does not affect the success record.
  - Status messages and targets wrap on narrow screens instead of truncating important recovery context.
- [x] Backup status verification coverage.
  - Backup status display rules now have a pure view-model helper.
  - Unit coverage verifies completed-operation and failed-attempt panels remain separate.
  - Unit coverage verifies dismissed failed attempts hide without mutating the completed-operation status.
- [x] Backup status recording validation.
  - Backup operation/attempt status recording inputs now share pure normalization helpers.
  - Unit coverage verifies kind allowlists, trim behavior, target/message length bounds, and empty-value rejection.
  - Server actions reuse the helper instead of duplicating ad hoc validation.
- [x] Settings backup route smoke coverage.
  - `/settings?tab=dataBackup` now opens the backup controls directly.
  - Route smoke covers the backup tab without writing backend state or depending on cloud provider state.
- [x] Settings dataBackup backend readback coverage.
  - Backend integration now patches `dataBackup.lastLibraryBackupOperation`.
  - Readback verifies the backup status survives alongside a previously patched `appearance` section.
- [x] Settings data-location explanation.
  - Backup tab now explains browser-local state, backend primary records, and user-controlled backup files.
  - Route smoke verifies the explanation remains reachable from `/settings?tab=dataBackup`.
- [x] Settings offline/recovery boundary explanation.
  - Backup tab now states that browser-local state is temporary experience state, not a complete content-library backup.
  - OpenCLI page smoke has a dedicated `/settings?tab=dataBackup` case for backup trust copy and overflow checks.
- [x] Detail optimistic-conflict recovery copy.
  - Detail forced conflict now explains that the current record was updated and should be refreshed before retry.
  - Conflict action feedback uses warning styling instead of success styling.
  - E2E failure-path coverage now expects the conflict recovery explanation.
- [x] Browser local-store persistence.
  - Local settings store now writes managed keys to browser `localStorage` when available.
  - Server/test paths keep the in-memory fallback.
  - Unit coverage verifies browser persistence, removal, and snapshot behavior.
- [x] Recent detail visits browser persistence.
  - Detail page visits now record the latest 12 visited content details into the browser local store.
  - Repeated visits move the same item to the top instead of duplicating it.
  - Unit coverage verifies persisted ordering and snapshot visibility.
- [x] Detail moment text draft persistence.
  - Detail moment composer now saves text, selected episode, and Circle sync intent into the browser local store while the composer is open.
  - Successful publish clears the saved draft.
  - Unit coverage verifies draft save/read/clear behavior.
- [x] Detail core offline snapshot persistence.
  - Detail page visits now save a compact core-record snapshot into the browser local store.
  - The snapshot includes title, optional cover/summary, status, progress, score, favorite state, and update time.
  - Unit coverage verifies snapshot normalization, recency ordering, and local-store visibility.
- [x] Settings browser-local state summary.
  - Backup tab now surfaces whether the current browser has recent visits, Detail snapshots, or Detail moment drafts.
  - The summary keeps browser-local state framed as temporary/offline experience state instead of complete backup data.
  - Unit, route, and OpenCLI smoke coverage verify the new trust copy.
- [x] Library backup entity-level merge guard.
  - Content-library restore now compares imported `updatedAt` with existing item/progress/rating/moment rows before overwriting.
  - Older or timestamp-less imported entities no longer overwrite newer existing rows.
  - Backend unit coverage verifies the merge decision helper.
- [x] Cloud provider token storage encryption.
  - Backend cloud provider accounts now encrypt `appSecret`, `accessToken`, and `refreshToken` before database upsert.
  - Repository reads decrypt encrypted envelopes while remaining compatible with legacy plaintext rows.
  - Backend unit coverage verifies encrypted storage envelopes and decrypted service-facing values.
- [x] Restore skipped-fresh-entity feedback.
  - Content-library restore result now reports item/progress/rating/moment rows skipped because current local rows are newer.
  - Settings restore feedback explains those protected skips instead of only showing write-back counts.
  - Unit coverage verifies the restore result copy used by local, cloud, Google Drive, and WebDAV restore paths.
- [x] Album metadata restore from content-library backups.
  - Content-library restore now writes album asset, album folder, and album reference metadata after core library rows.
  - Restore feedback reports restored/skipped album metadata while keeping file availability scoped to original storage keys/cloud files.
  - Cross-owner restore remaps reused UUIDs and album item references instead of pointing metadata at foreign records.
  - This slice still does not embed image binaries in JSON backups.
- [x] Google Drive browser-auth status clarity.
  - Settings now distinguishes browser-direct Google Drive authorization from backend provider account binding.
  - Google Drive "check" verifies the current browser token instead of calling the backend provider test.
  - Cloud-provider support copy now labels Google Drive as browser-direct rather than a permanently bound backend account.
- [x] Google Drive browser image round-trip probe.
  - Settings now exposes a browser-direct "上传测试图片" probe after Google Drive authorization.
  - The probe uploads a tiny PNG into Google Drive `appDataFolder`, downloads it back, and verifies the byte count.
  - This slice proves binary image read/write through the browser token without claiming full album-image cloud sync.
- [x] Restore drill status visibility.
  - Settings backup tab now distinguishes generated backups from successful restore drills.
  - The restore drill status prioritizes the latest failed restore attempt when one exists.
  - Unit, route, and OpenCLI checks cover the new trust signal.
- [x] Browser-local Detail snapshot visibility.
  - Settings backup tab now lists the current browser's recent Detail offline snapshot previews.
  - The preview shows module, title, progress summary, and saved time without introducing a full offline route.
  - Rendering tolerates older in-memory client state that does not yet include the preview array.
- [x] Album image file-scope preflight.
  - Library backup summary now counts album asset records with `storageKey` and records marked as locally deleted.
  - Settings content-library import explains that JSON backups do not embed image binaries.
  - Unit, route, and OpenCLI checks cover the new migration-risk copy.
- [x] Production auth boundary clarity.
  - Backend production mode now rejects dev `x-user-id` auth unless `ALLOW_DEV_AUTH_HEADER=true`.
  - Settings account-security tab explains the dev-header identity boundary and production login requirement.
  - Backend unit and OpenCLI checks cover the new trust boundary.

## Immediate Next Coding Slice

## Phase 6: Growth And Share Loop

Status: In progress

- [x] Circle share card raw/card public projection.
  - Public Circle share landing now supports `card` and `raw` modes.
  - Raw projection is generated from a frontend whitelist and excludes owner, post, and bound item internal IDs.
  - Backend Circle share payload creation no longer stores `post.id`, `boundItem.itemId`, or media ordering internals in public payload JSON.
  - Route, contract, and OpenCLI checks cover the share-card trust path.
- [x] Mine public identity scope visibility.
  - `/mine/share` now shows the public identity page title, selected public section labels, and a boundary note that account, storage-path, and editing-state details are not shown.
  - A pure label helper keeps public section labels aligned with the share policy projection.
  - Route and OpenCLI checks cover the rendered public identity scope boundary.
- [x] Share card system share action.
  - Circle share card landing now exposes system share and copy-link actions.
  - The system share action uses the browser Web Share API and falls back to copying when unavailable.
  - Route and OpenCLI checks cover the share action controls without claiming platform-specific SDK export.
- [x] Dashboard monthly ACGN report MVP.
  - Dashboard now renders a non-AI monthly ACGN report from `recordSummary` and monthly watch stats.
  - The report includes records, watch time, episodes, moments, updates, highlight, and a shareable summary line.
  - Unit, route, and OpenCLI checks cover the report card.

## Immediate Next Coding Slice

## Phase 6: Dashboard Annual Review Preview

Status: Completed

- [x] Add a pure annual review preview builder that uses current accumulated watch time, monthly records, and highest-rating evidence.
- [x] Render `年度 ACGN 回顾预览` beside the monthly report while clearly labeling it as real-record material, not AI prose or a complete annual conclusion.
- [x] Extend route and OpenCLI smoke checks for the annual review preview and material-boundary copy.
- [x] Run typecheck, focused unit test, route E2E, and OpenCLI smoke.
- [x] Commit this slice without staging the user's existing plan-line addition about exporting to WeChat/QQ/Douyin/Xiaohongshu.

## Phase 6: Mine Public Identity Readiness

Status: Completed

- [x] Add a pure public identity readiness helper that checks only fields already eligible for `/mine/share`.
- [x] Render `公开资料完整度` and share-precheck copy on `/mine/share` without adding tokenized external access.
- [x] Extend unit, route, and OpenCLI checks for readiness and privacy-boundary copy.
- [x] Run typecheck, focused unit test, route E2E, and OpenCLI smoke.
- [x] Commit this slice while keeping the user's existing plan-line addition unstaged.

## Phase 6: Settings Migration Readiness

Status: Completed

- [x] Add a pure migration-readiness helper over existing backup status and browser-local summary counts.
- [x] Render `迁移前检查` on `/settings?tab=dataBackup` without changing backup schema or creating fake migration jobs.
- [x] Extend unit, route, and OpenCLI checks for migration package, restore drill, and browser-local state readiness.
- [x] Run typecheck, focused unit test, route E2E, and OpenCLI smoke.
- [x] Commit this slice while keeping the user's existing plan-line addition unstaged.

## Phase 6: Share Card Copy Variants

Status: In progress

- [x] Add a pure public copy-variant builder for short and long share text from the public Circle projection.
- [x] Render `分享文案变体` on `/share/circle/:shareId` with copy buttons.
- [x] Extend unit, route, and OpenCLI checks for copy variants and internal-ID absence.
- [x] Run typecheck, focused unit test, route E2E, and OpenCLI smoke.
- [x] Commit this slice while keeping the user's existing plan-line addition unstaged.

## Phase 6: Mine Public Taste Summary Material

Status: Completed

- [x] Add a pure public taste summary helper from public identity tags, scope tags, favorite characters, and favorite works.
- [x] Render `公开口味摘要素材` on `/mine/share` without adding an AI provider or private-field access.
- [x] Extend unit, route, and OpenCLI checks for the taste-summary material.
- [x] Run typecheck, focused unit test, route E2E, and OpenCLI smoke.
- [x] Commit this slice while keeping the user's existing plan-line addition unstaged.

## Phase 6: Share Card Template Presets

Status: Completed

- [x] Add classic, poster, and text template presets to the public share card route.
- [x] Keep template switching as presentation-only without generated images, template marketplace, or platform-specific export.
- [x] Extend route and OpenCLI checks for the template preset controls.
- [x] Run typecheck, route E2E, and OpenCLI smoke.
- [x] Commit this slice while keeping the user's existing plan-line addition unstaged.

## Phase 6: Settings Pro Capability Boundary

Status: In progress

- [x] Add a Settings-level Pro boundary panel for advanced sync, AI organization, advanced stats, and more templates.
- [x] Keep Pro capabilities as status visibility only, without a subscription system, paywall, or fake enabled feature.
- [x] Extend route and OpenCLI checks for the Pro boundary.
- [x] Run typecheck, route E2E, and OpenCLI smoke.
- [x] Commit this slice while keeping the user's existing plan-line addition unstaged.

## Phase 6: Dashboard Next Watch Candidates

Status: In progress

- [x] Add a pure next-watch candidate builder from today's updates and recent watching records.
- [x] Render `下一步观看候选` on Dashboard with evidence labels instead of AI recommendation copy.
- [x] Extend unit, route, and OpenCLI checks for candidate evidence and the non-AI boundary.
- [x] Run typecheck, focused unit test, route E2E, and OpenCLI smoke.
- [x] Commit this slice while keeping the user's existing plan-line addition unstaged.

## Phase 6: Share Card App Edit Materials

Status: In progress

- [x] Add a pure public app-edit material builder for WeChat/QQ and Douyin/Xiaohongshu copy-forward workflows.
- [x] Render `跨 App 编辑素材` on `/share/circle/:shareId` with browser-native boundary copy.
- [x] Extend unit, route, and OpenCLI checks for app-edit materials and public-field safety.
- [x] Run typecheck, focused unit test, route E2E, and OpenCLI smoke.
- [x] Commit this slice while keeping the user's existing plan-line addition unstaged.

## Phase 6: Dashboard Report Push Cadence Correction

Status: In progress

- [x] Record the product rule that monthly reports are generated/pushed on the first day of each month and annual reports on the first day of each year.
- [x] Remove always-visible monthly and annual report cards from Dashboard.
- [x] Keep deterministic report builders available for future scheduled generation without rendering report bodies on the homepage.
- [x] Extend route and OpenCLI checks so Dashboard does not show report body cards.
- [x] Commit this corrective slice separately from the share-card app-edit material work.

## Phase 6: Settings Report Push Cadence Visibility

Status: In progress

- [x] Add a pure report notification cadence helper for monthly and annual record pushes.
- [x] Render `报告推送` on `/settings?tab=notifications` with first-day cadence and Dashboard boundary copy.
- [x] Extend unit, route, and OpenCLI checks for report cadence visibility.
- [x] Run typecheck, focused unit test, route E2E, and OpenCLI smoke.
- [x] Commit this slice while keeping the user's existing plan-line addition unstaged.

## Phase 6: Share Card Expiry Visibility

Status: Completed

- [x] Return `expiresAt` from backend public share reads as an ISO string.
- [x] Carry `expiresAt` through the public Circle share view model and Raw public projection.
- [x] Render `分享有效期` on `/share/circle/:shareId` with expiry/revoke boundary copy.
- [x] Keep expired/revoked links inaccessible and keep private fields out of Raw projection.
- [x] Extend unit, route, OpenCLI, and Browser checks for expiry visibility.
- [x] Run frontend typecheck, focused unit test, backend build, route E2E, OpenCLI smoke, and in-app Browser console check.

## Phase 6: Share Card Public Identifier Cleanup

Status: Completed

- [x] Remove `shareId` from the public Raw projection so Raw data keeps only share-safe fields.
- [x] Replace visible share-card footer debug labels with user-facing public-share, template, and generated-time copy.
- [x] Extend unit and route E2E checks so public Raw output does not contain `shareId`.
- [x] Run frontend typecheck, focused unit test, and route E2E.

## Phase 6: Detail Linked Album Materials Visibility

Status: Superseded

- [x] Reuse the existing system-album read path on Detail pages without changing upload/sync behavior.
- [x] Render `关联素材` with recent synced thumbnails, honest empty copy, total count, and a `查看系统相册` entry.
- [x] Extend route E2E checks for the Detail linked-materials section and system-album link.
- [x] Run frontend typecheck and focused Detail route E2E.
- [x] Superseded by 2026-06-04 audit: Detail should stay as simple as possible, so the page no longer renders a dedicated linked-materials section. Album references and system album routes remain available.

## Audit-Driven Simplification Plan

Status: In progress

Source:

- `C:/Users/l1234/Desktop/1.txt`
- `docs/superpowers/plans/2026-06-04-audit-driven-simplification-plan.md`

Decisions:

- [x] Detail quick recording remains as-is; do not reopen `+1/-1/manual input` on the first screen.
- [x] Existing partial AI/sync/report/pro boundaries are accepted as honest current states.
- [x] Full production login is deferred and should not block the current refactor.

Current slice:

- [x] Remove the Detail linked-materials section from the work page while keeping Album pipeline routes intact.
- [x] Stop fetching the Detail system-album preview during Detail page render.
- [x] Increase Detail rating number emphasis for career-record readability.
- [x] Add Album and Circle entry links to the Mine identity card area.
- [x] Move desktop Settings navigation to the left-bottom rail.
- [x] Add main-navigation active states based on product ownership, including Discover under Library and Album/Circle under Mine.
- [x] Add a low-frequency Settings entry inside the Mine page instead of the mobile bottom nav.
- [x] Update 404 copy away from old Library/Discover wording.
- [x] Reduce global navigation to `首页 / 生涯记录 / 追番动态 / 个人名片`.
- [x] Make `生涯记录` enter `/library/anime` directly instead of a five-module landing page.
- [x] Move Library module switching tabs to the top of the Library category page.
- [x] Add a current-module Discover button to the Library category page.
- [x] Split Calendar page copy into `当季番剧表` and `目前追更表`.
- [x] Run `npm run typecheck:frontend`.
- [x] Run `npx playwright test tests/e2e/routes.spec.ts --project=chromium` with 21 passing route checks.

Backlog after this slice:

- [ ] Career scoring model with dimensions and total score.
- [x] Discover + ACGN entry unification at IA level: Library owns the `生涯记录` entry, and Discover is a per-module action inside it.
- [ ] Further Detail simplification for lower-frequency sections.
- [x] Calendar/追番动态 split into seasonal anime table and current update table.
- [ ] Full AI dedupe/confirmation/OCR/report tasks.
- [ ] Complete image-file sync and migration tooling.
- [ ] Source health status.
- [ ] Production login/session system, deferred until later.

## Phase 3: Library Ranking Sample Gate

Status: Completed

- [x] Add a pure Library ranking builder that hides high/low ranking lists until enough scored records exist.
- [x] Render an honest `评分排行` sample-size state instead of implying high/low conclusions from too little data.
- [x] Extend unit coverage for sample gating, sorted ranking order, and immutable input order.
- [x] Update route E2E to accept either the ranking list or the sample-size state.
- [x] Run frontend typecheck, focused unit test, focused route E2E, and in-app Browser desktop/mobile checks.

## Phase 3: Library Mobile Filter Disclosure

Status: Completed

- [x] Move existing Library state/sort/score filter links into a shared filter control component.
- [x] Keep desktop filters inline while using a compact `筛选与排序` disclosure on 390px mobile.
- [x] Avoid adding new filter data, year filtering, API calls, or fake organization capability.
- [x] Extend route E2E for the mobile disclosure.
- [x] Run frontend typecheck, focused route E2E, and in-app Browser mobile checks.

## Phase 3: Library Folder Delete Boundary

Status: Completed

- [x] Reuse the existing Library folder DELETE API through a server action.
- [x] Add a low-priority folder delete entry on the folder detail page.
- [x] Confirm deletion with copy that says works stay in the content library while only the folder/archive relation is removed.
- [x] Extend route E2E with a temporary backend-created folder and UI deletion path.
- [x] Run frontend typecheck, focused route E2E, OpenCLI API smoke, and Playwright mobile overflow/console checks.
- [ ] OpenCLI browser page smoke remains blocked until the Browser Bridge extension is connected.

## Plan Sync: Full Product Optimization Plan

Status: Completed

- [x] Update `docs/superpowers/plans/2026-05-31-full-product-optimization-plan.md` from stale Phase 1 progress to the current Phase 3/6 continuation state.
- [x] Record the OpenCLI browser bridge blocker without treating it as product completion evidence.
- [x] Add missing completed Phase 6 notes for public identifier cleanup and Detail linked album materials.

## Phase 3: Album Homepage Demo Entry Cleanup

Status: Completed

- [x] Remove visible Album homepage FAB links to `create-demo-asset` and `create-folder-demo`.
- [x] Reframe Album homepage as a material layer fed by Detail/Circle/Mine uploads instead of a fake manual upload completion surface.
- [x] Expose only the existing real custom-folder creation entry on the Album homepage.
- [x] Extend route E2E to lock the real anchors and absence of demo query-action links.
- [x] Run frontend typecheck, focused Album route E2E, and OpenCLI Album API smoke.
- [ ] OpenCLI browser page smoke remains blocked until the Browser Bridge extension is connected.

## Phase 3: Circle Demo Query Action Cleanup

Status: Completed

- [x] Remove the `/circle?action=create-demo-post` server-side query action branch.
- [x] Keep real Circle creation on the existing composer server action instead of direct demo URL writes.
- [x] Update write-action coverage so it no longer depends on demo post creation.
- [x] Add route coverage that a demo query action does not produce a Circle action feedback message.
- [x] Run frontend typecheck, focused Circle route E2E, API write coverage, and OpenCLI Circle API smoke.

## Phase 3: Circle Delete Copy Cleanup

Status: Completed

- [x] Replace the remaining inline delete button copy `表单删除` with user-language `删除动态`.
- [x] Remove internal post id from the successful delete feedback.
- [x] Extend Circle route E2E to assert `删除动态` is visible and old form-language copy is absent.
- [x] Run frontend typecheck, focused Circle route E2E, and OpenCLI Circle API smoke.
- [ ] OpenCLI browser page smoke remains blocked until the Browser Bridge extension is connected.

## Phase 3: Album Query Action Cleanup

Status: Completed

- [x] Remove the unused Album query-action write helper, including `create-demo-asset` and `create-folder-demo`.
- [x] Remove the unused asset-registration server action that created metadata without a real file upload.
- [x] Keep the current Album homepage folder form as the only homepage write entry.
- [x] Update stale E2E coverage from debug links to current real UI entrypoints.
- [x] Run frontend typecheck, focused Album E2E, API UI coverage, and OpenCLI Album API smoke.

## Phase 3: Album Single-Asset Debug Form Cleanup

Status: Completed

- [x] Confirm real album detail pages use `SelectableAlbumMasonry` bulk actions, not `AlbumAssetForms`.
- [x] Remove unused `AlbumAssetForms` and the single-asset server actions that only served its debug buttons.
- [x] Keep real bulk album actions for move to trash, restore, purge, and add to custom album.
- [x] Run frontend typecheck, focused Album E2E, and OpenCLI Album API smoke.

## Phase 3: Settings Phase Form Cleanup

Status: Completed

- [x] Confirm `/settings` uses `SettingsLayout` and current `SectionControls`, not the old `SettingsWriteForms`.
- [x] Remove the unmounted `SettingsWriteForms` component with `Phase 5.1`, `module/source/mode`, and legacy Cloud Provider copy.
- [x] Remove the `submitDiscoverSourceAction` server action that only served the old debug form.
- [x] Keep real Discover source controls and Cloud upload-destination controls in `SectionControls`.
- [x] Retarget focused Settings E2E to current real UI and absence of old phase/debug copy.
- [x] Run frontend typecheck, focused Settings E2E, and OpenCLI Settings API smoke.
- [ ] OpenCLI browser page smoke remains blocked until the Browser Bridge extension is connected.

## Phase 3: Settings Query Action Cleanup

Status: Completed

- [x] Remove the unused `runSettingsWriteAction` helper from Settings service.
- [x] Drop legacy direct query write paths such as `backup-import-demo`, `disable-source`, and `set-nsfw-provider`.
- [x] Keep current Settings server actions and `SectionControls` UI as the real write path.
- [x] Retarget API write coverage away from `/settings?action=...` and toward the current Discover Sources tab.
- [x] Run frontend typecheck, focused API write E2E, and OpenCLI Settings API smoke.
- [ ] OpenCLI browser page smoke remains blocked until the Browser Bridge extension is connected.

## Phase 3: Discover Backend No-Mock Fallback

Status: Completed

- [x] Stop replacing empty, inconsistent, or failed remote Discover responses with local mock adapter items on the backend path.
- [x] Keep local adapter behavior only for explicit `USE_BACKEND_MAIN_PATH=false` development mode.
- [x] Add unit coverage for backend-path honest empty state and explicit local-adapter mode.
- [x] Run frontend typecheck, focused Discover unit test, focused Discover route E2E, and OpenCLI Discover API smoke.
- [ ] OpenCLI browser page smoke remains blocked until the Browser Bridge extension is connected.

## Phase 3: Discover Local Preview Copy Cleanup

Status: Completed

- [x] Replace local adapter visible `Mock discover item for phase 1 local-first flow` copy with honest local-preview copy.
- [x] Rename the local adapter builder away from `buildMockItems`.
- [x] Extend Discover boundary unit coverage so local-preview summaries do not contain `mock` or `phase`.
- [x] Run frontend typecheck, focused Discover unit test, and OpenCLI Discover API smoke.
- [ ] OpenCLI browser page smoke remains blocked until the Browser Bridge extension is connected.

## Phase 3: Library Source Favorites Copy Cleanup

Status: Completed

- [x] Replace visible Library `Cloud` / `云端` tab copy with `本地内容库` and `来源收藏`.
- [x] Clarify that source favorites are read from connected source accounts and can be saved into the local content library.
- [x] Update bulk import dialog and malformed source-item feedback away from `云端条目` implementation language.
- [x] Extend Library route E2E to cover the source-favorites panel and old `Cloud` label absence.
- [x] Run frontend typecheck, focused Library route E2E, and OpenCLI Library API smoke.
- [x] OpenCLI browser extraction later verified the Library source-favorites page and 0 console messages after the Browser Bridge recovered.

## Phase 3: Detail Rating Feedback Copy Cleanup

Status: Completed

- [x] Replace Detail rating feedback `Rating 已写入` / `Rating 写入失败` with `评分已保存` / `评分保存失败`.
- [x] Keep rating action behavior, offline copy, and optimistic-conflict recovery unchanged.
- [x] Update focused Detail/Circle E2E to assert user-language rating feedback.
- [x] Run frontend typecheck, focused Detail/Circle E2E, OpenCLI health/API smoke, and OpenCLI browser extraction/console check.

## Phase 3: Circle Publish Feedback Copy Cleanup

Status: Completed

- [x] Replace Circle publish success feedback `帖子已创建` with `动态已发布`.
- [x] Keep Circle create API behavior, composer flow, delete/update feedback, and share actions unchanged.
- [x] Update focused Detail/Circle E2E to assert the current publish feedback.
- [x] Run frontend typecheck, focused Detail/Circle E2E, OpenCLI Circle API smoke, and OpenCLI browser extraction/console check.

## Phase 3: Aggregate Source Label Localization

Status: Completed

- [x] Replace anime/comic source catalog display label `All sources` with `全部来源`.
- [x] Keep the internal `source: "all"` id unchanged for route/API compatibility.
- [x] Extend Library route E2E to assert `全部来源` and old `All sources` absence.
- [x] Run frontend typecheck, focused Library route E2E, OpenCLI Discover API smoke, and OpenCLI browser extraction/console check.

## Phase 3: Circle Delete Query Action Cleanup

Status: Completed

- [x] Remove the stale `/circle?action=delete-post&id=...` server-side query action branch.
- [x] Keep real Circle deletion on the existing dynamic menu form action.
- [x] Retarget failure-path E2E coverage to the retained share query action.
- [x] Add route coverage that the old delete query action does not produce Circle action feedback.
- [x] Run frontend typecheck, focused Circle route E2E, focused API failure E2E, OpenCLI API smoke, and OpenCLI browser extraction/console checks.

## Phase 3: Circle Revoke Share Feedback Coverage

Status: Completed

- [x] Confirm product code already returns `已撤销公开分享，旧链接现在打不开了。`.
- [x] Update API write coverage so stale `已撤销帖子分享` copy is no longer accepted.
- [x] Keep revoke-share behavior, menu entry, and public share semantics unchanged.
- [x] Run focused API write E2E and OpenCLI Circle smoke.

## Phase 3: Settings Source Config Copy Cleanup

Status: Completed

- [x] Rename the visible source-config block from `Venera 源配置` to `漫画来源配置`.
- [x] Reframe import copy around source settings, source addresses, and login information.
- [x] Replace API/Base URL/demo placeholders with source-address placeholders.
- [x] Keep source support, form field names, and save behavior unchanged.
- [x] Run frontend typecheck, focused Settings E2E, API write E2E, OpenCLI Settings API smoke, and OpenCLI browser extraction/console checks.

## Phase 3: Settings Source Badge Readability

Status: Completed

- [x] Map source setting keys to short user-language labels before rendering badges.
- [x] Map login field hints to `账号`, `密码`, `访问密钥`, or `Cookie 字段`.
- [x] Keep catalog keys and form submission fields unchanged.
- [x] Extend Settings E2E to reject raw setting-key strings in rendered text.
- [x] Run frontend typecheck, focused Settings E2E, API write E2E, OpenCLI Settings API smoke, and OpenCLI browser extraction/console checks.

## Phase 3: Settings Source Order Summary Readability

Status: Completed

- [x] Render module headings as `动画`, `漫画`, `小说`, `游戏`, and `周边`.
- [x] Render source order summaries with source display labels separated by `/`.
- [x] Remove the old `来源顺序由源目录决定：` copy from the visible page.
- [x] Keep source ordering data and enabled states unchanged.
- [x] Run frontend typecheck, focused Settings E2E, OpenCLI Settings API smoke, and OpenCLI browser extraction/console checks.

## Phase 3: Settings Source Provenance Copy Readability

Status: Completed

- [x] Replace visible `Venera: key / version` provenance strings with user-facing comic source config labels.
- [x] Replace visible upstream strings such as `animeko: mikan` and `manual: nyaa` with capability labels.
- [x] Keep source catalog keys, versions, submitted fields, and enabled source behavior unchanged.
- [x] Extend focused Settings E2E to reject the old provenance format.
- [x] Run frontend typecheck, focused Settings E2E, OpenCLI Settings API smoke, and OpenCLI browser extraction/console checks.

## Phase 3: Settings Source Card Id Copy Cleanup

Status: Completed

- [x] Remove the visible raw source id line from each Discover Sources card.
- [x] Keep hidden source ids for form submission and routing compatibility.
- [x] Add display-only fallback labels for game/goods sources without catalogs.
- [x] Extend focused Settings E2E to reject visible `mangadex` and `image_search` exact text.
- [x] Run frontend typecheck, focused Settings E2E, OpenCLI Settings API smoke, and OpenCLI browser extraction/console checks.

## Phase 3: Settings Source Badge List Readability

Status: Completed

- [x] Render source feature/settings badges as a semantic list instead of adjacent loose spans.
- [x] Keep the badge visual treatment while preventing concatenated text such as `搜索简介章节图片质量`.
- [x] Add an accessible group label for readable capability summaries.
- [x] Keep source capabilities, setting keys, and card behavior unchanged.
- [x] Run frontend typecheck, focused Settings E2E, OpenCLI Settings API smoke, and OpenCLI browser extraction/console checks.

## Phase 3: Settings Source Status Copy Cleanup

Status: Completed

- [x] Replace shorthand source status labels such as `已可搜` with complete user-facing copy.
- [x] Reframe built-in/imported source config labels as `使用内置配置` and `已导入配置`.
- [x] Keep capability data, source config provenance, and save behavior unchanged.
- [x] Extend focused Settings E2E to reject the old shorthand labels.
- [x] Run frontend typecheck, focused Settings E2E, OpenCLI Settings API smoke, and OpenCLI browser extraction/console checks.

## Phase 3: Settings Upload Target Copy Cleanup

Status: Completed

- [x] Render upload provider values as user-facing storage names.
- [x] Replace `NSFW` visible copy with `敏感内容`.
- [x] Keep submitted provider values and cloud storage behavior unchanged.
- [x] Extend focused Settings E2E to reject visible `quarkbaidu` and `nsfw-dedicated`.
- [x] Run frontend typecheck, focused Settings E2E, OpenCLI health smoke, and OpenCLI browser extraction/console checks.

## Phase 3: Settings Cloud Provider Support Copy Cleanup

Status: Completed

- [x] Reframe cloud provider support cards away from implementation terms such as `OAuth`, `token`, and `API`.
- [x] Keep provider ids, auth flows, and sync behavior unchanged.
- [x] Extend focused Settings E2E to reject the old implementation-heavy support copy.
- [x] Run frontend typecheck, focused Settings E2E, OpenCLI health smoke, and OpenCLI browser extraction/console checks.

## Phase 3: Settings Google Authorization Number Copy Cleanup

Status: Completed

- [x] Reframe Google Drive browser authorization input copy from `Google OAuth Client ID` to `Google 授权编号`.
- [x] Reframe save/missing-config feedback away from `Client ID` wording.
- [x] Keep Google Drive authorization-number storage and connection behavior unchanged.
- [x] Extend focused Settings E2E to reject the old placeholder.
- [x] Run frontend typecheck, focused Settings E2E, OpenCLI health smoke, and OpenCLI browser extraction/console checks.

## Audit-Driven Phase 1/2 Sync And Discover Return Loop

Status: Completed

- [x] Mark `docs/superpowers/plans/2026-06-04-audit-driven-simplification-plan.md` Phase 1 steps 1.1-1.5 complete with concrete completion notes.
- [x] Keep Library empty-state CTA as current-module `发现{模块}` rather than a generic content-library explanation.
- [x] Add `返回生涯记录` to Discover list and preview surfaces, routed to `/library/:module`.
- [x] Replace Discover import success and duplicate feedback with `已收进生涯记录` / `已在生涯记录里，信息已刷新`.
- [x] Give imported Discover results one main next action: `去记录`, with `继续发现` or `返回生涯记录` as secondary navigation.
- [x] Reframe preview-page `收藏` action as `收进记录`, while preserving the existing import/favorite backend behavior.
- [x] Run Impeccable detector on touched Discover files and clear `gray-on-color` warnings by separating active/inactive pill classes and using `text-[#06121f]` on sky/white active pills.
- [x] Run frontend typecheck, focused Discover/Library route E2E, and Discover write coverage.

## Audit-Driven Phase 3 Detail Record Surface

Status: Completed

- [x] Keep Detail first screen focused on cover, title, summary, status, rating, private moment entry, and episode/chapter progress.
- [x] Remove the visible source badge from the Detail first-screen meta chips.
- [x] Rename visible `收藏语义` to `追看状态`.
- [x] Stop rendering `角色介绍` and `相关条目` as always-on Detail sections; enriched data remains available in the Detail VM for later scoped views.
- [x] Add a pure career-score model with dimensions for story, character, craft, sound/mood, and personal affinity.
- [x] Keep old `score` compatible as total score when no dimension scores exist.
- [x] Verify the career-score model clamps invalid scores and does not mutate input.
- [x] Persist dimension scores in the existing Detail record metadata contract instead of keeping them as front-end-only state.
- [x] Split the rating UI into a quick total-score layer and an expandable dimension-score layer.
- [x] Verify a saved dimension rating can be read back from the backend Detail API as `scoreDimensions`.
- [x] Confirm moment image upload, album selection, and Circle sync remain inside the `添加感想` form.
- [x] Confirm episode/chapter navigation remains the only numeric progress-recording surface.
- [x] Clear Impeccable detector warnings in touched Detail components.
- [x] Run frontend typecheck, focused Detail route E2E, focused Detail/Circle form E2E, and focused career-score unit test.

## Audit-Driven Phase 4 Calendar Productization

Status: Completed

- [x] Keep `追番动态` split into `当季番剧表` and `目前追更表`.
- [x] Keep the seasonal board honest until a real source is wired; no fake seasonal list.
- [x] Add a pure seasonal-board view model with title, cover, air date, platform, and in-library state.
- [x] Verify seasonal-board empty state, field normalization, sorting, and immutable input behavior.
- [x] Keep the current week grid, module tabs, and week navigation for `目前追更表`.
- [x] Reduce whole-week empty state to one current-module primary action, with previous-week navigation demoted.
- [x] Keep update cards with Detail targets going to `#record-progress`; no-target cards go to current-module Discover.
- [x] Clear Impeccable detector warnings in touched Calendar files.
- [x] Run frontend typecheck, focused Calendar route E2E, Calendar week-grid E2E, and focused seasonal-board unit test.

## Audit-Driven Phase 5 Mine Identity Entrypoints

Status: Completed

- [x] Reframe the Mine right-rail Album entry from module language to `身份素材`, while keeping the existing `/album` target.
- [x] Reframe the Mine right-rail Circle entry from module language to `公开动态`, while keeping the existing `/circle` target.
- [x] Keep the low-frequency Settings entry under `偏好与备份` in Mine instead of the mobile bottom nav.
- [x] Keep Album homepage bounded to real material sources and custom-folder creation; demo asset/folder query links remain absent.
- [x] Keep Circle homepage publishing behind one publish menu; share/delete remain secondary post-menu actions and old query write paths remain absent.
- [x] Treat `/mine/share` as an honest public-boundary route: if public profile is disabled, the route smoke accepts the not-open state instead of faking availability.
- [x] Run frontend typecheck, focused Mine/Album/Circle route E2E, and Impeccable detector on the touched Mine route surface.

## Audit-Driven Phase 6 Settings Containment

Status: Completed

- [x] Keep desktop Settings as the left-bottom icon entry, outside the four main navigation links.
- [x] Keep mobile Settings reachable from Mine `偏好与备份`, not the mobile bottom nav.
- [x] Move the Settings `Pro 能力边界` block below the active settings content so daily settings remain the first task surface.
- [x] Keep Pro, AI, report, sync, and template states as honest boundary copy rather than fake completed actions.
- [x] Keep report cadence visible in notification settings while Dashboard does not render monthly/annual report bodies as permanent cards.
- [x] Run frontend typecheck, focused settings route E2E, focused settings form E2E, and Impeccable detector on the touched Settings surface.

## Venera Parity Source Capability Flags

Status: Completed

- [x] Audit unchecked Venera parity plan items against the current implementation instead of assuming stale checkboxes are still true gaps.
- [x] Mark reading-history `page/maxPage/chapterGroup/readEpisodes` as completed with concrete schema, service, Detail VM, and reader-write evidence.
- [x] Split comic source capability flags for images, comments, chapter comments, ratings, and archive download.
- [x] Show Settings capability badge `图片` only for MangaDex and CopyManga, the sources currently wired to the reader proxy.
- [x] Keep unsupported comments/ratings/archive badges hidden so UI does not imply unfinished source features.
- [x] Run focused catalog/settings unit tests and frontend typecheck.

Next Venera parity slices:

- [x] Add selected-chapter download UI on the comic detail chapter list using the existing `enqueueDownloadAction`.
- [ ] Add pure-local reader manifest for completed downloads so local comic reading no longer depends on the online source manifest.
  - [x] Backend local manifest branch returns downloaded local page proxy URLs from `itemId/chapterId` without `source/sourceItemId`.
  - [x] Frontend local reader links and route fetch the local manifest when no source query is present.
  - [x] Focused backend/frontend tests, backend build, and frontend typecheck pass.
  - [ ] OpenCLI browser smoke is waiting for an approved restart of the stale 4000 backend.
- [x] Design and implement the reader single-page image favorite model, storage, reader UI, and grouped item view.
  - [x] Added owner-scoped `ComicImageFavorite` persistence and list/add/remove contracts.
  - [x] Added reader current-page favorite toggle and in-chapter favorite strip.
  - [x] Added the item-level image favorite page grouped by chapter.
  - [ ] Local migration deploy and browser write smoke are blocked until Docker/Browser Bridge recover.
- [x] Connect Komiic, ZaiManhua, ManhuaGui, YKMH, Manwaba, Hot Manga, Hitomi, WNACG, jcomic, ManhuaRen, MH1234, H-Comic, Happy, IKMMH, MXS, GoDa, MH18, and CCC as common comic sources for aggregate keyword search.
  - [x] Added Komiic, ZaiManhua, ManhuaGui, YKMH, Manwaba, Hot Manga, Hitomi, WNACG, jcomic, ManhuaRen, MH1234, H-Comic, Happy, IKMMH, MXS, GoDa, MH18, and CCC to comic aggregate sources only for keyword/filter searches; recommendation/no-keyword flow stays bounded to the existing stable sources.
  - [x] Kept Komga, Kavita, and Lanraragi out of global aggregate search because they depend on a user-provided server/account configuration.
  - [x] Confirmed Manwaba has no upstream Venera source-favorites contract; its source favorites stay hidden by design while image reading remains exposed.
  - [x] Verified aggregate selection, common-source field mapping, backend unit coverage, and frontend catalog capability boundaries.
- [x] Add Hitomi detail preview, single-gallery chapter entry, and online image reading.
  - [x] Hitomi `getBySourceItemId` reads `galleries/{id}.js` and maps gallery metadata, cover, tags, source URL, and page count.
  - [x] Hitomi `listChapters` exposes a single `gallery` reader entry for the gallery id.
  - [x] Hitomi image reading uses Venera-compatible hash-path and `gg.js` base URL rules, and the catalog exposes `图片` only after tests cover the manifest path.
- [x] Add YKMH detail preview, chapter sync, and online image reading.
  - [x] YKMH search now stores the `/manhua/{slug}/` slug as the source item id, with a numeric fallback for older rows.
  - [x] YKMH `getBySourceItemId` and `listChapters` read the mobile detail page and map author/status/tags/summary plus real chapter links.
  - [x] YKMH image reading maps mobile chapter `chapterImages` arrays through the existing reader proxy contract and exposes `图片` only after focused tests pass.
- [x] Add ZaiManhua detail preview, chapter sync, and online image reading.
  - [x] ZaiManhua `getBySourceItemId` and `listChapters` read the Venera app detail API and map grouped chapters.
  - [x] ZaiManhua image reading uses the app chapter API, preferring `page_url_hd` before `page_url`.
  - [x] ZaiManhua source favorites are now wired through the Venera subscription API.
- [x] Add jcomic detail preview, chapter sync, and online image reading.
  - [x] jcomic `getBySourceItemId` and `listChapters` read `/eps/{id}` and map page links for the current comic.
  - [x] jcomic image reading uses `/page/{id}/{ep}` and extracts `img.comic-thumb` pages.
  - [x] jcomic exposes `图片` only after focused backend and catalog tests pass.
- [x] Add MH1234 detail preview, chapter sync, and online image reading.
  - [x] MH1234 `getBySourceItemId` reads `/comic/{id}.html` and maps title, author/category tags, cover, summary, update time, and chapter count.
  - [x] MH1234 `listChapters` maps `/comic/{comicId}/{chapterNo}.html` links into stable `{comicId}_{chapterNo}` chapter ids.
  - [x] MH1234 image reading parses `chapterImages` with `chapterPath` and exposes `图片` only after focused backend and catalog tests pass.
- [x] Add H-Comic detail preview, single-gallery chapter entry, and online image reading.
  - [x] H-Comic search/detail now parse Venera-style SvelteKit page data instead of treating the page as a raw JSON endpoint.
  - [x] H-Comic `listChapters` exposes a single chapter id shaped as `comic_source|media_id|num_pages`.
  - [x] H-Comic image reading builds `h-comic.link/api/{source}/{mediaId}/pages/{page}` URLs and exposes `图片` only after focused backend and catalog tests pass.
- [x] Add Happy detail preview, chapter sync, and online image reading.
  - [x] Happy `getBySourceItemId` reads `/manga/{code}` and maps mobile detail HTML plus embedded `mip-data`.
  - [x] Happy `listChapters` reads the paged `chapterByPage` API in ascending order.
  - [x] Happy image reading maps the `reading` API scans and filters out next-chapter preload images before exposing `图片`.
- [x] Add ManhuaRen detail preview, chapter sync, and online image reading.
  - [x] ManhuaRen `getBySourceItemId` reads the source detail page and maps title, cover, author, status, tags, summary, update time, and chapter count.
  - [x] ManhuaRen `listChapters` preserves source chapter URLs as stable reader chapter ids.
  - [x] ManhuaRen image reading unpacks the Venera-style packed chapter script without executing remote code, then exposes `图片`.
- [x] Add MXS detail preview, chapter sync, and online image reading.
  - [x] MXS `getBySourceItemId` reads `/book/{id}` and maps title, author, tags, cover, summary, update time, and chapter count.
  - [x] MXS `listChapters` maps `#detail-list-select` `/chapter/{epId}` links into stable reader chapter ids.
  - [x] MXS image reading parses chapter-page lazy image URLs, normalizes image hosts to the configured site base, and exposes `图片`.
- [x] Add GoDa detail preview, chapter sync, and online image reading.
  - [x] GoDa `getBySourceItemId` reads `/manga/{id}`, maps detail metadata, and uses `#mangachapters[data-mid]` as the API manga id.
  - [x] GoDa `listChapters` reads `manga/get?mid=...&mode=all` and preserves `{mangaId}@{chapterId}` reader chapter ids.
  - [x] GoDa image reading maps `chapter/getinfo?m=...&c=...` image payloads through the configured image host and exposes `图片`.
- [x] Add MH18 detail preview, chapter sync, and online image reading.
  - [x] MH18 `getBySourceItemId` reads `/manga/{id}`, maps detail metadata, and uses `#mangachapters[data-mid]` as the chapter API manga id.
  - [x] MH18 `listChapters` reads `manga/get?mid=...&mode=all` HTML and preserves `{data-ms}@{data-cs}` reader chapter ids.
  - [x] MH18 image reading maps `chapter/getcontent?m=...&c=...` `#chapcontent` images and exposes `图片`.
- [x] Add CCC detail preview, chapter sync, and source favorites.
  - [x] CCC `getBySourceItemId` reads `/book/{id}/info` and maps title, subtitle, cover, summary, author/type/tag metadata, update time, and explicit remote favorite state.
  - [x] CCC `listChapters` reads `/book/{id}/chapter` and preserves chapter ids while marking paid chapters without claiming image readability.
  - [x] CCC source favorites now read `/bookcase/collections` and add/remove through `/book/{id}/collect`; `图片` stays hidden because Venera's image path requires encrypted response decoding.
- [x] Add IKMMH detail preview, chapter sync, online image reading, and source favorites.
  - [x] IKMMH `getBySourceItemId` reads `/book/{id}/` and maps title, author, tags, cover, summary, update time, and chapter count.
  - [x] IKMMH `listChapters` reads `/api/comic/zyz/chapterlink?id={id}` and preserves full chapter URLs as stable reader chapter ids.
  - [x] IKMMH image reading parses chapter-page `img.lazy[data-src]` with chapter referer, and source favorites read/write through `/user/bookcase` plus `/api/user/bookcase/add|del`.
- [x] Add Hot Manga and Komiic source favorites.
  - [x] Hot Manga now reads `/api/v3/member/collect/comics` and adds/removes favorites through the CopyManga-like `/api/v3/member/collect/comic` contract after resolving the detail `uuid`.
  - [x] Komiic now exposes multi-folder source favorites through `myFolder`, `comicInAccountFolders`, `folderComicIds`, `comicByIds`, `addComicToFolder`, `removeComicToFolder`, `createFolder`, and `removeFolder`.
  - [x] Catalog now exposes Komiic remote folders and Hot Manga single-folder favorites while keeping ManhuaGui source favorites hidden until full contracts exist.
- [x] Add WNACG source favorites.
  - [x] WNACG now reads remote folders from `/users-addfav-id-210814.html` and folder-scoped favorites from `/users-users_fav-page-{page}-c-{folderId}.html.html`.
  - [x] WNACG now adds favorites with `/users-save_fav-id-{comicId}.html`, removes by resolving `favoriteId` then calling `/users-fav_del-id-{favoriteId}.html?ajax=true`, and creates/deletes folders through `/users-favc_save-id.html` / `/users-favclass_del-id-{folderId}.html?ajax=true`.
  - [x] Catalog now exposes WNACG `favoriteFolders`.
  - [x] ManhuaGui source favorites remain hidden until a complete safe mutation contract exists.
- [x] Add ZaiManhua source favorites.
  - [x] ZaiManhua now reads `/comic/sub/list?status=0&page={page}&size={size}` with the saved bearer token.
  - [x] ZaiManhua now adds/removes favorites through `/comic/sub/add|del?comic_id={id}` and treats `errno === 0` as success.
  - [x] Catalog now exposes ZaiManhua `favorites` and `favoriteList`.
- [x] Audit ManhuaGui and Manwaba favorite parity.
  - [x] ManhuaGui source favorites remain hidden because upstream only supports list/add and explicitly does not support remove.
  - [x] Manwaba source favorites are no longer tracked as a pending gap because the upstream Venera source has no `favorites` contract.
- [x] Add JM detail preview and chapter sync without exposing image reading.
  - [x] JM `getBySourceItemId` reads `/album?id=...` and maps album metadata, cover, source URL, and tags.
  - [x] JM `listChapters` maps album `series` entries and falls back to one chapter for single-album payloads.
  - [x] JM remains outside the `图片` capability until the image unscrambling/rendering pipeline exists.

## Venera Parity Selected Chapter Download UI

Status: Completed

- [x] Add a real-chapter-only download option model so fallback chapter numbers do not produce impossible download actions.
- [x] Add a Detail chapter download panel with checkboxes, select-all/clear actions, and `enqueueDownloadAction` submission.
- [x] Keep whole-comic download and download manager links unchanged.
- [x] Verify with focused unit test, frontend typecheck, Playwright selected-chapter E2E, and OpenCLI real/fallback Detail extracts plus console checks.

## Venera Parity Pure Local Reader Manifest

Status: Verification blocked by stale running backend

- [x] Backend supports local-first chapter manifests using downloaded `ComicPageAsset` rows.
- [x] Local manifest page URLs use `/api/v1/comic/image?itemId=...&chapterId=...&page=...` and do not include online source identifiers.
- [x] Frontend local shelf/reader route can open `/reader/comic/:itemId/:chapterId` without source query params.
- [x] Focused backend/frontend tests, backend build, and frontend typecheck pass.
- [ ] Browser smoke needs the existing 4000 backend restarted so the in-app browser stops hitting the old source-required route behavior.
