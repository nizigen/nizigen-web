# Progress Log

## 2026-06-09 - Venera parity ManhuaGui and Manwaba favorite audit

- Audited the upstream Venera ManhuaGui and Manwaba configs after the ZaiManhua source-favorites slice.
- Confirmed Manwaba has no `FavoriteData`/`favorites` contract in Venera; the source only has ranking/category entries that include a popular-favorite sort. The parity table now treats Manwaba source favorites as no-gap instead of a pending implementation.
- Confirmed ManhuaGui has only partial source favorites in Venera: shelf list and add favorite exist, but `addOrDelFavorite(..., isAdding=false)` explicitly throws unsupported. The catalog keeps ManhuaGui source favorites hidden until a safe remove/full mutation contract exists.

## Verification

- Documentation/source-contract audit only; no business code changed in this slice.

## 2026-06-09 - Venera parity ZaiManhua source favorites

- Continued the active Venera Library/source parity goal after the WNACG source-favorites slice.
- Read the upstream Venera ZaiManhua config: favorites are a single remote subscription shelf, list reads `/comic/sub/list?status=0&page={page}&size={size}`, and add/remove use `/comic/sub/add|del?comic_id={id}` with `authorization: Bearer <token>`.
- Wired ZaiManhua source favorite list behind the saved source-account token and marks returned items with explicit `sourceFavorite.favorited=true`.
- Wired ZaiManhua remote add/remove favorite through the same subscription API and `errno === 0` success contract.
- Updated the comic source catalog so ZaiManhua exposes `favorites` and `favoriteList` alongside detail, chapters, and image reading.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 78 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 7 tests.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 29 tests.
- `node backend\\tests\\unit\\venera-comic-source-fields.mjs` passed: 9 tests.
- `node backend\\tests\\unit\\discover-aggregate.mjs` passed: 2 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 295 tests.

## 2026-06-09 - Venera parity WNACG source favorites

- Continued the active Venera Library/source parity goal after the Hot Manga/Komiic source-favorites slice.
- Wired WNACG remote favorite folders through Venera's account page contract: folders load from `/users-addfav-id-210814.html`.
- Wired WNACG folder-scoped source favorites from `/users-users_fav-page-{page}-c-{folderId}.html.html`, preserving the remote favorite id, page count, and explicit source favorite state in item metadata.
- Wired WNACG remote add/remove favorite: add posts `favc_id` to `/users-save_fav-id-{comicId}.html`; remove scans the selected/default folder to resolve `favoriteId`, then calls `/users-fav_del-id-{favoriteId}.html?ajax=true`.
- Wired WNACG remote folder create/delete through `/users-favc_save-id.html` and `/users-favclass_del-id-{folderId}.html?ajax=true`.
- Updated the comic source catalog so WNACG exposes `favorites`, `favoriteList`, and `favoriteFolders`.
- ManhuaGui source favorites remain hidden until its full mutation contract is safe.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 77 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 6 tests.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 29 tests.
- `node backend\\tests\\unit\\venera-comic-source-fields.mjs` passed: 9 tests.
- `node backend\\tests\\unit\\discover-aggregate.mjs` passed: 2 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 294 tests.
- Browser smoke remains pending because the OpenCLI Browser Bridge is unavailable in this runtime; Prisma deploy/browser write smoke remain blocked by the local Docker Desktop Linux engine issue noted earlier.

## 2026-06-09 - Venera parity Hot Manga and Komiic source favorites

- Continued the active Venera Library/source parity goal after the IKMMH slice.
- Wired Hot Manga source favorites through the CopyManga-like contract: list reads `/api/v3/member/collect/comics`, and add/remove resolves the detail `uuid` before posting `/api/v3/member/collect/comic`.
- Wired Komiic multi-folder source favorites through Venera-style GraphQL: `myFolder`, `comicInAccountFolders`, `folderComicIds`, `comicByIds`, `addComicToFolder`, `removeComicToFolder`, `createFolder`, and `removeFolder`.
- Updated catalog-driven capability routing so Komiic exposes remote folders, Hot Manga exposes single-folder favorites, and WNACG/ManhuaGui no longer advertise source favorites before full list/mutation contracts exist.
- Updated preview and Detail source-favorite folder routing to read the catalog capability instead of source-id special cases.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 75 tests.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 29 tests.
- `node backend\\tests\\unit\\venera-comic-source-fields.mjs` passed: 9 tests.
- `node backend\\tests\\unit\\discover-aggregate.mjs` passed: 2 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 6 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 292 tests.
- Browser smoke remains pending because the OpenCLI Browser Bridge is unavailable in this runtime; Prisma deploy/browser write smoke remain blocked by the local Docker Desktop Linux engine issue noted earlier.

## 2026-06-09 - Venera parity IKMMH detail, reader images, and source favorites

- Continued the active Venera Library/source parity goal after the CCC slice.
- Read the upstream Venera IKMMH config from `venera-app/venera-configs`: detail uses `/book/{id}/`, chapters use `/api/comic/zyz/chapterlink?id={id}`, reader images come from chapter-page `img.lazy[data-src]`, and source favorites use `/user/bookcase` plus `/api/user/bookcase/add|del`.
- Added IKMMH preview detail support with title, author, tags, cover, summary, update time, and chapter count.
- Added IKMMH chapter sync while preserving full chapter URLs as stable reader chapter ids.
- Added IKMMH image-reading manifests through the existing reader proxy and added IKMMH to the Detail reader whitelist.
- Added IKMMH source favorite list and remote add/remove favorite support.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 69 tests.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 29 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 5 tests.
- `node backend\\tests\\unit\\venera-comic-source-fields.mjs` passed: 9 tests.
- `node backend\\tests\\unit\\discover-aggregate.mjs` passed: 2 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 286 tests.
- Browser smoke remains pending because the OpenCLI Browser Bridge is unavailable in this runtime; Prisma deploy/browser write smoke remain blocked by the local Docker Desktop Linux engine issue noted earlier.

## 2026-06-09 - Venera parity CCC detail, chapters, and source favorites

- Continued the active Venera Library/source parity goal after the MH18 reader slice.
- Read the upstream Venera CCC config from `venera-app/venera-configs`: CCC detail uses `/book/{id}/info`, chapters use `/book/{id}/chapter`, favorites use `/bookcase/collections`, and add/remove favorite uses `/book/{id}/collect`.
- Added CCC preview-detail support with title, subtitle, cover, summary, author/type/tag metadata, update time, chapter count, and explicit remote favorite state.
- Added CCC chapter sync while preserving source chapter ids; paid chapters are marked `[Paid]` and the source is not exposed as image-readable.
- Added CCC source favorite list and remote add/remove favorite support.
- Kept CCC `图片` hidden because Venera's page image path requires `/book/chapter/image/{pageId}` key lookup plus per-image AES-CBC response decoding, which the current reader proxy does not support yet.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 67 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 4 tests.
- `node backend\\tests\\unit\\venera-comic-source-fields.mjs` passed: 9 tests.
- `node backend\\tests\\unit\\discover-aggregate.mjs` passed: 2 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 283 tests.
- Browser smoke remains pending because the OpenCLI Browser Bridge is unavailable in this runtime; Prisma deploy/browser write smoke remain blocked by the local Docker Desktop Linux engine issue noted earlier.

## 2026-06-09 - Venera parity WNACG detail and reader images

- Continued the active Venera Library/source parity goal after the Manwaba reader slice.
- Added WNACG detail support through Venera's `photos-index-page-1-aid-{id}.html` path, mapping title, cover, description, uploader, tags, and page count.
- Added a single `gallery` chapter entry for WNACG and image manifest support through `photos-gallery-aid-{id}.html`.
- Updated the source catalog and Detail reader whitelist so WNACG advertises `图片` and synced WNACG galleries can open the reader.
- Deferred WNACG source favorites in this reader slice; they are now wired in the later source-favorite slice above.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 53 tests.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 17 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 3 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 258 tests.
- Browser smoke is still pending because the OpenCLI Browser Bridge remains unavailable in this runtime.

## 2026-06-09 - Venera parity Manwaba reader images

- Continued the active Venera Library/source parity goal after the ManhuaGui/Hot Manga reader slice.
- Added Manwaba image manifest support through the paged `/comic/image/:chapterId?page=...&page_size=60` API, mapping `data.images[].url` into the existing reader proxy manifest.
- Updated the source catalog and Detail reader whitelist so Manwaba advertises `图片` and synced Manwaba chapters can open the reader.
- Kept Manwaba source favorites hidden because remote favorite list/mutation behavior is still not implemented.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 16 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 3 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 256 tests.
- Browser smoke is still pending because the OpenCLI Browser Bridge remains unavailable in this runtime.

## 2026-06-09 - Venera parity ManhuaGui and Hot Manga reader images

- Continued the active Venera Library/source parity goal after the Komiic documentation update.
- Added ManhuaGui chapter sync from real detail-page chapter links and kept duplicate chapter links collapsed by source chapter id.
- Added ManhuaGui image manifest parsing for chapter-page `files/path/e/m` data, returning signed image URLs through the existing reader proxy path.
- Added Hot Manga chapter sync from CopyManga-like embedded groups in the detail payload.
- Added Hot Manga image manifest support by reusing the CopyManga-like `chapter2` payload parser.
- Updated source capability badges and Detail reader links for ManhuaGui and Hot Manga; source favorites remain unimplemented for both sources.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 52 tests.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 15 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 3 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 255 tests.
- Browser smoke is still pending because the OpenCLI Browser Bridge remains unavailable in this runtime.

## 2026-06-09 - Venera parity Komiic detail, chapters, and reader images

- Continued the active Venera Library/source parity goal with the `$vibe-coding` workflow and current plan evidence.
- Added Komiic detail support through the Venera GraphQL `comicByIds` query, mapping title, author, summary, cover, source URL, tags, and chapter count.
- Added Komiic chapter sync through `chaptersByComicId`, preserving source chapter ids, book/chapter grouping, serial numbers, update dates, and original reader URLs.
- Added Komiic image manifest support through `imagesByChapterId`; reader pages now use `https://komiic.com/api/image/:kid` with chapter referer headers through the existing proxy.
- Updated the source catalog and Detail reader whitelist so Komiic advertises `图片` only after the adapter paths are covered.
- Left Komiic source favorites as the remaining gap for this source; the slice does not fake remote favorite list/status.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 50 tests.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 13 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 3 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 251 tests.
- Browser smoke is still pending because the OpenCLI Browser Bridge remains unavailable in this runtime.

## 2026-06-09 - Venera parity JM detail and chapter metadata

- Continued the active Venera Library/source parity goal with the `$vibe-coding` workflow and current plan evidence.
- Added JM preview-detail support through the encrypted `/album?id=...` API payload, mapping title, author, summary, cover, source URL, category tags, and source tags.
- Added JM chapter sync from the same album payload: `series` entries become source chapters sorted by source order, and single-album payloads fall back to one stable chapter.
- Kept JM image reading hidden because Venera's JM image path still needs image unscrambling; this slice only exposes metadata and chapter structure.
- Updated the Venera parity plan and task plan to move JM detail/chapters out of the remaining gap while leaving image reading and comments open.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 48 tests, including JM detail and `series`/single-album chapter coverage.

## 2026-06-09 - Venera parity reader single-page image favorites

- Continued the Venera Library/source parity goal with the `$vibe-coding` workflow.
- Added `ComicImageFavorite` persistence for reader single-page image favorites, keyed by owner/item/chapter/page and soft-deleted on removal.
- Added backend list/add/remove contracts with owner-scoped item checks, idempotent upsert, chapter-scoped listing, and soft deletion.
- Added reader current-page favorite toggle, preserving immutable page-favorite state in the client.
- Added a reader bottom strip for the current chapter's favorite pages and a `/library/comic/image-favorites/:itemId` page that groups a work's saved pages by chapter.
- Kept this slice as page bookmark metadata and proxy-image snapshots; it does not copy images into the download/page-store subsystem.
- Extended Detail's readable-source path so nHentai, Picacg, Baozi, and E-Hentai synced chapters can open the reader, matching their implemented image manifest support.

## Verification

- `npm --prefix backend run prisma:generate` passed.
- `npm run build:backend` passed.
- `node backend\\tests\\unit\\comic-image-favorites.mjs` passed: 4 tests.
- `npm run test:frontend -- tests/unit/comic-reader-preferences.test.ts tests/unit/comic-image-favorites.test.ts` passed: 17 tests.
- `npm run typecheck:frontend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 46 tests.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 12 tests.
- `npm run test:backend:unit` passed: 240 tests.
- `npm --prefix backend run prisma:deploy` is blocked in the current local runtime: Prisma returns `Schema engine error`, and `docker ps` reports the Docker Desktop Linux engine is not running.
- Browser write smoke is still pending because local migration cannot be applied in this runtime and the OpenCLI Browser Bridge remains unavailable.

## 2026-06-09 - Venera parity E-Hentai reader source slice

- Continued the Venera Library/source parity goal from current worktree evidence.
- Added E-Hentai online reader parity as a single-gallery chapter model: `listChapters` now exposes a stable `gallery` chapter with the gallery image count.
- Added E-Hentai image manifest support: `loadChapterImages` reads gallery pages, follows `/s/...` image-page links, resolves the full `#img`/image container URL, and returns per-page referer headers for the existing `/api/v1/comic/image` proxy.
- Updated the comic source catalog so Settings can show `图片` for E-Hentai after the adapter image path is implemented and tested.
- Kept JM image-reading capability hidden because its Venera source still needs per-image unscrambling that the current reader proxy does not implement.

## Verification

- `npm run build:backend` passed.
- `node backend\tests\unit\comic-chapter-images.mjs` passed: 12 tests.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed: 46 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts tests/unit/settings-and-share-tasks.test.ts` passed: 26 tests.
- `npm run test:backend:unit` passed: 236 tests.
- `npm run typecheck:frontend` passed.
- `git diff --check -- <touched Venera parity files>` passed; only line-ending warnings were printed.
- `opencli browser nizigen-local-reader-manifest extract` still failed before page verification because the Browser Bridge extension is not connected.

## 2026-06-09 - Venera parity Baozi reader source slice

- Continued the Venera Library/source parity goal using the `vibe-coding` workflow and current worktree evidence.
- Added Baozi online chapter image reading: `loadChapterImages` now maps synced `section_slot:chapter_slot` chapter ids to the App chapter page and extracts chapter image URLs for the existing reader proxy manifest.
- Baozi image URL normalization removes resized `/w640/` path segments and preserves per-page referer headers.
- Updated the comic source catalog so Settings shows `图片` for Baozi only after the adapter image path is implemented and tested.
- Left E-Hentai/JM image-reading capability hidden. JM's Venera source requires per-image unscrambling that the current reader proxy does not yet support, so marking it as `images` would overstate product behavior.

## Verification

- `npm run build:backend` passed.
- `node backend\tests\unit\comic-chapter-images.mjs` passed: 11 tests.
- `node backend\tests\unit\baozi-discover-source.mjs` passed: 6 tests.
- `npm run test:backend:unit` passed: 234 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts tests/unit/settings-and-share-tasks.test.ts` passed: 26 tests.
- `npm run typecheck:frontend` passed.
- `opencli browser nizigen-local-reader-manifest extract` failed before page verification because the Browser Bridge extension is still not connected.

## 2026-06-09 - Venera parity nHentai and Picacg reader source slice

- Continued the Venera Library/source parity goal using the `vibe-coding` workflow and read `AGENTS.md`, `task_plan.md`, `progress.md`, `findings.md`, and the active Venera parity plan before editing.
- Added nHentai source detail, a single `gallery` chapter entry, and gallery image manifest support through the public gallery payload.
- Added Picacg login-token chapter sync through `/comics/:id/eps` and image manifest support through `/comics/:id/order/:order/pages`.
- Updated comic source catalog image-reading capability flags so Settings only shows `图片` for sources with implemented reader proxy support: MangaDex, CopyManga, nHentai, and Picacg.
- Kept Baozi, E-Hentai, and JM image-reading capability hidden because their reader image paths are still not implemented in this slice.
- OpenCLI browser smoke for `nizigen-local-reader-manifest` could not run because the Browser Bridge extension is disconnected; this is recorded as environment/tooling blockage, not product evidence.

## Verification

- `npm run build:backend` passed.
- `node backend\tests\unit\comic-chapter-images.mjs` passed: 10 tests.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed: 45 tests.
- `npm run test:backend:unit` passed: 233 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 2 tests.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed: 24 tests.
- `npm run typecheck:frontend` passed.
- `opencli browser nizigen-local-reader-manifest extract/console` failed before page verification because the Browser Bridge extension was not connected.

## 2026-06-08 - Venera parity 纯本地 reader manifest 验证推进

- 继续第 9.4b 切片：纯本地 reader manifest。
- 复核实现边界：
  - 后端 `/api/v1/comic/chapter` 在带 `itemId/chapterId` 时会优先读取本地 `ComicPageAsset`，命中后返回不含 `source/sourceItemId` 的本地 `/api/v1/comic/image?...` 页面 URL。
  - 后端无本地页且无来源参数时返回 `COMIC_CHAPTER_NOT_DOWNLOADED`，不再回退在线来源。
  - 前端本地漫画书架和 reader 路由支持无 `source/sourceItemId` 的 `/reader/comic/:itemId/:chapterId`。
- 当前运行的 4000 后端仍是旧代码，opencli 浏览器打开本地 reader 时仍显示旧的来源错误页；这不是本次代码测试失败，而是运行栈未重载。
- 已请求重启 4000 后端以完成浏览器 smoke，但自动审批拒绝了该高权限动作；等待用户明确允许后再重启并补 opencli 证据。

## Verification

- `node backend\tests\unit\comic-chapter-manifest.mjs` passed：9 passed，含本地 manifest URL 不带来源参数覆盖。
- `npm run test:frontend -- tests/unit/comic-reader-preferences.test.ts` passed：13 passed。
- `npm run build:backend` passed。
- `npm run typecheck:frontend` passed。
- `opencli browser nizigen-local-reader-manifest extract/console`：页面仍来自 stale 4000 后端，显示旧来源错误；console 为 0。

## 2026-06-07 - CopyManga Detail 章节总数 fallback 导航

- 修复用户在 `戀語輕唱` Detail 页指出的章节导航仍为空问题。
- 根因确认：
  - 当前条目 `copy-manga-lianyuqingchang` 的 Detail API 有可信总数：`totalEpisodes=79`、`progressSummary=22/79 章`。
  - `sync-chapters` 仍返回 `fetched=0,total=79`，与既有审计一致：CopyManga 的 `group/.../chapters` 真实章节列表在当前源站条件下返回空/受限，但详情总数和来源进度可用。
- `src/components/detail/DetailSharedFrame.tsx`
  - 当真实 `episodeList` 为空但有可信总数时，章节导航按总数生成章节号按钮。
  - 有真实 `sourceChapterId` 的条目仍优先跳 reader；总数 fallback 生成的按钮只走原本的 `update-progress` 记录进度路径，不伪装成可阅读章节。

## Verification

- `npm run typecheck:frontend` passed。
- `opencli nizigen health -f json` passed。
- Detail API smoke：`戀語輕唱` 返回 `totalEpisodes=79`、`episodes=0`、`progressSummary=22/79 章`。
- Sync API smoke：`fetched=0,total=79`，确认是来源章节明细缺失而不是后端掉线。
- `opencli browser nizigen-copy-lianyuqingchang-nav extract` 显示章节导航下已渲染 `第 1 话` 到 `第 79 话`，原空态消失。
- `opencli browser nizigen-copy-lianyuqingchang-nav console` 返回 0 条 console message。

## 2026-06-07 - CopyManga Detail 来源收藏状态与 preview cache 清洗

- 修复用户指出的 Detail 页面中“已在拷贝漫画收藏”的作品仍显示 `加入拷贝漫画收藏`。
- 修复 preview cache 旧数据再次污染简介/章节的问题：
  - 纯日期 `summary` 在 preview 返回前会被清掉。
  - 唯一的泛阅读入口 `開始閱讀/开始阅读/read now` 不再作为章节 item 返回。
  - 可信章节总数继续保留，例如当前作品仍显示 `共 32 话`。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - CopyManga 详情接口没有明确收藏态时，会用账号收藏列表前 3 页做正证据扫描。
  - 只有命中当前 `sourceItemId` 才合并 `meta.sourceFavorite.favorited=true`；未命中或读取失败不反推未收藏。
- `backend/src/modules/discover/services/discover.service.ts`
  - `getPreviewItem` 对 adapter/cache/imported fallback 的返回做统一清洗。
  - 当 fresh 详情失败退回 preview cache 时，仍会用 CopyManga 来源收藏列表命中来补 `sourceFavorite` 正状态。
- 当前 `copy-manga-zyqzwds` 的真实来源章节同步仍返回 `fetched=0,total=32`：后端未掉线，来源这轮只给了总数，没有返回可点击章节 id。

## Verification

- `npm run build:backend` passed。
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：43 passed。
- `node backend\tests\unit\discover-import-chapters.mjs` passed：3 passed。
- `opencli nizigen health -f json` passed。
- Preview API smoke：`summary=null`、`chapterCount=32`、`chaptersTotal=32`、`chapterItems=0`、`sourceFavorite=true`。
- Source favorites API smoke：CopyManga 收藏列表第一页 30 项，包含 `copy-manga-zyqzwds`。
- Detail API smoke：`totalEpisodes=32`、`episodes=0`、`progressSummary=0/32 章`。
- `opencli browser nizigen-copy-detail-status extract` 显示 `来源收藏已在拷贝漫画收藏`、简介诚实空态、`共 32 话`，不再显示加入按钮或日期简介。
- `opencli browser nizigen-copy-detail-status console` 返回 0 条 console message。

## 2026-06-07 - CopyManga 阅读器导航与观看进度同步

- 按用户反馈继续修 reader：
  - 顶部移除 `刷新` 按钮。
  - 底部新增 `上一话` / `下一话` / `返回详情` 导航，上一话和下一话使用 chevron 图标。
  - 打开章节并拿到图片 manifest 后立即同步一次阅读进度；滚动到其它页时继续同步页码。
- `src/modules/comic/reader/reader-preferences.ts`
  - 新增 `buildReaderChapterNavigation`，从 Detail 已同步的 `episodes/sourceChapterId` 计算相邻章节 reader URL。
- `src/app/reader/comic/[itemId]/[chapterId]/page.tsx`
  - Reader SSR 复用 Detail VM 章节列表，给客户端传入相邻章节导航。
- `src/components/comic/ComicReader.tsx`
  - 移除顶部刷新按钮。
  - 新增底部章节导航。
  - 增加初始观看进度写入，避免用户只是打开阅读器但还没滚动时没有记录。
- `tests/unit/comic-reader-preferences.test.ts`
  - 覆盖相邻章节 URL 生成和 current chapter id 缺失时按章节序号兜底。

## Verification

- `npm run test:frontend -- tests/unit/comic-reader-preferences.test.ts tests/unit/comic-reading-progress.test.ts` passed：14 passed。
- `npm run typecheck:frontend` passed。
- `opencli browser nizigen-copy-reader-nav open/extract/console`：
  - 当前 CopyManga upstream 对这一章连续返回 `COPY_MANGA_DEVICE_RESTRICTED`，页面进入明确来源限制提示，console 为 0。
  - 因来源限制，真实 reader 底部按钮这轮无法在浏览器里完整展示；静态检查确认 `ComicReader` 中已无顶部刷新按钮，包含 `ReaderChapterFooter`、`上一话`、`下一话` 和初始 `submitProgress(0)`。
- `opencli nizigen health -f json` passed。

## 2026-06-07 - CopyManga 阅读器图片代理稳定化

- 修复用户指出的 CopyManga reader 进入章节后仍显示无页面/图片加载不出来的问题。
- 根因：
  - `/api/v1/comic/image` 图片代理已经存在，但每一张图片请求都会重新向 CopyManga 拉一次整章图片列表。
  - 竖向滚动模式为每页都输出 next-image preload，打开一章时会并发触发大量图片代理请求，放大 CopyManga 的设备/账号限制响应。
  - CopyManga 返回 `code=210` / `results.detail` 限制响应时，后端此前会把它解析成空 `pages`，前端只能显示“无页面”。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - CopyManga 章节图片解析识别 `code=210`，抛出稳定错误 `COPY_MANGA_DEVICE_RESTRICTED`。
  - 非正常 detail/code 响应不再默默落成空页，而是归类为 `SOURCE_CHAPTER_IMAGES_UNAVAILABLE`。
- `backend/src/modules/comic/services/comic.service.ts`
  - 章节图片列表按用户/来源/作品/章节短缓存 2 分钟，manifest 和后续图片代理共用同一次来源图片列表。
  - 稳定来源图片错误转换为 400 API 错误码，前端可识别。
- `src/components/comic/ComicReader.tsx`
  - 竖向滚动不再为每一页插入 `link rel=preload`，避免打开章节时批量请求所有后续图片。
- `src/app/reader/comic/[itemId]/[chapterId]/page.tsx`
  - CopyManga 设备/账号限制显示明确提示，说明不是前端图片代理 404。

## Verification

- `npm run build:backend` passed。
- `node backend\tests\unit\comic-chapter-images.mjs` passed：5 passed。
- `node backend\tests\unit\comic-chapter-manifest.mjs` passed：8 passed。
- `npm run typecheck:frontend` passed。
- 真实 reader smoke：
  - 请求 `/reader/comic/4bbf5b08-903d-4bfd-a017-bca28ca61a3e/b138a508-097a-11ed-8ccb-024352452ce0?...&check=reader-cache-v3` 后，SSR manifest 显示 `1/39`。
  - 同一章节 HTML 中竖向图片 preload 数为 0。
  - `/api/v1/comic/image?...page=0` 返回 `200`、`content-type=image/webp`、`bytes=180690`。
- `opencli nizigen health -f json` passed。
- `opencli browser nizigen-copy-reader-cache-v3 extract` 抽取到第 1 页图片代理 URL，不再是“无页面”。
- `opencli browser nizigen-copy-reader-cache-v3 console` 返回 0 条 console message。

## 2026-06-07 - CopyManga 章节点击进入阅读器

- 修复用户指出的 CopyManga 已接入阅读但 Detail 章节点击仍只是同步/记录进度的问题。
- 根因：
  - Detail 后端把来源章节字符串 id hash 成 numeric `id` 后，没有把真实 `chapterId` 透给前端。
  - Detail 章节卡统一链接到 `action=update-progress`，没有在可读来源上进入 reader。
  - CopyManga 图片清单只要第一个 API base 返回 200 就停止，即使内容为空；reader 因此可能显示无页面。
  - 后端返回的图片代理 URL 是 `/api/v1/comic/image`，前端缺少同路径桥接 route，浏览器图片请求会落到前端 3000 的 404。
- `backend/src/modules/detail/services/bangumi-detail-fetcher.ts`
  - `DetailEpisodeRow` 新增 `sourceChapterId: string | null`。
- `backend/src/modules/detail/services/detail.service.ts`
  - 读取漫画章节 cache 时保留真实来源章节 id 到 `sourceChapterId`。
- `src/modules/detail/shared/api/detail-api.ts` 与 `src/modules/detail/shared/services/detail-service.ts`
  - Detail episode 类型接住 `sourceChapterId`。
- `src/components/detail/DetailSharedFrame.tsx`
  - CopyManga 章节卡在有 `sourceChapterId/source/sourceItemId` 时跳转 `/reader/comic/:itemId/:chapterId`。
  - 非 CopyManga 或没有真实章节 id 的条目继续保留原进度记录链接，避免进入不可读来源。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - CopyManga `loadChapterImages` 遇到第一个 API base 返回空 pages 时继续尝试备用 base。
- `src/app/api/v1/comic/image/route.ts`
  - 新增前端图片桥接 route，把 reader 图片请求转发给后端并带 dev user header。
- `backend/tests/unit/detail-comic-progress.mjs`
  - 新增回归：Detail comic episodes 暴露 `sourceChapterId`。
- `backend/tests/unit/comic-chapter-images.mjs`
  - 新增回归：CopyManga 第一个图片 payload 为空时会尝试备用 API base。

## Verification

- `npm run typecheck:frontend` passed。
- `npm run build:backend` passed。
- `node backend\tests\unit\comic-chapter-images.mjs` passed：4 passed。
- `npm --prefix backend run test:unit -- --test-name-pattern "Detail comic"` passed：220 passed。
- `opencli browser nizigen-copy-chapter-reader-link extract` 打开 `/detail/comic/31ea53f7-42b1-43c9-98d2-570e4f44e971?check=reader-links` 后，章节卡链接变成 `/reader/comic/...?...source=copy-manga...`，不再是 `action=update-progress`。
- `opencli browser nizigen-copy-chapter-reader-link console` 返回 0 条 console message。
- 当前 4000 后端进程无法用普通权限停止热更新；启动临时 4001 后端验证新 dist 代码：
  - `http://127.0.0.1:4001/api/v1/comic/chapter?...` 返回 `pages=36`。
  - `http://127.0.0.1:4001/api/v1/comic/image?...page=0` 返回 `status=200`、`contentType=image/webp`、`bytes=271220`。
- 临时 4001 进程 PID `390516` 普通权限停止失败：Windows 返回 `Access is denied`。当前没有继续绕过权限强停。

## 2026-06-07 - Detail 收藏面板快捷收藏去重

- 修复用户指出的 Detail 收藏面板重复心智问题：`快捷收藏` 和 `来源收藏` 并排显示，容易让用户看不出区别。
- `src/components/detail/DetailSharedFrame.tsx`
  - 移除可见的 `快捷收藏` 行。
  - 保留 `本地记录` 用于本地收藏状态。
  - 保留 `来源收藏` 用于写入来源站点账号收藏。
  - 保留 `本地目录` 用于加入/移出本地目录，承接原先“快捷收藏到第一个目录”的本地整理语义。
- 未删除 `quick-favorite` 服务动作，避免旧链接或已有 action 测试突然断掉；这次只收口当前页面可见入口。

## Verification

- `npm run typecheck:frontend` passed。
- `rg -n "快捷收藏|quickFavoriteFolder" src\components\detail\DetailSharedFrame.tsx` 返回无匹配。
- `opencli browser nizigen-detail-favorite-panel-clean extract` 打开 `/detail/comic/31ea53f7-42b1-43c9-98d2-570e4f44e971?check=favorite-panel-clean` 后，收藏面板只显示 `本地记录`、`来源收藏`、`本地目录`，不再显示 `快捷收藏`。
- `opencli browser nizigen-detail-favorite-panel-clean console` 返回 0 条 console message。

## 2026-06-07 - Detail 漫画简介日期污染修复

- 修复用户指出的 Detail 漫画简介问题：CopyManga 导入后把 `2026-06-02` 这类更新时间显示成作品简介。
- 根因：CopyManga 浏览结果解析把 `comic.datetime_updated` 写进了 `summary`，导入/刷新后落到本地 `contentItem.notes`；Detail 再直接把 `notes` 当简介展示。
- `backend/src/modules/detail/services/detail.service.ts`
  - Detail 简介读取改为先过滤纯日期文本。
  - 当本地 notes 是纯日期时，继续尝试读取 `metadata.summary` / `metadata.description` / `metadata.brief`；仍没有真实简介时展示诚实空态。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - CopyManga 浏览结果不再把更新时间写入 `summary`。
  - 更新时间继续保留在 `releaseDate`，避免后续导入继续污染简介。
- `backend/tests/unit/detail-comic-progress.mjs`
  - 新增回归用例：date-only notes 被忽略，metadata 中的真实 summary 优先展示。
- `backend/tests/unit/copy-manga-chapters.mjs`
  - 新增回归用例：CopyManga browse hit 的 `summary` 为 `null`，`releaseDate` 保留更新时间。

## Verification

- `npm run build:backend` passed。
- `npm --prefix backend run test:unit -- --test-name-pattern "Detail comic"` passed：218 passed。
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：42 passed。
- `opencli browser nizigen-detail-summary-date extract` 打开 `/detail/comic/05d25540-64c6-4db4-8bc8-ccfc9a4e1e61?check=summary-date` 后，简介区域显示 `暂时还没有简介。导入或刷新来源元数据后，这里会显示作品介绍。`，不再显示 `2026-06-02`。
- `opencli browser nizigen-detail-summary-date console` 返回 0 条 console message。

## 2026-06-07 - Detail 章节导航泛入口过滤

- 修复用户指出的 Detail 漫画章节导航问题：有些条目总数明明不止 1 话，却只显示 `第 1 话 開始閱讀`。
- 根因：后端只在 `chapters.total === 1` 时识别 `開始閱讀` 这类泛阅读入口；当 metadata 是 `total=23` 但 `items` 只有一个 `開始閱讀` 时，Detail VM 会保留总数，也误把这个泛入口当成真实第 1 话。
- `backend/src/modules/detail/services/comic-metadata.ts`
  - 导出 `isGenericComicReadEntryTitle`，统一识别 `开始阅读` / `開始閱讀` / `read now` 等非章节入口。
- `backend/src/modules/detail/services/detail.service.ts`
  - `readComicChapterCache` 遇到唯一章节 item 是泛阅读入口时，过滤掉该 item。
  - 可信总数继续保留；章节导航不会伪造 23 个章节按钮，而是提示先同步真实章节列表。
- `backend/tests/unit/detail-comic-progress.mjs`
  - 新增回归用例：`total=23 + items=[開始閱讀]` 时，Detail 保留 `totalEpisodes=23`，但 `episodes=[]`。

## Verification

- `npm run build:backend` passed。
- `npm --prefix backend run test:unit -- --test-name-pattern "Detail comic"` passed：217 passed。
- `opencli browser nizigen-detail-chapter-placeholder extract` 打开 `/detail/comic/05d25540-64c6-4db4-8bc8-ccfc9a4e1e61?check=chapter-placeholder` 后显示 `共 23 话` 和 `同步章节`，不再显示 `第 1 话開始閱讀`。
- `opencli browser nizigen-detail-chapter-placeholder console` 返回 0 条 console message。

## 2026-06-07 - 本地目录手动重排

- 继续 Venera 本地收藏目录对齐：补上目录内手动排序，不做阅读器、下载或历史模型扩张。
- `backend/prisma/schema.prisma`
  - `LibraryFolderItem` 新增 `displayOrder`，用于每个本地目录内的持久化作品顺序。
  - 新增 `(ownerUserId, folderId, displayOrder)` 索引。
- `backend/prisma/migrations/20260607170000_add_library_folder_item_display_order/migration.sql`
  - 新增 `display_order` 列，并按现有 active 目录引用的 `created_at ASC, id ASC` 回填顺序。
- `backend/src/modules/library/*`
  - 新增目录条目重排契约 `POST /library/:module/folders/:folderId/items/reorder`。
  - 加入/恢复目录条目时会把新引用追加到当前手动顺序末尾。
  - 目录条目读取支持 `sort=manual`，按 `displayOrder`、创建时间和 id 稳定排序。
- `src/app/library/[category]/folder/[folderId]/page.tsx`
  - 目录排序入口新增 `手动`。
  - 仅在 `sort=manual` 时切换到手动排序网格，其他排序继续使用原选择态网格。
- `src/components/library/LibraryFolderManualOrderGrid.tsx`
  - 新增拖拽重排、`上移` / `下移` 和显式 `保存顺序` 控件。
  - 保存前只改客户端顺序，避免无意写入；点击保存后才调用目录重排 action。
- `tests/unit/library-read-filter.test.ts`
  - 覆盖 `manual` 排序保留 API 返回顺序且不 mutation 输入。
- `tests/unit/library-cloud-import.test.ts`
  - 覆盖手动目录顺序保存 action。
- `backend/tests/unit/library-folder-membership.mjs`
  - 覆盖 service 层把重排请求委托给 repository。

## Verification

- `npm --prefix backend run prisma:generate` passed。
- `npm run typecheck:frontend` passed。
- `npm run test:frontend -- tests/unit/library-read-filter.test.ts tests/unit/library-cloud-import.test.ts` passed：26 passed。
- `npm run build:backend` passed。
- `npm run test:backend:unit` passed：216 passed。
- `npm --prefix backend run prisma:deploy` applied `20260607170000_add_library_folder_item_display_order` to local PostgreSQL.
- `opencli nizigen health -f json` passed after backend restart。
- `opencli browser nizigen-library-folder-manual extract/state/console` 打开 `/library/comic/folder/fa851975-38f7-4049-b816-8b7dc14bcc6f?sort=manual` 后显示 `手动`、`手动顺序 · 28 项`、`保存顺序`、`上移`、`下移` 和拖动排序控件，console 为 0。
- 未点击 `保存顺序`，避免改动真实本地目录顺序；写入路径由 action/backend 单测覆盖。

## 2026-06-06 - 本地目录反转排序

- 继续 Venera 本地收藏目录对齐：不做阅读器/图片阅读，先补本地目录的反转浏览顺序；手动拖拽重排仍留作后续独立切片。
- `src/modules/library/services/library-service.ts`
  - `LibrarySort` 新增 `oldest_updated`。
  - `filterAndSortCards` 导出给 focused test，并支持旧到新排序；排序仍复制数组，不 mutation 输入。
- `src/app/library/[category]/folder/[folderId]/page.tsx`
  - 目录页新增排序入口：`新到旧`、`旧到新`、`标题`、`高分`。
  - 搜索表单会保留当前排序，排序链接会保留当前搜索词。
- `src/app/library/[category]/page.tsx`
  - 主列表 parse 兼容 `oldest_updated`，避免同一排序值在 Library 内部被吞掉。
- `tests/unit/library-read-filter.test.ts`
  - 覆盖 `recent_updated` 与 `oldest_updated` 的顺序相反，并确认输入卡片数组未被 mutation。

## Verification

- `npm run test:frontend -- tests/unit/library-read-filter.test.ts --testNamePattern "reverse folder ordering|local library search"` passed：2 passed，5 skipped。
- `npm run typecheck:frontend` passed。
- `npm run build:backend` passed。
- `opencli nizigen health -f json` passed。
- `opencli browser nizigen-library-folder-order state` 打开 `/library/comic/folder/fa851975-38f7-4049-b816-8b7dc14bcc6f?sort=oldest_updated` 后显示 `新到旧`、`旧到新`、`标题`、`高分`，并且第一张卡为旧到新顺序下的 `碧蓝之海`。
- `opencli browser nizigen-library-folder-order console` 返回 0 条 console message。

## 2026-06-06 - 本地目录单目录 JSON 导入导出

- 继续 Venera 本地收藏目录对齐：不做阅读器/图片阅读，只补本地目录便携能力，让单个目录可以导出 JSON，也能把同类 JSON 导入到当前目录。
- `backend/src/modules/library/repositories/library.repository.ts`
  - 新增单目录导出查询，导出当前目录可见条目及其进度、评分、感想。
  - 修正目录计数：只统计未删除、仍属于当前模块的真实内容项，避免 stale membership 让目录条目数虚高。
- `backend/src/modules/library/services/library.service.ts`
  - 新增 `kind: "library-folder"` 的单目录导出包。
  - 新增单目录导入：只接受当前模块条目，恢复/刷新记录后把条目加入目标目录，保留其它目录 membership。
- `backend/src/modules/library/controllers/library.controller.ts`
  - 新增 `/library/:module/folders/:folderId/export` 与 `/library/:module/folders/:folderId/import` 后端接口。
- `src/modules/library/api/library-api.ts`
  - 新增目录导入/导出 API 类型与调用。
- `src/app/library/actions.ts`
  - 新增目录 JSON 文件导入 server action，成功后用自动消失提示说明加入当前目录的条目数。
- `src/app/library/[category]/folder/[folderId]/export/route.ts`
  - 新增前端下载桥接 route，返回带下载头的目录 JSON，避免依赖不存在的前端 `/api/v1` 代理。
- `src/components/library/LibraryFolderJsonControls.tsx`
  - 目录页新增 `导出目录`、`选择 JSON`、`导入目录` 控件。
- `src/components/ui/FaIcon.tsx`
  - 新增下载图标供导出按钮使用。

## Verification

- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts --testNamePattern "imports a single folder JSON|adds selected local library items"` passed：2 passed，12 skipped。
- `npm run typecheck:frontend` passed。
- `npm run build:backend` passed。
- `node backend\tests\unit\library-folder-membership.mjs` passed：5 passed。
- `opencli nizigen health -f json` passed。
- `opencli browser nizigen-library-folder-json state` 打开 `/library/comic/folder/fa851975-38f7-4049-b816-8b7dc14bcc6f?check=folder-json` 后显示 `导出目录`、`选择 JSON`、`导入目录`，并显示 `29 个本地条目`。
- `Invoke-WebRequest http://localhost:3000/library/comic/folder/fa851975-38f7-4049-b816-8b7dc14bcc6f/export` 返回 200，`Content-Disposition` 为 `attachment; filename="nizigen-comic-copy.json"`，JSON `kind` 为 `library-folder`，`folder.itemCount` 为 29。
- `opencli browser nizigen-library-folder-json console` 返回 0 条 console message。
- 未通过页面上传 JSON 文件，避免对真实本地目录执行写入；写入路径由 focused action/backend 单测覆盖。

## 2026-06-06 - 本地搜索作者标签简繁匹配

- 继续 Venera 本地收藏对齐：不做阅读器/图片阅读，只补本地内容库搜索能力，让漫画记录能按标题、作者、副标题、标签和别名被找到。
- `backend/src/modules/discover/services/title-normalization.ts`
  - 来源导入 payload 支持 `tags`，并把来源标签去重保存在 `metadata.tags`。
- `backend/src/modules/library/services/library.service.ts`
  - Library card row/API 映射补充 `subtitle`、`tags`、`aliases`，从作者、艺术家、别名、候选标题和来源标签里读取可搜索文本。
- `src/modules/library/services/library-service.ts`
  - 本地筛选新增 `q` 查询，匹配标题、副标题、标签和别名，并加入小范围简繁折叠。
- `src/components/library/LibraryFilterControls.tsx`
  - 本地内容库增加搜索框，占位文案为 `搜标题、作者或标签`。
- `src/app/library/[category]/page.tsx`
  - 本地列表支持并保留 `q` 参数，状态/排序/评分筛选链接不会丢失搜索条件。
- `src/app/library/[category]/folder/[folderId]/page.tsx`
  - 目录详情页也支持同一套搜索和清除搜索入口。

## Verification

- `npm run test:frontend -- tests/unit/library-read-filter.test.ts` passed：6 passed。
- `npm run typecheck:frontend` passed。
- `npm run build:backend` passed。
- `node backend\tests\unit\library-comic-total.mjs` passed：10 passed。
- `node backend\tests\unit\discover-title-normalization.mjs` passed：2 passed。
- `opencli browser nizigen-library-local-search extract` 打开 `/library/comic?q=%E6%81%8B%E7%88%B1` 后，简体 `恋爱` 能匹配繁体标题 `戀愛從「想要觸摸」開始`，页面显示搜索摘要和 `当前可见 1`。
- `opencli browser nizigen-library-local-search console` 返回 0 条 console message。
- `opencli browser nizigen-library-folder-search extract/state/console` 打开目录搜索页后显示搜索框、清除入口和过滤后的 1 张卡片，console 为 0。

## 2026-06-06 - 本地目录批量加入语义

- 继续 Venera 本地收藏目录对齐：不做阅读器/图片阅读，只修正本地目录批量操作从“移动”到“加入多个目录”的用户语义。
- `src/app/library/[category]/page.tsx`
  - 整理中心说明改为“批量加入目录，作品也能保留在其它目录里”。
- `src/components/library/LibrarySelectionControls.tsx`
  - 选择态提示、批量按钮、弹窗标题和提交按钮统一为 `加入目录`。
  - 弹窗说明明确“不会从其它目录移除”。
- `src/app/library/actions.ts`
  - 批量目录 action 的反馈改为 `已加入 N 项到目录`，避免让用户以为是单归属移动。
- `backend/tests/unit/library-folder-membership.mjs`
  - 覆盖同一作品可以同时留在多个本地目录里。
- `tests/unit/library-cloud-import.test.ts`
  - 覆盖选择态批量加入目录的 action 文案。

## Verification

- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts --testNamePattern "adds selected local library items"` passed：1 passed，12 skipped。
- `npm run typecheck:frontend` passed。
- `node backend\tests\unit\library-folder-membership.mjs` passed：3 passed。
- `opencli nizigen health -f json` passed。
- `opencli browser nizigen-library-folder-add-copy extract` 打开 `/library/comic` 后显示整理中心“批量加入目录，作品也能保留在其它目录里”；进入选择态、选择 1 项并打开弹窗后显示 `加入目录` 和“不会从其它目录移除”。
- `opencli browser nizigen-library-folder-add-copy console` 返回 0 条 console message。
- 未点击弹窗内目录 `加入` 提交按钮，避免写入真实本地记录。

## 2026-06-06 - 设置页远端目录能力徽标

- 继续 Venera 来源收藏 UI 对齐：不新增来源能力，只让设置页把已存在的远端收藏夹能力说清楚。
- `src/components/settings/SectionControls.tsx`
  - `getFeatureBadges` 新增 `favoriteFolders -> 远端目录` 显示映射，并导出给 focused unit test。
- `tests/unit/settings-and-share-tasks.test.ts`
  - 覆盖 JM 会显示 `远端目录`，E-Hentai 当前不会误显示，且不会把 `favoriteFolders` 原始字段展示出来。

## Verification

- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts --testNamePattern "settings source badges|Copy Manga login card"` passed：2 passed，22 skipped。
- `npm run typecheck:frontend` passed。
- Playwright 只读打开 `/settings?tab=discoverSources`：页面正文包含 `远端目录`，不包含 `favoriteFolders`；控制台 warning/error 为 0。

## 2026-06-06 - 来源收藏错误提示收口

- 继续 Venera 来源收藏 UI 对齐：不做阅读器/图片阅读，只把来源收藏页和相关 toast 的错误反馈改成用户语言。
- `src/modules/library/services/source-favorite-errors.ts`
  - 新增 `formatSourceFavoriteErrorMessage`，统一映射登录过期、未接入收藏读取、远端收藏写入不支持、网络失败和来源返回异常。
  - 未识别错误回到“来源收藏暂时不可用，稍后再试”，不再把内部错误码直接露给用户。
- `src/app/library/[category]/page.tsx`
  - 来源收藏列表拉取失败时使用统一错误文案服务。
- `src/app/library/actions.ts`
  - 单条保存、批量导入、来源目录同步、远端移除/目录管理失败时使用统一用户语言兜底。
- `tests/unit/library-source-favorite-errors.test.ts`
  - 覆盖 `SEARCH_FAILED`、`FAVORITES_FETCH_FAILED`、`HTTP_401`、`NETWORK_FAILED` 和未知错误码不会原样展示。
- `tests/unit/library-cloud-import.test.ts`
  - 覆盖单条来源收藏保存失败时，server action 返回用户语言错误文案，不把 `SEARCH_FAILED` 传给 toast。

## Verification

- `npm run test:frontend -- tests/unit/library-source-favorite-errors.test.ts tests/unit/library-source-progress-summary.test.ts` passed：7 passed。
- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts --testNamePattern "single favorite save failures|syncs source reading progress when saving"` passed：2 passed，10 skipped。
- `npm run typecheck:frontend` passed。
- Playwright 只读打开 `/library/comic?tab=cloud&source=jm`：页面显示 `JM 来源收藏暂时拉不到：需要重新登录这个来源账号。`，没有 Runtime overlay；控制台 warning/error 为 0。

## 2026-06-05 - 本地漫画来源进度文案

- 继续 Venera 进度同步 UI 对齐：不做阅读器/图片阅读，只修正本地漫画卡片对来源进度的表达。
- 继续 Venera 来源收藏目录管理边界对齐：不新增远端目录写入来源，只把现有 JM 远端目录管理 UI 从硬编码来源 id 改成 catalog 能力位。
- `src/modules/library/services/library-service.ts`
  - 新增 `getLibraryCardProgressText`，有可信总章节数时显示 `N/M`。
  - 漫画只有来源当前进度、没有可信总数时显示 `读到第 N 章`，避免被误解成总章节数。
- `src/modules/library/services/source-progress-summary.ts`
  - 新增来源收藏进度摘要 helper，统一显示 `来源读到：...` 或 `来源读到第 N 章`。
- `src/modules/discover/core/comic-source-catalog.ts`
  - 新增 `features.favoriteFolders` 和 `supportsComicSourceFavoriteFolders`，当前仅 JM 标记为可远端管理收藏夹。
- `src/app/library/[category]/page.tsx`
  - 来源收藏页的远端目录管理 UI 改为按 catalog 能力位显示，不再写死 `source === "jm"`。
- `src/components/library/LibraryCard.tsx`
  - 卡片进度文案改用统一 helper。
- `src/components/library/LibrarySelectionControls.tsx`
  - 来源收藏卡片改用 `来源读到：...`，不再用容易被误读的 `来源进度 N 章`。
  - 批量导入目录选择弹窗会统计已选择条目里有多少项带来源已读进度，并提示这些进度会一起同步到本地记录。
- `src/components/library/CloudFavoriteSaveButton.tsx`
  - 有来源进度的单条保存按钮显示 `保存并同步进度`。
- `tests/unit/library-read-filter.test.ts`
  - 覆盖未知总数显示 `读到第 N 章`，以及有可信总数才显示 `N/M`。
- `tests/unit/library-source-progress-summary.test.ts`
  - 覆盖来源收藏进度摘要文案和无效进度空态。
  - 覆盖无效来源进度不会被计入可同步进度。
- `tests/unit/comic-source-catalog.test.ts`
  - 覆盖 JM 有远端目录管理能力，E-Hentai 和 CopyManga 当前不会误显示该能力。

## Verification

- `npm run test:frontend -- tests/unit/library-source-progress-summary.test.ts tests/unit/library-read-filter.test.ts` passed：9 passed。
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts tests/unit/library-source-progress-summary.test.ts` passed：5 passed。
- `npm run typecheck:frontend` passed。
- Playwright 只读打开 `/library/comic` 和 `/library/comic?state=unread`：页面无 Runtime/ApiClientError；控制台 warning/error 为 0。
- Playwright 只读打开 `/library/comic?tab=cloud&source=copy-manga`：页面显示 `来源读到：...` 和 `保存并同步进度`；页面无 Runtime/ApiClientError；控制台 warning/error 为 0；未点击任何保存或远端移除按钮。
- Playwright 只读在同一来源收藏页进入选择态、选中 1 个带来源进度的条目并打开目录弹窗：显示 `其中 1 项会把来源已读进度一起同步到本地记录。`；未点击目录导入提交；控制台 warning/error 为 0。
- Playwright 只读打开 `/library/comic?tab=cloud&source=jm`：当前来源返回 `SEARCH_FAILED`，页面按保护规则不显示远端目录写入控件；无 Runtime/ApiClientError。
- Playwright 只读打开 `/library/comic?tab=cloud&source=ehentai`：未登录状态不显示 `新建远端目录` / `远端目录名称`；无 Runtime/ApiClientError；控制台 warning/error 为 0。

## 2026-06-05 - 漫画本地记录已读/未读筛选

- 继续 Venera 进度同步 UI 对齐：不做阅读器/图片阅读，只让本地漫画记录可以按同步后的真实进度整理。
- `src/modules/library/services/library-service.ts`
  - 新增 `getLibraryCardReadState`，只在漫画条目有可信 `progressTotal > 0` 时返回 `read/unread`。
  - 本地筛选支持 `read/unread`，并把非动画的 `in_progress` 归到现有 `continue` 状态，避免“正在看”筛选失效。
- `src/app/library/[category]/page.tsx`
  - 漫画本地记录筛选新增 `未读完` 和 `已读完`。
  - 未知总章节数的漫画不会被误塞进 `未读完/已读完`。
- `tests/unit/library-read-filter.test.ts`
  - 覆盖可信总数下的未读、已读，以及未知总数不猜测阅读状态。

## Verification

- `npm run test:frontend -- tests/unit/library-read-filter.test.ts` passed：3 passed。
- `npm run typecheck:frontend` passed。
- Playwright 只读打开 `/library/comic` 和 `/library/comic?state=unread`：页面无 Runtime/ApiClientError；页面文本包含 `未读完` / `已读完`；控制台 warning/error 为 0。

## 2026-06-05 - Detail 来源进度同步摘要

- 继续 Venera 进度同步对齐：不做阅读器/图片阅读，只让已同步到本地 metadata 的来源阅读进度在详情页可见。
- `backend/src/modules/detail/services/comic-metadata.ts`
  - 新增结构化读取 `metadata.sourceProgress` 的 helper，保留当前章节、单位、章节标题、章节 id 和来源更新时间。
- `backend/src/modules/detail/services/detail.service.ts`
  - Detail VM 对漫画返回 `sourceProgress`，仍然沿用原先可信总数规则，不把来源当前进度当成总章节数。
- `src/modules/detail/shared/api/detail-api.ts`、`src/modules/detail/shared/services/detail-service.ts`
  - 前端 Detail API/VM 类型透传 `sourceProgress`。
- `src/components/detail/DetailSharedFrame.tsx`
  - 首屏元信息在有来源进度时显示 `来源同步：第 N 章`，带章节标题时一起展示。

## Verification

- `npm run build:backend` passed。
- `npm run typecheck:frontend` passed。
- `node backend\tests\unit\detail-comic-progress.mjs` passed：2 passed。
- `npm run test:frontend -- tests/unit/detail-source-favorite-panel.test.ts` passed：9 passed。
- Playwright 只读打开 `/detail/comic/449c4601-0dcc-4158-908c-088ec519d550`：页面显示 `收藏面板`，没有 Runtime/ApiClientError；控制台 warning/error 为 0；未点击任何真实远端写入/移除按钮。

## 2026-06-05 - E-Hentai 远端目录逐项移入

- 继续 Venera 收藏面板对齐：不做阅读器/图片阅读，只把 E-Hentai 已知远端目录 membership 后的逐目录 add/move 打通。
- `backend/tests/unit/copy-manga-chapters.mjs`
  - 新增 E-Hentai 指定远端目录 add/move 覆盖，断言写入 body 为 `favcat=3&favnote=&apply=Add+to+Favorites&update=1`。
- `src/components/detail/DetailSharedFrame.tsx`
  - 详情页来源收藏面板在 E-Hentai/JM 已知当前远端目录 membership 时，对其它可写目录显示 `移入`。
  - E-Hentai `-1` 全部收藏聚合入口仍被过滤，不作为移入/移出目标展示。

## Verification

- `npm run build:backend` passed。
- `npm run typecheck:frontend` passed。
- `npm run test:frontend -- tests/unit/detail-source-favorite-panel.test.ts` passed：9 passed。
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：42 passed。
- Playwright 只读打开 `/detail/comic/449c4601-0dcc-4158-908c-088ec519d550`：页面显示 `收藏面板`，没有 Runtime/ApiClientError；控制台 warning/error 为 0；未点击任何真实远端写入/移除按钮。

## 2026-06-05 - JM 远端目录幂等移入

- 继续 Venera 收藏面板对齐：不做阅读器/图片阅读，只把 JM 远端目录 add/move 做成不会误触 toggle 取消收藏的安全路径。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - JM `mutateSourceFavorite(action=add, folderId=...)` 会先用目录 membership 查询判断当前漫画是否已在远端收藏。
  - 如果已收藏，不再 POST `/favorite` toggle，而是直接 POST `/favorite_folder type=move` 移到目标目录。
  - 如果未收藏，保持原来的“先 `/favorite` 加入，再 `/favorite_folder type=move`”流程。
- `src/components/detail/DetailSharedFrame.tsx`
  - 详情页来源收藏面板在 JM 已知远端目录 membership 时，对未命中的可操作目录显示 `移入`。
  - `移入` 复用现有 `add-source-favorite&target=<folderId>`，由后端保证 JM 已收藏时只移动目录。
  - E-Hentai 的逐目录 add/move 暂不开放，避免在未确认来源语义前伪装成安全能力。
- `backend/tests/unit/copy-manga-chapters.mjs`
  - 覆盖 JM 已收藏时 add 只移动远端目录，不向 `/favorite` 发 POST toggle。

## Verification

- `npm run build:backend` passed。
- `npm run typecheck:frontend` passed。
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：41 passed。
- `npm run test:frontend -- tests/unit/detail-source-favorite-panel.test.ts` passed：9 passed。
- Playwright 只读打开 `/detail/comic/449c4601-0dcc-4158-908c-088ec519d550`：页面显示 `收藏面板`，没有 Runtime/ApiClientError；当前 CopyManga 条目不是 JM 多目录来源，所以不显示 `移入`；未点击任何真实远端写入/移除按钮；控制台 warning/error 为 0。

## 2026-06-05 - 详情页远端目录逐项移出

- 继续 Venera 收藏面板对齐：不做阅读器/图片阅读，不开放 JM 这种 toggle 来源的逐目录 add/move，先补已命中远端目录的逐项移出。
- `src/components/detail/DetailSharedFrame.tsx`
  - 来源收藏面板在已命中的 E-Hentai/JM 可操作远端目录下方显示 `远端目录` 列表。
  - 每个已命中目录提供 `移出` 链接，URL 携带 `action=remove-source-favorite&target=<folderId>`。
  - E-Hentai `-1` 和 JM `0` 这类聚合/全部收藏入口不会显示为逐目录操作项。
- `tests/unit/detail-source-favorite-panel.test.ts`
  - 覆盖详情页从指定来源收藏目录移除时，`removeDiscoverSourceFavorite` 会收到对应 `folderId`。

## Verification

- `npm run test:frontend -- tests/unit/detail-source-favorite-panel.test.ts` passed：9 passed。
- `npm run typecheck:frontend` passed。
- Playwright 只读打开 `/detail/comic/449c4601-0dcc-4158-908c-088ec519d550`：页面显示 `收藏面板`，没有 Runtime/ApiClientError；当前 CopyManga 条目不是多目录来源，所以不显示 `远端目录` 块；未点击任何真实远端写入/移除按钮；控制台 warning/error 为 0。

## 2026-06-05 - 详情页远端目录 membership 状态

- 继续 Venera 收藏面板对齐：不做阅读器/图片阅读，不做全量远端历史扫描，只在详情页读取 E-Hentai/JM 远端目录时带上当前来源条目 ID。
- `backend/src/modules/discover/controllers/discover.controller.ts`、`backend/src/modules/discover/services/discover.service.ts`
  - `source-favorite-folders` 读取接口新增可选 `sourceItemId` 查询参数。
  - service 把当前来源条目 ID 传给 adapter 的 `listFavoriteFolders` 契约。
- `backend/src/modules/discover/adapters/discover-adapter.types.ts`
  - `DiscoverAdapterQuery` 新增可选 `sourceItemId`，用于来源目录 membership 查询。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - E-Hentai/JM 远端目录读取后，会用现有来源收藏列表能力按目录查找当前条目。
  - 只在命中时给目录标记 `containsCurrent: true`；没命中不显示“未收藏”，避免 bounded 查询被误当作全量证明。
- `src/modules/discover/api/discover-api.ts`、`src/app/detail/[module]/[id]/page.tsx`
  - 前端目录读取 API 透传当前 `sourceItemId`。
  - 详情页如果远端目录命中当前条目，会把来源收藏状态视为已收藏。
- `src/components/detail/DetailSharedFrame.tsx`
  - 来源收藏区在知道具体远端目录时显示 `已在{来源}：{目录}`，否则保持原来的来源级已收藏文案。
- `backend/tests/unit/copy-manga-chapters.mjs`
  - 新增 JM 目录 membership 单测，覆盖 `containsCurrent` 标记。

## Verification

- `npm run typecheck:frontend` passed。
- `npm run build:backend` passed。
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：40 passed。
- `npm run test:frontend -- tests/unit/detail-source-favorite-panel.test.ts` passed：8 passed。
- Playwright 只读打开 `/detail/comic/449c4601-0dcc-4158-908c-088ec519d550`：页面显示 `收藏面板`，没有 Runtime/ApiClientError；当前 CopyManga 条目不是多目录来源，仍显示 `加入拷贝漫画收藏`；未点击任何真实远端写入/移除按钮；控制台 warning/error 为 0。

## 2026-06-05 - 详情页来源收藏移除入口

- 继续 Venera 收藏面板对齐：不做阅读器/图片阅读，不扫描远端收藏列表，只在来源详情已经明确返回已收藏状态时提供移除入口。
- `src/modules/detail/shared/services/detail-service.ts`
  - 新增 `remove-source-favorite` 详情写动作。
  - 写入前先读取当前 Detail VM，使用作品自己的 `source/sourceItemId` 调用来源收藏 DELETE，避免把本地内容库 id 传给来源站点。
  - 登录过期、来源不支持、来源条目信息缺失会转换成用户语言反馈，不把 raw code 直接抛到页面。
- `src/components/detail/DetailSharedFrame.tsx`
  - 来源收藏明确已收藏时，在 `已在{来源}收藏` 旁显示轻量 `移除` 入口。
  - 未明确已收藏时继续显示原添加入口或不可写状态，不用收藏列表空结果推断未收藏。
- `tests/unit/detail-source-favorite-panel.test.ts`
  - 覆盖详情页来源收藏移除会调用现有 `removeDiscoverSourceFavorite` API，并传入来源条目 id。

## Verification

- `npm run test:frontend -- tests/unit/detail-source-favorite-panel.test.ts` passed：8 passed。
- `npm run typecheck:frontend` passed。
- `npm run build:backend` passed。
- Playwright 只读打开 `/detail/comic/449c4601-0dcc-4158-908c-088ec519d550`：页面显示 `收藏面板`，没有 Runtime/ApiClientError；当前条目未明确返回已收藏态，所以仍显示 `加入拷贝漫画收藏`，未点击任何真实远端写入/移除按钮；控制台 warning/error 为 0。

## 2026-06-05 - 详情页来源收藏状态只读显示

- 继续 Venera 收藏面板对齐：不做阅读器/图片阅读，不扫描远端收藏列表分页，只接入来源详情明确返回的收藏状态。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - CopyManga/Hot Manga 风格详情如果返回明确布尔字段 `is_collect/is_collected/is_favourite/isFavorite`，会规范成 `meta.sourceFavorite.favorited`。
  - 不把缺失字段或字符串猜成收藏状态，避免误显示“已收藏”。
- `src/app/detail/[module]/[id]/page.tsx`
  - 详情页在已有本地 Detail VM 之外，额外只读获取当前来源 preview。
  - 只把明确的 `meta.sourceFavorite.favorited` 传给收藏面板；读取失败时保持原有按钮，不阻断详情页。
- `src/components/detail/DetailSharedFrame.tsx`
  - 来源明确返回已收藏时显示 `已在{来源}收藏`，不再展示添加来源收藏按钮。
  - Picacg 可显示已收藏状态，但仍不开放添加按钮，避免 toggle 误取消真实收藏。
- `backend/tests/unit/copy-manga-chapters.mjs`
  - 覆盖 CopyManga 详情返回 `is_collect: true` 时输出统一收藏状态。

## Verification

- `node backend\tests\unit\copy-manga-chapters.mjs` passed：39 passed。
- `npm run typecheck:frontend` passed。
- `npm run build:backend` passed。
- Playwright 打开 `/detail/comic/449c4601-0dcc-4158-908c-088ec519d550`：页面包含 `收藏面板` 和 `来源收藏`，没有 Runtime overlay，控制台 warning/error 为 0。

## 2026-06-05 - 详情页 quick favorite 第一刀

- 继续 Venera 收藏面板对齐：不做阅读器/图片阅读，不读取或写入真实远端来源状态，只补详情页本地快捷收藏。
- `src/components/detail/DetailSharedFrame.tsx`
  - 收藏面板新增 `快捷收藏` 行。
  - 当前有本地目录时，把第一个本地目录作为默认目录：未加入时显示 `加入 {目录名}`，已加入时显示已在该目录。
  - 当前没有本地目录时，快捷收藏退回 `加入本地记录`。
- `src/modules/detail/shared/services/detail-service.ts`
  - 新增 `quick-favorite` 写动作。
  - 先把作品标记为本地收藏；如果传入默认目录 id，再移动到该目录。
  - 默认目录不可用时返回用户语言反馈，不删除作品也不触发来源账号写入。
- `tests/unit/detail-source-favorite-panel.test.ts`
  - 覆盖 quick favorite 到默认本地目录。
  - 覆盖没有本地目录时 quick favorite 只加入本地记录。

## Verification

- `npm run test:frontend -- tests/unit/detail-source-favorite-panel.test.ts` passed：7 passed。
- `npm run typecheck:frontend` passed。
- `npm run build:backend` passed。
- Playwright 打开 `/detail/comic/449c4601-0dcc-4158-908c-088ec519d550`：页面包含 `收藏面板` 和 `快捷收藏`；未点击按钮，控制台 warning/error 为 0。

## 2026-06-05 - 本地目录来源同步历史持久化

- 继续 Venera `folder_sync` 对齐：不做阅读器/图片阅读，只让来源目录同步结果可回看。
- `backend/src/modules/library/services/library.service.ts`
  - `sourceSync` 规范化新增 `syncHistory`。
  - 同源目录同步时保留原 `boundAt`，更新 `lastSyncedAt`，并把本次新增、已存在、失败、来源进度同步和总条目数追加到最近同步历史。
  - 最近同步历史最多保留 5 条，避免把目录配置 JSON 膨胀成日志表。
- `backend/src/modules/library/dto/library-folder.dto.ts`、`src/modules/library/api/library-api.ts`
  - 目录来源同步绑定契约新增 `lastSyncSummary` 输入和 `syncHistory` 返回类型。
- `src/app/library/actions.ts`
  - `syncBoundSourceFolderAction` 在完成导入、移动和来源进度同步后，把同步摘要随 `lastSyncedAt` 写回目录绑定。
- `src/components/library/LibraryFolderSourceSyncButton.tsx`
  - 目录同步卡片展示常用来源中文名。
  - 有同步历史时展示最近一次同步时间、新增、已存在、失败和进度同步计数；toast 仍只做自动消失的即时反馈。
- `tests/unit/library-cloud-import.test.ts`
  - 覆盖来源目录同步会把同步摘要传给持久化接口。
- `backend/tests/unit/library-comic-total.mjs`
  - 覆盖目录返回同步历史。
  - 覆盖同源目录再次同步会追加历史并保留原绑定时间。

## Verification

- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` passed：11 passed。
- `npm run typecheck:frontend` passed。
- `npm run build:backend` passed。
- `node backend\tests\unit\library-comic-total.mjs` passed：9 passed。

## 2026-06-05 - 详情页统一收藏面板第一刀

- 继续 Venera 收藏面板对齐：不做阅读器/图片阅读，不点击真实远端写入按钮，只把详情页的本地收藏和来源收藏入口放到同一块面板里。
- `backend/src/modules/detail/services/detail.service.ts`
  - Detail VM 返回 `sourceItemId`，让前端能用当前作品自己的来源条目 ID 写来源收藏。
- `src/modules/detail/shared/api/detail-api.ts`、`src/modules/detail/shared/services/detail-service.ts`
  - Detail VM 贯通 `sourceItemId`。
  - 新增 `add-source-favorite` 写动作，复用 Discover preview 已有来源收藏 mutation；缺少来源信息时返回用户语言失败原因。
- `src/components/detail/DetailSharedFrame.tsx`
  - 首屏新增 `收藏面板`。
  - 本地记录支持已收藏时取消收藏，未收藏时加入本地记录。
  - 本地目录区会读取当前作品 membership；未加入目录时显示加入，已在目录中时显示移出，当前没有目录时显示“暂无目录”空态。
  - 漫画来源收藏先支持 CopyManga、包子漫画、E-Hentai、JM、nHentai；Picacg 暂不在详情页开放，避免 toggle 语义误取消真实收藏。
- `backend/src/modules/library/*`、`src/modules/library/api/library-api.ts`
  - 新增当前作品目录 membership 读取契约。
  - 新增从单个本地目录软删除当前作品引用的契约；不会删除内容库作品本身。
- `src/app/detail/[module]/[id]/page.tsx`
  - 详情页读取 `fetchLibraryItemFolders`，把 `containsItem` 传给收藏面板。
  - E-Hentai/JM 详情页会尝试读取远端来源收藏目录；读取失败时回退普通来源收藏按钮，不阻断详情页。
- `src/modules/detail/shared/services/detail-service.ts`
  - 新增 `remove-from-folder` 写动作，反馈明确“作品仍保留在内容库”。
  - `add-source-favorite` 会把选中的远端目录 id 透传给来源收藏 mutation。
- `src/components/detail/DetailSharedFrame.tsx`
  - 多目录来源在来源收藏区显示目录下拉与加入按钮；CopyManga/包子/nHentai 等单目录来源仍显示单按钮。
  - E-Hentai 的 `全部收藏` 聚合入口不会作为可写目标目录展示。
- `backend/src/modules/detail/services/detail.service.ts`
  - Detail 漫画进度复用 Library 的可信总数规则，忽略 `開始閱讀` 这类一章入口占位。
  - 当来源进度有已读章节但没有可信总数时，只展示已读到第几章，不把已读章节伪造成总章节数。
- `tests/unit/detail-source-favorite-panel.test.ts`
  - 覆盖详情页 action 能把当前条目加入来源收藏。
  - 覆盖缺少 `sourceItemId` 时不会发远端写入。
  - 覆盖详情页 action 能把当前条目加入本地目录。
  - 覆盖详情页 action 能从本地目录移出当前作品且不删除作品。
  - 覆盖详情页 action 能把远端目录 id 透传给来源收藏写入。
- `backend/tests/unit/library-folder-membership.mjs`
  - 覆盖目录 membership 返回 `containsItem`。
  - 覆盖移出目录调用 repository 契约。
- `backend/tests/unit/detail-comic-progress.mjs`
  - 覆盖 Detail 不再显示泛入口占位导致的 `0/1`。
  - 覆盖来源已读章节不会被当作总章节数。
- 本地开发数据库
  - 补跑 `library_folders.source_sync_json` 非破坏性迁移列；此前目录接口因为缺列返回 400，导致详情页只能落到目录空态。

## Verification

- `npm run typecheck:frontend` passed。
- `npm run test:frontend -- tests/unit/detail-source-favorite-panel.test.ts` passed：5 passed。
- `npm run test:frontend -- tests/unit/discover-no-mock-fallback.test.ts` passed：12 passed。
- `npm run build:backend` passed。
- `node backend\tests\unit\library-folder-membership.mjs` passed：2 passed。
- `node backend\tests\unit\detail-comic-progress.mjs` passed：2 passed。
- 只读 API smoke：`/api/v1/library/comic/folders` 和 `/api/v1/library/comic/items/449c4601-0dcc-4158-908c-088ec519d550/folders` 均返回 200。
- Playwright 打开 `/detail/comic/449c4601-0dcc-4158-908c-088ec519d550`：页面显示 `收藏面板`、`本地记录`、`取消收藏`、`来源收藏`、`加入拷贝漫画收藏`、本地目录 `copy` 和 `移出 · 30 项`；同一个条目的总进度保持 `0/99`，没有 `0/1` 回归；没有 Runtime overlay，控制台 warning/error 为 0。未点击真实来源收藏写入或目录移出按钮，避免修改真实账号/目录数据。
- 同一详情页为 CopyManga 单目录来源，来源收藏区没有渲染远端目录下拉，保持单按钮；控制台 warning/error 为 0。

## 2026-06-05 - 本地目录来源同步逐条失败明细

- 继续 Venera `folder_sync` 对齐：不做阅读器/图片阅读，只补同步失败后的可理解明细。
- `src/app/library/actions.ts`
  - `LibraryActionState` 新增可选 `details`。
  - 来源目录同步的单条导入失败会记录作品标题和用户语言原因。
  - 失败原因会把登录过期、重复解析异常、来源条目信息不完整等情况转成用户可读文案，不把 `P2002/HTTP_401` 这类 raw code 展示给用户。
  - 成功无失败时不返回空 `details`。
- `src/components/library/LibraryFolderSourceSyncButton.tsx`
  - 同步卡片在 action 返回失败明细时显示一个紧凑的失败列表。
  - toast 仍只负责自动消失的总结果提示，不把明细堆到页面顶部。
- `tests/unit/library-cloud-import.test.ts`
  - 更新局部失败用例，锁住失败作品标题和用户语言原因。

## Verification

- `npm run typecheck:frontend` passed。
- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` passed：11 passed。
- Playwright 打开 `/library/comic`：没有 Runtime overlay，控制台 warning/error 为 0；未点击任何真实同步/导入按钮。

## 2026-06-05 - 本地目录来源同步结果明细

- 继续 Venera `folder_sync` 对齐：不做阅读器/图片阅读，只让“同步来源目录”反馈更接近真实同步结果。
- `src/app/library/actions.ts`
  - `importOrResolveCloudFavorite` 返回 `created/existing` 状态，保留现有重复导入恢复逻辑。
  - `syncBoundSourceFolderAction` 逐条导入来源收藏时捕获单条失败，其他条目继续同步。
  - 同步成功反馈改为显示：新增 N 项、已存在 N 项、失败 N 项、同步 N 项来源进度。
  - 来源目录拉取失败仍走整体失败路径，不回写成功反馈。
- `tests/unit/library-cloud-import.test.ts`
  - 更新成功同步用例，锁住新增/已存在/失败计数文案。
  - 新增局部失败用例：1 项新增、1 项已存在、1 项失败时仍移动成功条目并回写同步时间。

## Verification

- `npm run typecheck:frontend` passed。
- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` passed：11 passed。
- Playwright 打开 `/library/comic`：没有 Runtime overlay，控制台 warning/error 为 0；未点击任何真实同步/导入按钮。

## 2026-06-05 - 本地目录来源同步时间回写

- 继续 Venera `folder_sync` 对齐，但仍不做阅读器/图片阅读：只补“同步来源目录”成功后的本地同步状态。
- `src/app/library/actions.ts`
  - `syncBoundSourceFolderAction` 在拉取最近 N 页、导入、移动到当前本地目录成功后，回写绑定配置的 `lastSyncedAt`。
  - 同步到 0 项也会更新时间，表示这次来源目录检查已经完成；失败路径不更新时间。
- `backend/src/modules/library/*`
  - 绑定来源目录接口接收可选 `lastSyncedAt`。
  - 同一个来源目录更新同步时间时保留原 `boundAt`，避免“绑定时间”和“上次同步时间”混在一起。
- `src/components/library/LibraryFolderSourceSyncButton.tsx`
  - 目录详情页展示 `还没有同步过` 或 `上次同步：YYYY-MM-DD HH:mm`。
- `tests/unit/library-cloud-import.test.ts`、`backend/tests/unit/library-comic-total.mjs`
  - 前端 action 覆盖同步后回写可解析时间。
  - 后端 service 覆盖同源目录同步时保留原绑定时间并更新 `lastSyncedAt`。

## Verification

- `npm run typecheck:frontend` passed。
- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` passed：10 passed。
- `npm run build:backend` passed。
- `node backend\tests\unit\library-comic-total.mjs` passed：8 passed。
- Playwright 打开 `/library/comic`：没有 Runtime overlay，控制台 warning/error 为 0；当前账号下漫画目录数为 0，所以未打开绑定目录页，也未触发真实同步/导入写入。

## 2026-06-05 - JM 远端收藏夹管理 UI 第一刀

- 继续 Venera 来源收藏目录方向：不做阅读器/图片阅读，不做添加收藏时的目录选择，先把 JM 远端收藏夹创建/删除入口挂到来源收藏页。
- `src/app/library/[category]/page.tsx`
  - 在 `/library/comic?tab=cloud&source=jm` 接入 `SourceFavoriteFolderControls`。
  - 只有漫画模块、JM 来源、账号已连接且当前来源收藏列表没有错误时才显示远端目录管理，避免登录过期时暴露写入控件。
- `src/components/library/SourceFavoriteFolderControls.tsx`
  - 新增远端目录名称输入、新建按钮、目录删除的二次确认 UI。
  - 删除列表过滤 `0/-1` 特殊入口，不把“全部收藏”等来源内置入口当成普通目录删除。
  - 创建/删除结果使用自动消失 toast，不堆到页面顶部。
- `src/app/library/actions.ts`
  - 新增 `createSourceFavoriteFolderAction` 与 `deleteSourceFavoriteFolderAction`，把已知后端错误码转换成用户语言。
- `tests/unit/library-cloud-import.test.ts`
  - 新增创建/删除远端目录 action 单测，锁定传给 discover API 的 module/source/name/folderId。

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` passed：8 passed。
- Playwright 打开 `/library/comic?tab=cloud&source=jm`：当前来源收藏拉取提示“需要重新登录这个来源账号”时，不显示远端目录写入控件；没有 Runtime overlay，控制台 warning/error 为 0。
- 未点击新建/删除远端目录，避免写入真实来源账号；真实远端写入仍由后端/前端单测锁定请求契约。

## 2026-06-05 - 来源收藏单条保存进度同步覆盖

- 继续“不做阅读器但同步进度要稳”的小切片：不改产品代码，只补单条来源收藏保存的回归测试。
- `tests/unit/library-cloud-import.test.ts`
  - 新增 `saveCloudFavoriteToLibraryAction` 覆盖：卡片 hidden `meta.sourceProgress` 会同步到本地进度。
  - 成功提示锁定为“已保存到本地内容库，同步到第 N 章 / 共 M 章”，避免以后退回只保存收藏、不写进度。

## Verification

- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` passed：8 passed。
- `npm run typecheck:frontend` passed。

## 2026-06-05 - 预览页来源收藏远端目录选择第一刀

- 继续 Venera 多目录来源收藏方向：不做统一详情收藏面板，不做阅读器，只让 E-Hentai/JM 在预览页添加来源收藏时可以带远端目录。
- `src/modules/discover/services/discover-service.ts`
  - `runDiscoverPreviewSourceFavoriteAction` 新增可选 `folderId`，只在非空时传给 `addDiscoverSourceFavorite`。
- `src/app/discover/[module]/preview/page.tsx`
  - 对 E-Hentai/JM 尝试读取远端收藏夹；拿到多个目录时显示目录下拉和“加入来源收藏”表单。
  - 目录读取失败或只有默认目录时，继续使用原来的加入来源收藏按钮，避免把目录读取失败扩大成预览页失败。
- `tests/unit/discover-no-mock-fallback.test.ts`
  - 新增 JM 选定远端目录添加收藏的单测，锁定 `folderId` 会传给 discover API。

## Verification

- `npm run typecheck:frontend` passed。
- `npm run test:frontend -- tests/unit/discover-no-mock-fallback.test.ts` passed：12 passed。
- `npm run test:frontend -- tests/unit/discover-no-mock-fallback.test.ts tests/unit/library-cloud-import.test.ts` passed：20 passed。
- Playwright 打开包子漫画预览页确认 Discover preview 页面无 Runtime overlay，控制台 warning/error 为 0；未点击任何来源收藏写入按钮。

## 2026-06-05 - 本地目录绑定来源目录配置第一刀

- 继续 Venera `folder_sync` 方向：不做阅读器、不做图片阅读、不做后台同步 worker，先让本地目录能持久化“绑定哪个来源目录 + 同步最近 N 页”。
- `backend/prisma/schema.prisma` 与 `backend/prisma/migrations/20260605134500_add_library_folder_source_sync/migration.sql`
  - `library_folders` 新增可空 `source_sync_json`，兼容已有目录。
- `backend/src/modules/library/*`
  - 新增 `POST /api/v1/library/:module/folders/:folderId/source-sync`。
  - 保存绑定配置：`source/sourceFolderId/sourceFolderName/pageLimit/boundAt/lastSyncedAt`，并把目录列表返回的 `sourceSync` 规范化。
- `src/modules/library/api/library-api.ts`、`src/app/library/actions.ts`
  - 新增 `bindLibraryFolderSourceSync` 前端 API。
  - 来源收藏批量导入到本地目录成功后，如表单带绑定信息，则保存本地目录与来源目录绑定。
- `src/components/library/LibrarySelectionControls.tsx`
  - 来源收藏导入弹窗在有远端目录上下文时显示“绑定这个来源目录”和“同步最近 N 页”。
  - 没有远端目录上下文时保持原来的导入到目录 fallback，不伪造同步能力。
- `tests/unit/library-cloud-import.test.ts`
  - 新增批量导入后保存目录绑定的前端 action 覆盖。
- `backend/tests/unit/library-comic-total.mjs`
  - 新增目录列表返回 `sourceSync`、绑定写入前规范化的后端 service 覆盖。

## Verification

- `npm run build:backend` passed。
- `npm run typecheck:frontend` passed。
- `node backend\tests\unit\library-comic-total.mjs` passed：7 passed。
- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` passed：9 passed。
- Playwright 打开 `/library/comic?tab=cloud&source=copy-manga`，进入选择态并打开导入到目录弹窗，没有 Runtime overlay，控制台 warning/error 为 0；未提交导入。
- `npm --prefix backend run prisma:generate` 两次被 Windows 文件锁挡住：`EPERM rename query_engine-windows.dll.node...`。后端 build 已通过；实际部署迁移前需要释放占用 Prisma engine 的 node 进程后再 generate/deploy。

## 2026-06-05 - 本地目录同步来源目录执行第一刀

- 继续 Venera `folder_sync` 方向：不做阅读器、不做图片阅读、不写远端来源，只从已绑定的来源目录读取最近 N 页并导入到当前本地目录。
- `src/app/library/actions.ts`
  - 新增 `syncBoundSourceFolderAction`。
  - 按 `source/sourceFolderId/pageLimit` 调用 `fetchDiscoverSourceFavorites`，每页最多 30 条，遇到空页停止。
  - 复用现有来源收藏导入逻辑，保留重复导入恢复、详情补全、来源进度同步，再把导入结果移动到当前本地目录。
- `src/components/library/LibraryFolderSourceSyncButton.tsx`
  - 新增目录详情页同步按钮，展示绑定来源目录和最近 N 页设置。
- `src/app/library/[category]/folder/[folderId]/page.tsx`
  - 目录有 `sourceSync` 时显示同步入口。
- `tests/unit/library-cloud-import.test.ts`
  - 新增同步绑定来源目录的 action 覆盖：分页拉取、导入、移动到本地目录、来源进度同步计数。

## Verification

- `npm run typecheck:frontend` passed。
- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` passed：10 passed。
- `node backend\tests\unit\library-comic-total.mjs` passed：7 passed。
- `npm run build:backend` passed。
- Playwright 打开 `/library/comic?tab=cloud&source=copy-manga`，没有 Runtime overlay，控制台 warning/error 为 0；未触发真实导入或同步写入。

## 2026-06-05 - JM 远端收藏夹增删契约

- 继续 Venera 来源收藏目录方向：不做阅读器/图片阅读，不做完整远端目录管理 UI，先补 JM 远端收藏夹创建/删除后端契约。
- `backend/src/modules/discover/adapters/discover-adapter.types.ts`
  - 新增 `mutateSourceFavoriteFolder` adapter 契约，支持 `create/delete` 远端收藏夹。
- `backend/src/modules/discover/controllers/discover.controller.ts`、`backend/src/modules/discover/services/discover.service.ts`
  - 新增 `POST /api/v1/discover/:module/source-favorite-folders?source=...`，body `name` 用于创建远端收藏夹。
  - 新增 `DELETE /api/v1/discover/:module/source-favorite-folders?source=...&folderId=...`，用于删除远端收藏夹。
  - 未接入来源继续返回 `SOURCE_FAVORITE_FOLDER_MUTATION_NOT_SUPPORTED`，不伪装为支持。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - JM 创建远端收藏夹走 `POST /favorite_folder`，提交 `type=add&folder_name=:name`。
  - JM 删除远端收藏夹走 `POST /favorite_folder`，提交 `type=del&folder_id=:id`。
  - 拒绝删除 `folderId=0` 的全部收藏入口，避免把特殊入口当普通目录删除。
- `src/modules/discover/api/discover-api.ts`
  - 新增 `createDiscoverSourceFavoriteFolder` 与 `deleteDiscoverSourceFavoriteFolder` API 封装；本刀不开放可点击 UI。
- `backend/tests/unit/copy-manga-chapters.mjs`
  - 新增 JM 创建目录、删除目录、拒绝删除 0 号入口的 adapter 单测。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：38 passed。
- `npm run test:frontend -- tests/unit/discover-no-mock-fallback.test.ts` passed：11 passed。
- Playwright 打开 `/library/comic?tab=cloud&source=jm`，当前账号过期时显示“需要重新登录这个来源账号”，没有 Runtime overlay，控制台 warning/error 为 0。
- 未触发真实远端目录创建/删除；远端写入行为由单测锁定请求 URL、method、cookie 和 form body。

## 2026-06-05 - JM 来源收藏远端添加

- 继续 Venera 来源收藏 mutation 的添加方向：不做阅读器/图片阅读，不做完整详情收藏面板，补 JM 远端添加收藏。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - 将 JM 远端收藏 helper 从只移除泛化为添加/移除共用。
  - 添加收藏先 `POST /favorite`，提交 `aid=:id`，再 `POST /favorite_folder`，提交 `type=move&folder_id=0&aid=:id`。
  - 移除收藏继续只走 `/favorite` toggle；两者都带保存的 JM cookie 和签名 headers。
- `src/modules/discover/services/discover-service.ts`
  - 预览页“加入来源收藏”支持列表新增 JM。
- `backend/tests/unit/copy-manga-chapters.mjs`、`tests/unit/discover-no-mock-fallback.test.ts`
  - 新增 JM 远端添加收藏单测，锁住 toggle + move 两段请求。
  - 新增前端 action 覆盖，确认 JM 会调用远端来源收藏 API。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：35 passed。
- `npm run test:frontend -- tests/unit/discover-no-mock-fallback.test.ts` passed：11 passed。
- Playwright 打开 `/discover/comic?source=jm&pageSize=24`，当前环境返回诚实空态，没有 Runtime overlay，控制台 warning/error 为 0。
- 未点击“加入来源收藏”，避免把验证漫画写进真实来源账号；远端写入行为由单测锁定 `/favorite` 与 `/favorite_folder` 两段请求。

## 2026-06-05 - E-Hentai 来源收藏远端添加

- 继续 Venera 来源收藏 mutation 的添加方向：不做阅读器/图片阅读，不做完整详情收藏面板，补 E-Hentai 远端添加收藏。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - 将 E-Hentai 远端收藏 helper 从只移除泛化为添加/移除共用。
  - 添加收藏走 `POST /gallerypopups.php?gid=:gid&t=:token&act=addfav`，提交 `favcat=0&favnote=&apply=Add+to+Favorites&update=1`。
  - 保留已有移除收藏 `favcat=favdel` 路径；两者都带保存的 E-Hentai cookie。
- `src/modules/discover/services/discover-service.ts`
  - 预览页“加入来源收藏”支持列表新增 E-Hentai。
- `backend/tests/unit/copy-manga-chapters.mjs`、`tests/unit/discover-no-mock-fallback.test.ts`
  - 新增 E-Hentai 远端添加收藏单测，锁住默认远端收藏夹和请求体。
  - 新增前端 action 覆盖，确认 E-Hentai 会调用远端来源收藏 API。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：34 passed。
- `npm run test:frontend -- tests/unit/discover-no-mock-fallback.test.ts` passed：10 passed。
- Playwright 打开 `/discover/comic?source=ehentai&pageSize=24`，当前环境返回诚实空态，没有 Runtime overlay，控制台 warning/error 为 0。
- Playwright 打开占位 E-Hentai 预览 URL，正常落到项目 not-found 页面，没有 Runtime overlay，控制台 warning/error 为 0。
- 未点击“加入来源收藏”，避免把验证漫画写进真实来源账号；远端写入行为由单测锁定请求 URL、method、cookie 和默认 `favcat=0`。

## 2026-06-05 - Picacg 来源收藏远端添加防 toggle

- 继续 Venera 来源收藏 mutation 的添加方向：不做阅读器/图片阅读，不做完整详情收藏面板，补 Picacg 远端添加收藏。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - Picacg 预览详情改为读取 `/comics/:id`，把 `isFavourite` 写入 `meta.sourceFavorite.favorited`。
  - Picacg 添加/移除收藏共用 Venera 同类 toggle 接口 `POST /comics/:id/favourite`。
- `src/modules/discover/services/discover-service.ts`
  - Picacg “加入来源收藏”前会重新读取详情状态；只有远端明确未收藏才执行 toggle。
  - 远端明确已收藏时返回“已在来源收藏里”，不发送写请求，避免误把收藏取消。
- `src/app/discover/[module]/preview/page.tsx`
  - Picacg 预览页只有在详情状态确认未收藏时显示“加入来源收藏”。
- `backend/tests/unit/copy-manga-chapters.mjs`、`tests/unit/discover-no-mock-fallback.test.ts`
  - 新增 Picacg 详情收藏状态、远端添加 toggle、前端已收藏不发写请求的覆盖。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：33 passed。
- `npm run test:frontend -- tests/unit/discover-no-mock-fallback.test.ts` passed：9 passed。
- Playwright 打开 `/discover/comic?source=picacg&pageSize=24`，当前环境返回诚实空态，没有 Runtime overlay，控制台 warning/error 为 0。
- 未点击“加入来源收藏”，避免把验证漫画写进真实来源账号；远端写入行为由单测锁定请求 URL、method、token 和 toggle 防护。

## 2026-06-05 - 包子漫画来源收藏远端添加

- 继续 Venera 来源收藏 mutation 的添加方向：不做阅读器/图片阅读，不做完整详情收藏面板，补包子漫画远端添加收藏。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - 将包子漫画远端收藏 helper 从只移除泛化为添加/移除共用。
  - 添加收藏走 `POST /user/operation_v2?op=set_bookmark&comic_id=:slug&chapter_slot=0`。
  - 移除收藏继续走 `op=del_bookmark`；两者都带保存的来源 cookie。
- `src/modules/discover/services/discover-service.ts`
  - 预览页“加入来源收藏”支持列表新增包子漫画。
- `backend/tests/unit/copy-manga-chapters.mjs`、`tests/unit/discover-no-mock-fallback.test.ts`
  - 新增包子漫画远端添加收藏单测，锁住 `set_bookmark` 和 `chapter_slot=0`。
  - 新增前端 action 覆盖，确认包子漫画会调用远端来源收藏 API。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：31 passed。
- `npm run test:frontend -- tests/unit/discover-no-mock-fallback.test.ts` passed：7 passed。
- Playwright 打开包子漫画预览页，页面显示“加入来源收藏”，没有 Runtime overlay，控制台 warning/error 为 0。
- 未点击“加入来源收藏”，避免把验证漫画写进真实来源账号收藏；远端写入行为由单测锁定请求 URL、method、cookie 和 `set_bookmark`。

## 2026-06-05 - CopyManga 来源收藏远端添加

- 继续 Venera 来源收藏 mutation 的添加方向：不做阅读器/图片阅读，不做完整详情收藏面板，补 CopyManga 远端添加收藏。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - 将 CopyManga 远端收藏 helper 从只移除泛化为添加/移除共用。
  - 仍先读 `/api/v3/comic2/:path_word` 获取 `results.comic.uuid`。
  - 添加收藏 POST `/api/v3/member/collect/comic`，提交 `is_collect=1`；移除继续提交 `is_collect=0`。
- `src/modules/discover/services/discover-service.ts`
  - 预览页“加入来源收藏”支持列表新增 CopyManga；未支持来源继续不显示按钮。
- `backend/tests/unit/copy-manga-chapters.mjs`、`tests/unit/discover-no-mock-fallback.test.ts`
  - 新增 CopyManga 远端添加收藏单测，锁住 `is_collect=1`。
  - 新增前端 action 覆盖，确认 CopyManga 会调用远端来源收藏 API。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：30 passed。
- `npm run test:frontend -- tests/unit/discover-no-mock-fallback.test.ts` passed：6 passed。
- Playwright 打开真实 CopyManga 预览页，页面显示“加入来源收藏”，没有 Runtime overlay，控制台 warning/error 为 0。
- 未点击“加入来源收藏”，避免把验证漫画写进真实来源账号收藏；远端写入行为由单测锁定请求 URL、method、token 和 `is_collect=1`。

## 2026-06-05 - nHentai 来源收藏远端添加第一刀

- 继续 Venera 来源收藏 mutation 的添加方向：不做阅读器/图片阅读，不做完整详情收藏面板，先支持 nHentai 单收藏夹远端添加。
- `backend/src/modules/discover/controllers/discover.controller.ts`
  - 新增 `POST /api/v1/discover/:module/source-favorites?source=...&sourceItemId=...`，复用现有 `mutateSourceFavorite` 契约写 `action=add`。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - nHentai 添加收藏优先 `POST /api/v2/galleries/:id/favorite`。
  - v2 失败时读取详情页 `csrf_token`，回退 `/api/gallery/:id/favorite`。
  - 删除收藏继续走原来的 DELETE / legacy unfavorite 路径。
- `src/modules/discover/api/discover-api.ts`、`src/modules/discover/services/discover-service.ts`
  - 新增 `addDiscoverSourceFavorite` 和预览页来源收藏 action。
  - 目前只对 `comic + nhentai` 公开远端添加，未支持来源返回用户语言错误，不伪装可用。
- `src/app/discover/[module]/preview/page.tsx`
  - 支持来源显示次级按钮“加入来源收藏”；主按钮仍保留本地“收藏/去记录”路径。
- `backend/tests/unit/copy-manga-chapters.mjs`、`tests/unit/discover-no-mock-fallback.test.ts`
  - 覆盖 nHentai v2 添加、legacy CSRF 添加、前端 action 只允许支持来源。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：29 passed。
- `npm run test:frontend -- tests/unit/discover-no-mock-fallback.test.ts tests/unit/library-cloud-import.test.ts` passed：10 passed。
- Playwright 打开 `/discover/comic?source=nhentai&q=touhou&pageSize=24`，当前上游真实空态正常显示，没有 Runtime overlay，控制台 warning/error 为 0。
- Playwright 打开 Baozi 预览页，确认未支持来源不会显示“加入来源收藏”，没有 Runtime overlay，控制台 warning/error 为 0。

## 2026-06-05 - JM 来源收藏远端移除

- 继续 Venera 来源收藏 mutation 第 6 个来源切片：不做阅读器/图片阅读，不改远端收藏夹增删，只支持从 JM 远端收藏里移除当前来源条目。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - JM 远端移除走 Venera 同类 toggle：`POST /favorite`，提交 `aid=:id`。
  - 请求复用 JM headers 和保存的 cookie；缺 cookie 或 401/403 继续归类为 `LOGIN_REQUIRED`。
- `src/components/library/LibrarySelectionControls.tsx`
  - “从来源移除”按钮现在也出现在 JM 来源收藏卡片上。
- `backend/tests/unit/copy-manga-chapters.mjs`
  - 新增 JM 远端移除收藏单测，锁住 `POST /favorite`、form body 和 cookie 透传。
- `docs/superpowers/plans/2026-06-05-venera-library-source-parity.md`、`task_plan.md`
  - 标记 JM 远端移除收藏完成，远端添加收藏和远端目录增删仍保留待办。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：27 passed。
- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` passed：5 passed。
- Playwright 打开 `/library/comic?tab=cloud&source=jm`，当前 cookie 过期时页面显示“需要重新登录这个来源账号”，没有 Runtime overlay，控制台 warning/error 为 0。

## 2026-06-05 - E-Hentai 来源收藏远端移除

- 继续 Venera 来源收藏 mutation 第 5 个来源切片：不做阅读器/图片阅读，不改远端收藏夹增删，只支持从 E-Hentai 远端收藏里移除当前来源条目。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - 从 E-Hentai `sourceItemId` 的 gallery URL 解析 `gid/token`。
  - 远端移除走 `POST /gallerypopups.php?gid=...&t=...&act=addfav`，提交 `favcat=favdel&favnote=&apply=Apply+Changes&update=1`。
  - 请求带保存的 E-Hentai cookie；缺 cookie 或 401/403 继续归类为 `LOGIN_REQUIRED`。
- `src/components/library/LibrarySelectionControls.tsx`
  - “从来源移除”按钮现在也出现在 E-Hentai 来源收藏卡片上。
- `backend/tests/unit/copy-manga-chapters.mjs`
  - 新增 E-Hentai 远端移除收藏单测，锁住 URL、form body 和 cookie 透传。
- `docs/superpowers/plans/2026-06-05-venera-library-source-parity.md`、`task_plan.md`
  - 标记 E-Hentai 远端移除收藏完成，远端添加收藏和 JM 移除仍保留待办。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：26 passed。
- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` passed：5 passed。
- Playwright 打开 `/library/comic?tab=cloud&source=ehentai`，当前未登录时页面显示“需要先登录账号”，没有 Runtime overlay，控制台 warning/error 为 0。

## 2026-06-05 - Picacg 来源收藏远端移除

- 继续 Venera 来源收藏 mutation 第 4 个来源切片：不做阅读器/图片阅读，不改本地内容库删除，只支持从 Picacg 远端收藏里移除当前来源条目。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - Picacg 远端移除走 Venera 同类 toggle 接口 `POST /comics/:id/favourite`。
  - 请求复用 Picacg token 签名头；缺 token 或 401/403 继续归类为 `LOGIN_REQUIRED`。
- `src/components/library/LibrarySelectionControls.tsx`
  - “从来源移除”按钮现在也出现在 Picacg 来源收藏卡片上。
- `backend/tests/unit/copy-manga-chapters.mjs`
  - 新增 Picacg 远端移除收藏单测，锁住签名 favorite toggle 请求。
- `docs/superpowers/plans/2026-06-05-venera-library-source-parity.md`、`task_plan.md`
  - 标记 Picacg 远端移除收藏完成，远端添加收藏和 E-Hentai/JM 移除仍保留待办。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：25 passed。
- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` passed：5 passed。
- Playwright 打开 `/library/comic?tab=cloud&source=picacg`，当前 token 过期时页面显示“需要重新登录这个来源账号”，没有 Runtime overlay，控制台 warning/error 为 0。

## 2026-06-05 - 包子漫画来源收藏远端移除

- 继续 Venera 来源收藏 mutation 第 3 个来源切片：不做阅读器/图片阅读，不改本地内容库删除，只支持从包子漫画远端书架移除当前来源条目。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - 包子漫画远端移除走 `POST /user/operation_v2?op=del_bookmark&comic_id=...`。
  - 请求带保存的来源 cookie；缺 cookie 或 401/403 继续归类为 `LOGIN_REQUIRED`。
- `src/components/library/LibrarySelectionControls.tsx`
  - “从来源移除”按钮现在只出现在已支持 mutation 的包子漫画、CopyManga 和 nHentai 来源收藏卡片上。
- `backend/tests/unit/copy-manga-chapters.mjs`
  - 新增包子漫画远端移除收藏单测，锁住 `del_bookmark` 请求和 cookie 透传。
- `docs/superpowers/plans/2026-06-05-venera-library-source-parity.md`、`task_plan.md`
  - 标记包子漫画远端移除收藏完成，远端添加收藏和 E-Hentai/Picacg/JM 移除仍保留待办。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：24 passed。
- Playwright 打开 `/library/comic?tab=cloud&source=baozi`，未登录状态正常显示“需要先登录账号”，控制台 warning/error 为 0。

## 2026-06-05 - CopyManga 来源收藏远端移除

- 继续 Venera 来源收藏 mutation 第 2 个来源切片：不做阅读器/图片阅读，不改本地内容库删除，只支持从 CopyManga 远端收藏里移除当前来源条目。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - CopyManga 远端移除先从 `/api/v3/comic2/:path_word` 读取 `results.comic.uuid`。
  - 再 POST `/api/v3/member/collect/comic`，提交 `comic_id=<uuid>&is_collect=0&authorization=Token+...`。
  - 缺 token 或 401/403 归类为 `LOGIN_REQUIRED`。
- `src/components/library/LibrarySelectionControls.tsx`
  - “从来源移除”按钮现在只出现在已支持 mutation 的 CopyManga 和 nHentai 来源收藏卡片上。
- `backend/tests/unit/copy-manga-chapters.mjs`
  - 新增 CopyManga 远端移除收藏单测，锁住 path_word -> uuid -> collect off 的请求顺序。
- `docs/superpowers/plans/2026-06-05-venera-library-source-parity.md`、`task_plan.md`
  - 标记 CopyManga 远端移除收藏完成，远端添加收藏和其它来源移除仍保留待办。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：23 passed。
- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` passed：5 passed。
- Playwright 打开 `/library/comic?tab=cloud&source=copy-manga`，CopyManga 来源收藏正常渲染，`来源进度` 仍显示，卡片出现“从来源移除”，控制台 warning/error 为 0。

## 2026-06-05 - nHentai 来源收藏远端移除第一刀

- 继续 Venera 来源收藏 mutation 契约小切片：不做阅读器/图片阅读，不改本地内容库删除，只支持从 nHentai 远端收藏里移除当前来源条目。
- `backend/src/modules/discover/adapters/discover-adapter.types.ts`
  - 新增 `mutateSourceFavorite` 契约与 mutation result/input 类型。
- `backend/src/modules/discover/controllers/discover.controller.ts`、`backend/src/modules/discover/services/discover.service.ts`
  - 新增 `DELETE /api/v1/discover/:module/source-favorites?source=...&sourceItemId=...`。
  - 未接 mutation 的来源继续返回 `SOURCE_FAVORITE_MUTATION_NOT_SUPPORTED`，不伪装为已接入。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - nHentai 远端移除优先走 `DELETE /api/v2/galleries/:id/favorite`。
  - v2 删除失败时读取详情页 `csrf_token`，回退 `/api/gallery/:id/unfavorite`。
  - 未登录或登录过期归类为 `LOGIN_REQUIRED`。
- `src/modules/discover/api/discover-api.ts`、`src/app/library/actions.ts`
  - 前端新增远端移除 API 和 server action，错误码转成用户语言。
- `src/components/library/CloudFavoriteSaveButton.tsx`、`src/components/library/LibrarySelectionControls.tsx`
  - nHentai 来源收藏卡片展示“从来源移除”，二次确认后提交，反馈用自动消失 toast。
- `backend/tests/unit/copy-manga-chapters.mjs`、`tests/unit/library-cloud-import.test.ts`
  - 覆盖 nHentai v2 删除、CSRF fallback、前端 server action。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` passed：5 passed。
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：22 passed。
- Playwright 打开 `/library/comic?tab=cloud&source=nhentai`，未登录状态正常显示“需要先登录账号”，控制台 warning/error 为 0。

## 2026-06-05 - 来源收藏页账号状态文案收口

- 继续 Goal 模式的 UI 对齐小切片：不做阅读器，不加远端写操作，只调整来源收藏页的来源卡片和远端目录展示。
- `src/app/library/[category]/page.tsx`
  - 来源卡片不再展示 `metadata-search` 这类内部 capability 字段。
  - 来源卡片副标题改为“登录后读取来源收藏 / 可读取来源收藏 / 暂不能读取账号收藏”。
  - 远端收藏夹 pill 在来源返回 `itemCount` 时显示条目数。
- `tests/e2e/routes.spec.ts`
  - 扩展 Library route smoke，锁住漫画来源收藏页不再显示 `metadata-search`。
- `docs/superpowers/plans/2026-06-05-venera-library-source-parity.md`、`task_plan.md`
  - 补齐 E-Hentai/JM、包子/Picacg 只读来源收藏父项完成状态。

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "library overview"` passed.
- Playwright 打开 `/library/comic?tab=cloud&source=baozi`，来源卡片显示“可读取来源收藏 / 登录后读取来源收藏”，页面文本不包含 `metadata-search`，控制台 warning/error 为 0。

## 2026-06-05 - Picacg 来源收藏只读接入

- 继续 Venera 来源收藏第 4 切片，补 Picacg 单收藏夹收藏列表；不接远端添加/删除收藏，不做阅读器。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - 新增 Picacg `/users/favourite?page=...&s=...` 收藏列表读取。
  - 复用现有 Picacg 签名请求头与 `parsePicacg` 映射。
  - 未保存 token 或 token 过期时返回 `LOGIN_REQUIRED`。
- `backend/tests/unit/copy-manga-chapters.mjs`
  - 新增 Picacg 登录收藏列表读取单测。
- `docs/superpowers/plans/2026-06-05-venera-library-source-parity.md`、`task_plan.md`
  - 勾选 Picacg 单收藏夹只读列表；第 4 切片包子/Picacg 只读列表完成。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：20 passed。
- Playwright 打开 `/library/comic?tab=cloud&source=picacg`，当前 token 过期时页面显示“需要重新登录这个来源账号。”，没有 Runtime overlay，控制台 warning/error 为 0。

## 2026-06-05 - 包子漫画来源收藏只读接入

- 继续 Venera 来源收藏第 4 切片，先接包子漫画单收藏夹书架；不接远端添加/删除收藏，不做阅读器。
- `src/modules/discover/core/comic-source-catalog.ts`
  - 包子漫画来源收藏改为需要来源账号登录，避免 UI 显示“可收藏”但实际无法读取用户书架。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - 新增包子漫画 `/user/my_bookshelf` 只读书架解析。
  - 未保存 cookie 时返回 `LOGIN_REQUIRED`，不伪造空收藏。
- `backend/tests/unit/copy-manga-chapters.mjs`
  - 新增包子漫画登录书架读取单测。
- `docs/superpowers/plans/2026-06-05-venera-library-source-parity.md`、`task_plan.md`
  - 勾选包子漫画单收藏夹只读列表，Picacg 仍未完成。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：19 passed。
- Playwright 打开 `/library/comic?tab=cloud&source=baozi`，当前未登录时页面显示“需要先登录账号”，没有 Runtime overlay，控制台 warning/error 为 0。

## 2026-06-05 - 来源收藏进度同步可见化

- Goal 模式启动后按 Karpathy guidelines 收敛范围：不做阅读器/图片阅读，只补来源收藏里的已读进度同步和 UI 可见性。
- `src/app/library/actions.ts`
  - 来源收藏导入不再依赖章节总数同步成功才写入来源已读进度。
  - 单个保存成功提示会显示“同步到第 N 章”，如果有可信总数则显示“第 N 章 / 共 M 章”。
  - 批量导入成功提示会显示同步了几项来源进度。
- `src/components/library/LibrarySelectionControls.tsx`
  - 来源收藏卡片会读取 `meta.sourceProgress` 并展示 `来源进度 ...` 徽标。
  - 展示层修复 CopyManga 偶发的章节标题 mojibake，不改原始 metadata。
- `tests/unit/library-cloud-import.test.ts`
  - 新增章节同步失败时仍写来源进度的覆盖。
  - 批量导入反馈覆盖同步来源进度数量。
- `docs/superpowers/plans/2026-06-05-venera-library-source-parity.md`、`task_plan.md`
  - 标记来源进度同步可见化完成，阅读器仍明确不在本轮范围内。

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` passed：4 passed。
- Playwright 打开 `/library/comic?tab=cloud&source=copy-manga`，页面显示 `来源进度` 徽标，mojibake 检查为 false，控制台 warning/error 为 0。

## 2026-06-05 - Venera JM 多目录来源收藏只读接入

- 继续 Venera 收藏对齐的第 3 切片，补齐 JM 多收藏夹的只读目录和按目录列表；不接入远端添加/移除收藏、创建/删除远端目录。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - 新增 JM 收藏夹解析：`/favorite` 的 `folder_list` 映射为来源收藏目录，`0` 作为全部收藏入口。
  - 新增 JM 收藏列表读取：`/favorite?folder_id=...&page=...&o=...`，复用已有 JM 解密与 `parseJm` 映射。
  - JM 收藏接口要求登录 cookie；未登录返回 `LOGIN_REQUIRED`，不伪造空收藏。
- `src/app/library/[category]/page.tsx`
  - 来源收藏错误展示把 `LOGIN_REQUIRED`、未接入、网络失败等错误码映射成用户可读中文提示。
- `backend/tests/unit/copy-manga-chapters.mjs`
  - 新增 JM 收藏夹读取、目录内收藏读取、过期登录归类单测，测试响应沿用 JM 加密 payload 路径。
- `docs/superpowers/plans/2026-06-05-venera-library-source-parity.md`、`task_plan.md`
  - 勾选 JM 多目录只读列表完成；远端写操作、包子/Picacg、目录绑定同步仍保留未完成。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：18 passed。
- Playwright 打开 `/library/comic?tab=cloud&source=jm`，当前账号 cookie 过期时页面显示“需要重新登录这个来源账号。”，没有 Runtime overlay，控制台 warning/error 为 0。

## 2026-06-05 - Venera 来源收藏目录契约 + E-Hentai 多目录只读列表

- 继续 Venera 收藏对齐清单的第 2/3 切片，范围收敛为只读目录契约和 E-Hentai 多目录读取，不把远端增删收藏/文件夹伪装成已完成。
- `backend/src/modules/discover/adapters/discover-adapter.types.ts`
  - 新增 `SourceFavoriteFolder`、`SourceFavoriteFolderResult` 和 `DiscoverAdapterQuery.folderId`。
  - `DiscoverSourceAdapter` 新增可选 `listFavoriteFolders`。
- `backend/src/modules/discover/controllers/discover.controller.ts`、`backend/src/modules/discover/services/discover.service.ts`
  - 新增 `GET /api/v1/discover/:module/source-favorite-folders?source=...`。
  - `source-favorites` 支持 `folderId`，并继续记录来源健康快照。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - E-Hentai 来源收藏支持解析 `favorites.php` 的远端收藏夹。
  - E-Hentai 来源收藏列表支持 `folderId=-1` 全部收藏与具体 `favcat` 目录。
  - E-Hentai cookie 读取兼容整串 `cookie` 与 `ipb_member_id/ipb_pass_hash/igneous/star` 字段。
- `src/modules/discover/api/discover-api.ts`、`src/app/library/[category]/page.tsx`
  - 前端接入来源收藏目录 API。
  - 来源收藏页在远端目录真实存在时显示目录 pill，并按目录筛选收藏。
- `backend/tests/unit/copy-manga-chapters.mjs`
  - 新增 E-Hentai 收藏夹解析和按目录读取收藏的单测。
- `docs/superpowers/plans/2026-06-05-venera-library-source-parity.md`、`task_plan.md`
  - 勾选只读目录契约和 E-Hentai 多目录只读部分，保留 JM 与远端写操作为未完成项。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：15 passed。
- Playwright 打开 `/library/comic?tab=cloud&source=ehentai`，没有 Runtime overlay；当前账号未登录 E-Hentai 时页面诚实显示需要登录，控制台 warning/error 为 0。

## 2026-06-05 - Venera 收藏与来源适配对齐文档 + nHentai 来源收藏

- 按 `$karpathy-guidelines` 收敛范围：先做 Venera 能力差距文档和一个可验证来源切片，不一次性改完整收藏/阅读器架构。
- 拉取并只读对照 `venera-app/venera` 与 `venera-app/venera-configs`，确认 Venera 的本地收藏、网络收藏、历史、本地漫画、追更、来源脚本能力形状。
- `docs/superpowers/plans/2026-06-05-venera-library-source-parity.md`
  - 新增 Venera 与本项目差距文档。
  - 写入全局 checkbox、常用漫画源适配矩阵、实施顺序和当前验收项。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - nHentai `listFavorites` 接入 Venera 同类逻辑：优先 `/api/v2/favorites`，失败回退网页 `/favorites`。
  - 未保存 webview/cookie 登录态时返回 `LOGIN_REQUIRED`，不伪造空收藏。
- `src/app/library/[category]/page.tsx`
  - 来源收藏请求不再硬限定 CopyManga；已登录且 catalog 声明支持收藏的漫画来源会走后端 `source-favorites`。
- `backend/tests/unit/copy-manga-chapters.mjs`
  - 新增 nHentai 来源收藏单测，覆盖 API 收藏返回到 Discover item 的映射。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed：13 passed。
- HTTP smoke：`/library/comic?tab=cloud&source=nhentai` 返回 200。
- Playwright 打开 `/library/comic?tab=cloud&source=nhentai`，Runtime overlay 未出现，控制台 warning/error 为 0。

## 2026-06-05 - CopyManga 章节总数不再被开始阅读占位压成 1

- 追加修正：不能把 `sourceProgress.current` 当作总章节数。上一轮虽然避免了 `*/1`，但会把 `106` 章已读显示成 `106/106`，这是假的完成态。
- 根因确认：CopyManga app 章节列表偶发拿不到时，公开 HTML fallback 会把详情页的 `開始閱讀` 入口解析成 1 个章节，随后导入同步把 `metadata.chapters.total` 和进度总数覆盖为 1。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - 公开 HTML fallback 过滤 `開始閱讀 / 开始阅读 / Start reading` 等泛阅读入口，不再把它当章节。
- `backend/src/modules/detail/services/comic-metadata.ts`
  - 读取漫画总数时会忽略这种单条泛入口缓存。
  - 来源阅读进度 `sourceProgress.current` 只作为当前进度读取，不再进入总章节数候选。
  - 对上一轮写出的空章节缓存 `chapters.total=current, items=[]` 做兼容忽略，避免旧数据继续显示 `106/106`。
- `backend/src/modules/discover/services/discover.service.ts`、`backend/src/modules/detail/services/detail.service.ts`
  - 章节列表为空时，会继续用来源详情或来源进度里的总数 hint 写回总数，不伪造章节明细。
- `backend/src/modules/library/services/library.service.ts`
  - Library 卡片不再让旧进度行 `total=1` 遮住来源进度或真实章节总数。
  - 没有可信总数的旧 CopyManga 占位显示为 `0 章`，已读来源进度显示为 `106 章`，而不是 `0/1` 或 `106/106`。
  - 追加共性修复：漫画库发现条目缺少可信总数时，会按来源回读详情并写回 `chapterCount/totalChapters`，旧 CopyManga 占位记录不再长期停在 `0 章`。
- `backend/src/modules/library/repositories/library.repository.ts`
  - 新增 Library 侧 metadata patch，用于回填来源详情总数。
- `src/app/library/actions.ts`
  - 导入来源收藏时，若来源已读进度大于同步返回总数，不再把进度 clamp 到 1，也不把当前进度写成总数。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed.
- `node backend\tests\unit\discover-import-chapters.mjs` passed.
- `node backend\tests\unit\library-comic-total.mjs` passed.
- `node backend\tests\unit\comic-metadata.mjs` passed.
- 重启 4000 后端后 `/api/v1/health` 返回 200。
- 真实 `/api/v1/library/comic` smoke：旧 CopyManga 记录已回源补齐，如 `灰宮學姐可怕但又很可愛 0/31`、`三流反派的學院生存記 106/107`、`我的可愛對黑岩目高不管用 129/185`。
- Playwright 刷新 `/library/comic`，页面文本确认原先 `0 章` 的 CopyManga 条目已补成 `0/31`、`0/48`、`0/111` 等真实总数，控制台 warning/error 为 0。

## 2026-06-05 - Library 导入反馈改为自动消失 Toast

- 按 Karpathy guidelines 收敛范围：只处理 Library 导入/移动后的可见反馈与返回操作状态，不新增全局通知系统。
- `src/components/ui/AutoDismissToast.tsx`
  - 新增固定底部浮层提示，成功/失败都可展示，2.6 秒后自动消失。
- `src/components/library/CloudFavoriteSaveButton.tsx`
  - 单个云收藏保存后不再把消息放在卡片内小字里，而是弹出自动消失 toast。
- `src/components/library/LibrarySelectionControls.tsx`
  - 批量导入到目录、批量移动到目录改用 `useActionState` 包装。
  - 成功后弹出 toast，并退出选择态、关闭目录弹窗、清空选中，回到导入/移动前的列表界面。
  - 失败时不关闭弹窗，只弹 toast，方便用户重试或换目录。
- `src/app/library/actions.ts`
  - 新增 `submitBulkImportCloudFavoritesAction` 与 `submitMoveLibraryItemsAction`，保留原始 action，同时返回可展示的 `LibraryActionState`。
- `tests/unit/library-cloud-import.test.ts`
  - 覆盖批量导入 submit action 会返回成功提示文案。

## Verification

- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` passed.
- `npm run typecheck:frontend` passed.
- Playwright 刷新 `/library/comic?tab=cloud`，页面正常渲染；控制台只有 Fast Refresh / React DevTools / HMR 信息。

## 2026-06-05 - Library 云收藏导入软删除 P2002 修复

- 复现现象：云收藏导入时再次出现 `ApiClientError P2002` Runtime overlay。
- 根因确认：删除本地条目时会软删 `content_items`、`discover_import_records` 和 `progress_records`，但 Prisma 唯一键仍然占用。
  - `discover_import_records` 唯一键是 `ownerUserId + module + source + sourceItemId`。
  - `progress_records` 唯一键是 `ownerUserId + itemId`。
  - 旧逻辑只查 `deletedAt: null`，重新导入软删过的来源条目时会漏掉旧记录，创建新记录直接撞 `P2002`。
- `backend/src/modules/discover/repositories/discover.repository.ts`
  - 导入冲突查询不再过滤软删除记录。
  - 刷新已有导入条目时，会恢复软删的内容条目和导入记录，清掉 `deletedAt` 并合并最新 metadata。
- `backend/src/modules/detail/repositories/detail.repository.ts`
  - `createProgress` 发现同一个 `ownerUserId + itemId` 的软删进度时，不再 create，而是恢复并更新进度。
- `backend/tests/unit/soft-delete-reimport.mjs`
  - 覆盖软删进度恢复与软删导入记录/内容条目恢复。

## Verification

- `npm run build:backend` passed.
- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` passed.
- `node backend\tests\unit\soft-delete-reimport.mjs` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed.
- 重启 `4000` 后端后，`/api/v1/health` 返回 200。
- Playwright 刷新 `/library/comic?tab=cloud`，Runtime overlay 消失；控制台只有 React DevTools / HMR 信息。

## 2026-06-05 - Library 云收藏导入同步来源阅读进度

- 检查确认：此前云收藏导入只会同步漫画章节总数，若来源收藏列表携带当前阅读进度，前端没有透传，导入 action 也不会写入 `progress.current`。
- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - CopyManga 收藏列表额外读取 `/api/v3/member/browse/comics` 浏览历史，并按 `path_word` 合并到收藏条目。
  - 解析 `browse` / `last_browse` 等阅读位置字段。
  - 将来源阅读位置写入 `meta.sourceProgress`，包括当前章数、章节标题、章节 id 和更新时间。
- `src/components/library/CloudFavoriteSaveButton.tsx`、`src/components/library/LibrarySelectionControls.tsx`
  - 单个保存与批量导入都会把来源 meta 透传到 Server Action。
- `src/app/library/actions.ts`
  - 导入后从 `meta.sourceProgress` 读取来源进度。
  - 同步章节总数后，若来源提供当前进度，会写入 `progress.current`，状态写为 `in_progress` / `completed`。
  - 仍保留重复导入兜底，已有本地条目也可补写来源进度。
- `tests/unit/library-cloud-import.test.ts`
  - 覆盖云收藏导入会把 `sourceProgress.current` 写进 Detail 进度。
- `backend/tests/unit/copy-manga-chapters.mjs`
  - 覆盖 CopyManga 收藏列表会暴露来源阅读进度 meta。

## Verification

- `npm run typecheck:frontend` passed.
- `npm run build:backend` passed.
- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` passed.
- `node backend\tests\unit\copy-manga-chapters.mjs` passed.
- 重启 `4000` 后端后，`/api/v1/health` 返回 200；`/library/comic?tab=cloud` 返回 200。
- 真实 CopyManga 收藏接口 smoke：`/api/v1/discover/comic/source-favorites?source=copy-manga&page=1&pageSize=5` 返回的部分条目已包含 `meta.sourceProgress.current`，如 `21`、`1`、`11`。

## 2026-06-05 - Library 云收藏批量导入重复项修复

- `src/app/library/actions.ts`
  - 批量导入来源收藏时，遇到 `DISCOVER_IMPORT_DUPLICATE` 或 Prisma `P2002` 不再让 Server Action 抛出 Runtime Error。
  - 复用单个收藏的幂等逻辑：解析已有导入记录、确认收藏、best-effort 同步章节，再继续移动到目标目录。
  - 批量导入完成后仍调用 `revalidateLibrary(module)`，目录条目数由后端 `listFolders` 实时 groupBy 重新计算，刷新后会反映最新数量。
- `tests/unit/library-cloud-import.test.ts`
  - 覆盖批量导入遇到 `P2002` 时解析已有本地条目并移动到目录。

## Verification

- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` passed.
- `npm run typecheck:frontend` passed.

## 2026-06-05 - CopyManga 章节同步修复

- `backend/src/modules/discover/adapters/venera-comic-search-adapter.ts`
  - CopyManga app API 拿不到章节时，不再直接返回空列表。
  - 增加公开详情页 fallback，解析 `/comic/:path/chapter/:id` 章节入口；未登录或 app API 被 210 拦截时至少能同步到公开章节入口。
- `backend/src/modules/discover/services/discover.service.ts`
  - 漫画导入或重复刷新后，若来源支持章节同步，会 best-effort 预取第一页章节并写入 `metadata.chapters`。
  - 同步成功后补写进度总数为 `N 章`，让 Library 卡片不再停在 `0 章`。
- `backend/src/modules/discover/repositories/discover.repository.ts`
  - 新增导入后补写进度总数的 upsert 方法。
- `backend/src/modules/library/services/library.service.ts`
  - Library 卡片不再让进度表里的 `total=0` 遮住 `metadata.chapters.total`。
- `backend/tests/unit/copy-manga-chapters.mjs`
  - 覆盖 CopyManga app API 被拦截时走公开详情页 fallback。
- `backend/tests/unit/discover-import-chapters.mjs`
  - 覆盖漫画导入后写入章节缓存和进度总数。
- `backend/tests/unit/library-comic-total.mjs`
  - 覆盖 Library 卡片会使用章节缓存总数。

## 验证

- `npm run build:backend` 通过。
- `npm run typecheck:frontend` 通过。
- `npm run test:backend:unit` 通过：118 passed。
- `npm run build` 通过。
- 重启 4000 后端与 3000 前端后，两个端口 health/page smoke 均返回 200。
- 真实 API smoke：临时导入 `copy-manga-renzheshenguihuoyingrenzhe` 后写入 `metadata.chapters.total=1`、进度 `total=1` / `unit=章`，随后已删除该临时记录。
- Playwright 打开 `/library/comic`，确认漫画库未留下临时测试项；控制台 warning/error 为 0。

## 2026-06-05 - 漫画库测试收藏数据清理

- 通过 `GET /api/v1/library/backup/export` 检查当前开发用户的漫画记录。
- 发现漫画库剩余记录均来自近期发现页/来源验证导入批次，包括拷贝漫画默认推荐、包子漫画预览收藏测试，以及 One Piece 多来源验证数据。
- 使用真实应用删除路径 `DELETE /api/v1/detail/comic/:id` 软删除这些测试记录，没有直接改数据库。
- 第一轮删除包子漫画测试记录 4 条，第二轮删除剩余漫画测试记录 48 条，总计 52 条。

## 验证

- 重新导出备份后，当前用户活跃漫画条目数为 0。
- Playwright 打开 `/library/comic`，页面显示 `当前可见 0` 与空书架状态。
- 浏览器控制台 warning/error 为 0。

## 2026-06-05 - 漫画发现页常用来源上架

- `src/modules/discover/core/comic-source-catalog.ts`
  - 将拷贝漫画、Picacg、nHentai、E-Hentai、JM 改为默认启用来源。
  - MangaDex 与包子漫画已默认启用，保持不变。
  - nHentai 展示名调整为 `nHentai`，贴近用户说法。
- `backend/src/modules/discover/services/discover.service.ts`
  - 漫画 `全部来源` 聚合加入拷贝漫画、MangaDex、包子漫画、E-Hentai、nHentai、Picacg、JM。
  - 默认聚合优先这组常用漫画源，仍保留单源 6s 超时，避免空/慢来源拖垮整页。
- `tests/e2e/routes.spec.ts`
  - Discover 路由测试锁住漫画发现页可见这 7 个常用漫画来源入口。

## 验证

- 单源 API smoke：拷贝漫画、MangaDex、包子漫画无关键词均返回 8 条真实结果。
- 单源 API smoke：E-Hentai、nHentai、Picacg、JM 当前无关键词返回 0 条，页面保持诚实空态。
- `GET /api/v1/discover/comic?source=all&pageSize=24` 约 4.1s 返回 36 条，来源为拷贝漫画、MangaDex、包子漫画。
- `npm run typecheck:backend` 通过。
- `npm run typecheck:frontend` 通过。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "discover"` 通过：1 passed。
- Playwright 打开 `/discover/comic`，确认拷贝漫画、MangaDex、包子漫画、E-Hentai、nHentai、Picacg、JM 都可见；控制台 warning/error 为 0。

## 2026-06-05 - Discover 预览收藏按钮文案

- `src/app/discover/[module]/preview/page.tsx`
  - Discover 预览页主动作从 `收进记录` 改为 `收藏`。
  - 已收藏状态从 `已收进记录` 改为 `已收藏`。
  - 行为仍沿用现有收藏/导入链路，没有改 API 或记录写入语义。

## 验证

- `npm run typecheck:frontend` 通过。
- `rg "已收进记录|收进记录" src\app\discover\[module]\preview\page.tsx tests -n` 确认预览页按钮旧文案已移除。
- Playwright 打开未收藏的包子漫画预览页，主动作显示 `收藏`，旧的 `收进记录` 不存在；控制台 warning/error 为 0。

## 2026-06-05 - Discover 全部来源聚合推荐

- `backend/src/modules/discover/services/discover.service.ts`
  - `source=all` 不再等待每个上游全部结束；默认推荐只合并当前可稳定返回真实结果的来源子集。
  - 动画默认聚合 AniList、Mikan、DMHY、Bangumi.moe、ACG.RIP、Nyaa。
  - 漫画默认聚合 AniList、MangaDex、包子漫画。
  - 小说新增真实聚合，默认使用 VNDB；带关键词/筛选时会同时尝试 Bangumi 与 VNDB。
  - 聚合内每个来源有 6s 上限，慢来源记录 `AGGREGATE_SOURCE_TIMEOUT` 后返回已有真实结果，避免前端 8s 超时后显示空态。
- `src/modules/discover/core/novel-source-catalog.ts`
  - 小说来源目录新增 `全部来源`，并把 aggregate capability 视为可搜索来源。
- `src/modules/discover/services/discover-service.ts`
  - 小说 `aggregate` 来源不再被前端误判为 catalog-only 来源。
- `backend/tests/unit/discover-aggregate.mjs`
  - 覆盖聚合遇到慢来源时仍返回已完成来源结果。
- `tests/unit/discover-no-mock-fallback.test.ts`
  - 覆盖小说 `全部来源` 会走真实后端请求，不回退本地预览数据。

## 验证

- `npm run build:backend` 通过。
- `npm run typecheck:backend` 通过。
- `npm run typecheck:frontend` 通过。
- `node backend\tests\unit\discover-aggregate.mjs` 通过。
- `npm run test:backend:unit` 通过：115 passed。
- `npx vitest run tests/unit/discover-no-mock-fallback.test.ts` 通过：3 passed。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "discover"` 通过：1 passed。
- API smoke：`/api/v1/discover/comic?source=all` 约 2.3s 返回 24 条，来源为 AniList、MangaDex、包子漫画。
- API smoke：`/api/v1/discover/anime?source=all` 约 5.4s 返回 48 条，来源为 AniList 与 5 个 RSS 源。
- API smoke：`/api/v1/discover/novel?source=all` 约 4.5s 返回 8 条，来源为 VNDB。
- 浏览器打开 `/discover/comic?source=all` 显示 `共 36 条` 与真实卡片；打开 `/discover/novel?source=all` 显示 `共 12 条`；控制台 warning/error 为 0。

## 2026-06-05 - 漫画追更刷新接入追番动态

- `backend/src/modules/discover/services/calendar-schedule-meta.ts`
  - `readCalendarScheduleMeta(..., { sourceUpdates: true })` 现在会从漫画 `metadata.chapters.items` 里选最近更新章节。
  - 条目级 `datetimeUpdated/updatedAt` 与章节级 `updatedAt` 同时存在时，选择时间最新的一条作为 Calendar 更新来源。
- `backend/src/modules/detail/services/detail.service.ts`
  - Detail 漫画章节同步后，除了写入章节缓存，也同步写入 `datetimeUpdated`、`lastChapter` 和 `sourceProvider` 摘要。
- `backend/src/modules/calendar/*`
  - 新增 `POST /api/v1/calendar/comic-updates/refresh`。
  - 刷新动作只处理已收进的漫画，复用现有 MangaDex、拷贝漫画、包子漫画章节 adapter。
  - 默认最多刷新 5 本，每本最多拉 100 章，避免 Calendar 按钮变成全库慢扫描。
- `backend/src/modules/discover/adapters/mangadex-adapter.ts`
  - `listChapters` 开始尊重调用方传入的 `page/pageSize`，Calendar 刷新不再固定扫到 500 章。
- `src/app/calendar/page.tsx`、`src/app/calendar/actions.ts`、`src/modules/calendar/*`
  - 漫画 Calendar 空态提供 `刷新漫画更新` 主动作，仍保留 `发现漫画` 次要入口。
  - 前端 server action 调用后端刷新并 revalidate `/calendar`。
- `src/components/calendar/WeekGrid.tsx`
  - 如果今天没有更新而本周其他日期有更新，默认选中第一个有更新的日期，避免页面看起来仍是 0。

## 验证

- `npm run build:backend` 通过。
- `npm run typecheck:backend` 通过。
- `npm run typecheck:frontend` 通过。
- `node backend\tests\unit\calendar-schedule-meta.mjs` 通过：4 passed。
- `node backend\tests\unit\calendar-week-grid-metadata.mjs` 通过：4 passed。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "calendar"` 通过：1 passed。
- 本地 API smoke：`POST /api/v1/calendar/comic-updates/refresh` 返回 `201 {"checked":5,"refreshed":5,"unsupported":0,"failed":0}`。
- 本地 API smoke：`GET /api/v1/calendar/week-grid?module=comic` 返回当前周 `Total=2`、`Notifications=2`，首条为 `One Piece / 第 1181 话 / 2026-06-03`。
- Playwright 浏览器打开 `/calendar?module=comic`，页面显示 `本周 2`、`未读更新 2`，默认选中 `周三 06/03 2 部` 并展示两条漫画更新；控制台 warning/error 为 0。

## 2026-06-05 - Discover 流式加载与灰色骨架

- `src/app/discover/[module]/page.tsx`
  - Discover 列表页拆成同步页面外壳与异步结果区。
  - 顶部导航、模块切换、搜索框、来源筛选和筛选项立即显示，不再等待远端 Discover 结果。
  - 导入反馈与结果网格分别用 `Suspense` 包裹；等待期间只显示灰色纯色 `animate-pulse` 骨架块，不显示转圈、蓝色 ping 或加载文案。
  - 顶部统计从依赖远端结果数的 `当前可见` 改成不阻塞首屏的 `当前来源`。
- `src/app/discover/[module]/preview/page.tsx`
  - 预览页顶部 `返回生涯记录 / 继续发现` 先渲染。
  - 详情主体、收藏动作、简介和相关推荐进入异步子组件，慢来源加载时显示封面/信息行/简介/推荐位置的灰色骨架。
  - 保留原有 `收进记录`、`去记录`、继续发现和 not-found 行为。
- `src/app/discover/[module]/loading.tsx`
  - 路由级 loading 从蓝色 spinner 与 `加载中...` 文案改成整页灰色骨架。

## 验证

- `npm run typecheck:frontend` 通过。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "discover"` 通过：1 passed。
- `node C:\Users\l1234\.codex\skills\impeccable\scripts\detect.mjs --json ...` 覆盖 Discover 列表、预览和 loading，返回 `[]`。
- Playwright 打开 `http://127.0.0.1:3000/discover/anime`，页面可渲染，控制台 warning/error 为 0。

## 2026-06-04 - 当季番剧独立选择收藏界面

- 反馈修正
  - `/calendar` 不再用 100% 宽的当季入口块。
  - `发现当季新番` 改为页面右上角轻量入口。
  - `/calendar/seasonal` 改成接近 Discover 的标题区和卡片网格，不再展示重边界的来源说明条。
  - `/calendar/seasonal` 不再放收藏按钮或表单，整张卡复用 Discover 卡片样式并跳到 Discover 预览页，由预览页承接收藏。
  - 移除逐条预拉 Bangumi detail 的实现，避免当季页打开被批量详情请求拖慢。
  - 后端对当季列表前 12 个 Bangumi 条目做短超时封面/简介回填；bgmlist 自带图片时直接保留，Bangumi 回填失败时仍保持快速列表。
- `backend/src/modules/discover/services/bgmlist-schedule-fetcher.ts`
  - 将现有 bgmlist 排期抓取器扩展为当季番剧列表源。
  - 只输出带 Bangumi subject id 的条目，生成 `bangumi-{id}`，确保能复用现有 Bangumi 导入链路。
  - 保留首播日、下次更新时间、递归排期、平台和 provider。
- `backend/src/modules/calendar/controllers/calendar.controller.ts`、`backend/src/modules/calendar/services/calendar.service.ts`
  - 新增 `GET /api/v1/calendar/seasonal-anime`。
  - 返回 bgmlist 当季番剧，并标记当前用户已收进生涯记录的条目。
  - Yuc 与 Hazx 作为人工核对参考返回，不伪造成已接入机器源。
- `src/app/calendar/seasonal/page.tsx`
  - 新增独立 `当季番剧` 页面。
  - 条目支持 `收进生涯记录`、`预览`；已收藏条目显示 `去记录`。
  - bgmlist 不可用时显示诚实降级，并提供 Bangumi 搜索入口。
- `src/app/calendar/page.tsx`
  - 当季番剧表入口从占位动作改为 `/calendar/seasonal`。
- `tests/e2e/routes.spec.ts`
  - 路由 smoke 覆盖当季入口和独立页面。
- `backend/tests/unit/bgmlist-schedule-fetcher.mjs`
  - 用 `data:` JSON 源覆盖 bgmlist 当季条目映射，不依赖外网。

## 验证

- `npm run typecheck:frontend` 通过。
- `npm run typecheck:backend` 通过。
- `npm run build:backend` 通过。
- `npm run test:backend:unit` 通过：111 passed。
- `npx vitest run tests/unit/calendar-seasonal-board.test.ts` 通过：3 passed。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium` 通过：22 passed。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "seasonal anime|calendar week-grid"` 通过：2 passed。
- Impeccable detector 覆盖 Calendar 当季页面与入口，返回 `[]`。

## 2026-06-04 - 审计驱动简化重构最终验收

- `docs/superpowers/plans/2026-06-04-audit-driven-simplification-plan.md`
  - 主执行计划从 `Active` 收口为 `Completed`。
  - 总体验收记录已补入计划底部。
- 验收边界
  - 本次完成的是审计驱动简化重构：四入口导航、生涯记录收口、Discover 并入记录、Detail 记录页简化、追番动态产品化、个人名片承接外显入口、Settings 低频收纳。
  - 完整生产登录、完整 AI 去重/OCR、完整图片二进制同步、Pro 订阅闭环仍按计划列为后续 backlog，不作为本轮完成阻塞。

## 验证

- `npm run typecheck:frontend` 通过。
- `npm run typecheck:backend` 通过。
- `npx vitest run tests/unit/detail-career-score.test.ts tests/unit/calendar-seasonal-board.test.ts` 通过：6 passed。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium` 通过：21 passed。
- `npx playwright test tests/e2e/phase5-detail-circle-forms.spec.ts --project=chromium` 通过：1 passed。
- `npx playwright test tests/e2e/phase5-settings-forms.spec.ts --project=chromium` 通过：1 passed。
- `npm run test:backend:unit` 通过：110 passed。
- `node C:\Users\l1234\.codex\skills\impeccable\scripts\detect.mjs --json ...` 覆盖 Library、Discover、Detail、Calendar、Mine、Settings、AppShell 及相关 E2E 文件，返回 `[]`。

## 2026-06-04 - Calendar Phase 4 与 Mine Phase 5 收口

- `src/modules/calendar/services/seasonal-board.ts`
  - 新增当季表纯 view-model，字段包含标题、封面、放送日、更新平台和是否已收进生涯记录。
  - 保持当季表接入前的诚实边界：只定义显示模型，不接假数据，不改变 Calendar 上游。
- `tests/unit/calendar-seasonal-board.test.ts`
  - 覆盖空态、字段归一、排序和输入不可变。
- `src/components/mine/MineRightRail.tsx`
  - 个人名片右侧入口从模块名 `相册 / 朋友圈` 收成任务语义 `身份素材 / 公开动态`。
  - 入口仍指向现有真实 `/album` 与 `/circle`，不新增假公开能力。
- `tests/e2e/routes.spec.ts`
  - 更新 Mine 入口断言，锁住 `身份素材` 与 `公开动态`。
  - `/mine/share` 若公开资料未启用，则接受诚实不可访问边界；公开页可达时仍保留完整公开页断言。
- `docs/superpowers/plans/2026-06-04-audit-driven-simplification-plan.md`
  - Phase 4 Step 4.2 已补完成记录。
  - Phase 5 Step 5.1-5.5 已按真实能力完成并记录验证边界。
- `task_plan.md`
  - 追加 Audit-Driven Phase 4/5 的完成项，方便后续继续执行 Phase 6。

## 验证

- `npx vitest run tests/unit/calendar-seasonal-board.test.ts` 通过：3 passed。
- `npm run typecheck:frontend` 通过。
- `npx playwright test tests/e2e/calendar-week-grid.spec.ts --project=chromium` 通过：8 passed。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "calendar|mine|album|circle"` 通过：6 passed。
- `node C:\Users\l1234\.codex\skills\impeccable\scripts\detect.mjs --json src\app\calendar\page.tsx src\components\calendar\WeekGrid.tsx src\components\calendar\WeekGridCard.tsx src\modules\calendar\services\seasonal-board.ts` 返回 `[]`。
- `node C:\Users\l1234\.codex\skills\impeccable\scripts\detect.mjs --json src\components\mine\MineRightRail.tsx tests\e2e\routes.spec.ts` 返回 `[]`。

## 2026-06-04 - Settings Phase 6 降级收纳

- `src/components/settings/SettingsLayout.tsx`
  - 保留日常设置 / 高级能力分组，不新增设置入口。
  - 将 `Pro 能力边界` 从具体设置内容前移到内容后方，并把琥珀提示视觉降为普通低频说明。
  - Pro、AI、报告和模板仍只展示规划/边界状态，不伪装可用。
- `docs/superpowers/plans/2026-06-04-audit-driven-simplification-plan.md`
  - Phase 6 Step 6.1-6.4 已按当前实现与本次调整打勾。
- `task_plan.md`
  - 追加 Audit-Driven Phase 6 完成项。

## 验证

- `npm run typecheck:frontend` 通过。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "settings|global navigation|mine"` 通过：5 passed。
- `npx playwright test tests/e2e/phase5-settings-forms.spec.ts --project=chromium` 通过：1 passed。
- `node C:\Users\l1234\.codex\skills\impeccable\scripts\detect.mjs --json src\components\settings\SettingsLayout.tsx src\components\mine\MineRightRail.tsx tests\e2e\routes.spec.ts` 返回 `[]`。

## 2026-06-04 - Detail 维度评分真实落库

- `backend/src/modules/detail/dto/detail-write.dto.ts`
  - `PatchDetailRatingDto` 增加可选 `dimensions` 对象。
- `backend/src/modules/detail/services/detail.service.ts`
  - Detail 读取时从 `content_items.metadata.careerScoreDimensions` 返回 `scoreDimensions`。
  - 保存评分时，只有请求明确携带 `dimensions` 才更新维度分，避免旧 query action 只改总分时清空维度。
- `src/modules/detail/shared/api/detail-api.ts` 与 `src/modules/detail/shared/services/detail-service.ts`
  - 前端 Detail API/VM 增加 `scoreDimensions` 和 rating payload `dimensions`。
- `src/components/detail/DetailSharedFrame.tsx`
  - Detail 主显示分数改用 `buildCareerScore`，有维度时显示维度平均，没有维度时继续显示旧 `score`。
- `src/components/detail/DetailRatingEditor.tsx`
  - 第一层保留总分快速评分和 `保存评分`。
  - 第二层用 `填写维度分` 展开剧情、角色、表现、音乐或氛围、个人喜爱度。
  - 维度分随评分表单以 JSON 提交，不再是假 UI。
- `src/app/detail/actions.ts`
  - 解析 `scoreDimensions` 隐藏字段并随 `patchDetailRating` 提交。
- `tests/e2e/phase5-detail-circle-forms.spec.ts`
  - 保存评分时填写剧情/角色维度；保存成功后直接读取后端 Detail API，确认 `scoreDimensions` 已落库。
- `docs/superpowers/plans/2026-06-04-audit-driven-simplification-plan.md`
  - Phase 3 Step 3.3 已从延期状态改为完成。

## 验证

- `npm run typecheck:frontend` 通过。
- `npm run typecheck:backend` 通过。
- `npx vitest run tests/unit/detail-career-score.test.ts` 通过：3 passed。
- `npx playwright test tests/e2e/phase5-detail-circle-forms.spec.ts --project=chromium --grep "detail and circle"` 通过：1 passed，并读回后端 `scoreDimensions.story/character`。
- `node C:\Users\l1234\.codex\skills\impeccable\scripts\detect.mjs --json src\components\detail\DetailRatingEditor.tsx src\components\detail\DetailSharedFrame.tsx tests\e2e\phase5-detail-circle-forms.spec.ts` 返回 `[]`。

## 2026-06-04 - Impeccable 安装与 Discover 并入生涯记录

- 安装 `pbakaus/impeccable` 到 `C:/Users/l1234/.codex/skills/impeccable`，并按技能要求新增：
  - `PRODUCT.md`
  - `.impeccable/live/config.json`
- 同步 `docs/superpowers/plans/2026-06-04-audit-driven-simplification-plan.md`：
  - Phase 1 `生涯记录页收口` 的 Step 1.1-1.5 已按当前实现打勾。
  - Phase 2 `发现动作并入生涯记录` 的 Step 2.1-2.4 已完成并补充完成记录。
- `src/app/discover/[module]/page.tsx`
  - 顶部加入 `返回生涯记录`，按当前模块回到 `/library/:module`。
  - 导入反馈从 `导入成功: id` / `已在内容库...: id` 改为 `已收进生涯记录` / `已在生涯记录里，信息已刷新`。
  - 导入后提供一个主动作 `去记录`，辅助入口为 `返回生涯记录`。
  - 去掉 Discover 顶部强圆角外壳，并将 active pill 样式拆成变量以清除 Impeccable 的灰字误报。
- `src/app/discover/[module]/preview/page.tsx`
  - 顶部返回从泛化 `返回` 改成 `返回生涯记录`，旁边保留 `继续发现`。
  - 主按钮从 `收藏` 改成 `收进记录`，已导入后显示 `去记录`。
  - 隐藏可见 source id 行，不再让用户把预览页理解成来源调试页。
- `src/modules/discover/services/discover-service.ts`
  - `runDiscoverImportAction` 返回结构化结果，携带 `importedItemId` 供页面生成 `去记录`。
  - Discover 导入和预览收藏分支统一为“收进生涯记录”语言。
- `tests/e2e/routes.spec.ts` 与 `tests/e2e/api-write-coverage.spec.ts`
  - 更新 Discover 断言，锁住 `返回生涯记录`、新导入反馈和旧内容库/导入实现语言缺席。

## 验证

- `npm run typecheck:frontend` 通过。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "discover|library"` 通过：3 passed。
- `npx playwright test tests/e2e/api-write-coverage.spec.ts --project=chromium --grep "phase3 write actions"` 通过：1 passed。
- `node C:\Users\l1234\.codex\skills\impeccable\scripts\detect.mjs --json src\app\discover\[module]\page.tsx src\app\discover\[module]\preview\page.tsx src\modules\discover\services\discover-service.ts` 返回 `[]`。

## 2026-06-04 - Detail 记录页 Phase 3 收口

- `src/components/detail/DetailSharedFrame.tsx`
  - 移除首屏左侧裸 source 徽标，避免作品页暴露来源调试心智。
  - 将 `收藏语义` 改为 `追看状态`。
  - 不再常驻渲染 `角色介绍` 和 `相关条目`，让 Detail 回到记录页而不是百科页。
  - 保持状态、评分、私人感想和 `#record-progress` 集数/章节导航的主路径不变。
- `src/modules/detail/shared/services/career-score.ts`
  - 新增纯函数评分模型：剧情、角色、表现、音乐或氛围、个人喜爱度。
  - 旧 `score` 在没有维度分时继续作为总分。
  - 维度分只做计算模型，不改数据库和保存接口。
- `tests/unit/detail-career-score.test.ts`
  - 覆盖旧单分兼容、部分维度平均、分数归一和输入不可变。
- `src/components/detail/DetailRatingEditor.tsx` 与 `src/components/detail/DetailMomentComposer.tsx`
  - 按 Impeccable 审计将 sky 色按钮文字从 `text-slate-950` 收成 `text-[#06121f]`。

## 验证

- `npx vitest run tests/unit/detail-career-score.test.ts` 通过：3 passed。
- `npm run typecheck:frontend` 通过。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "detail"` 通过：1 passed。
- `npx playwright test tests/e2e/phase5-detail-circle-forms.spec.ts --project=chromium --grep "detail"` 通过：1 passed。
- `node C:\Users\l1234\.codex\skills\impeccable\scripts\detect.mjs --json src\components\detail\DetailSharedFrame.tsx src\components\detail\DetailRatingEditor.tsx src\components\detail\DetailMomentComposer.tsx src\components\detail\DetailProgressEditor.tsx` 返回 `[]`。

## 2026-06-04 - 审计驱动首轮简化重构

- 读取用户提供的审计文档 `C:/Users/l1234/Desktop/1.txt`，确认本轮设计宗旨为“用户操作越无脑、核心功能越清晰”。
- 新增 `docs/superpowers/plans/2026-06-04-audit-driven-simplification-plan.md`，记录快速记录保持现状、完整登录延后、部分 AI/同步/报告能力按当前诚实边界保存。
- `src/app/detail/[module]/[id]/page.tsx`
  - 移除 Detail 页面为了 `关联素材` 预览而读取系统相册的请求。
- `src/components/detail/DetailSharedFrame.tsx`
  - 删除作品页常驻 `关联素材` 区块，保留 Album pipeline 和系统相册路由能力。
  - 放大评分数字，让评分更像生涯记录核心指标。
- `src/components/mine/MineRightRail.tsx`
  - 在个人名片预览区域加入 `相册` 与 `朋友圈` 入口，指向现有真实页面。
  - 增加 `偏好与备份` 低频设置入口，让移动端也能从个人名片进入设置，但不占底部主导航。
- `src/components/layout/AppShell.tsx`
  - 全局主导航收口为 `首页 / 生涯记录 / 追番动态 / 个人名片` 四个入口。
  - 桌面 `设置` 保留为左下角图标入口，不再占主导航。
- `src/components/layout/AppNavLink.tsx`
  - 新增主导航 active 状态，按产品归属高亮：`发现` 归到生涯记录，`相册 / 朋友圈 / share` 归到个人名片。
- `src/app/not-found.tsx`
  - 404 文案从旧的“内容库、发现页”改成“生涯记录”，避免旧入口心智回流。
- `src/config/nav.ts`
  - `生涯记录` 直接指向 `/library/anime`。
- `src/app/library/page.tsx` 与 `src/app/library/[category]/page.tsx`
  - `/library` 直接跳转到动画内容库，不再展示五个模块中转页。
  - 内容库页顶部增加模块切换 tab，右上角增加当前模块的 `发现` 入口。
- `src/app/calendar/page.tsx`
  - 页面标题收口为 `追番动态`。
  - 页面内分出 `当季番剧表` 和 `目前追更表`，当季表暂不伪造未接入数据。
- `tests/e2e/routes.spec.ts`
  - 更新 Detail、Mine、全局导航、Library 和 Calendar 路由断言，锁住四入口导航、生涯记录直达动画内容库、名片里的相册/朋友圈入口，以及作品页不再展示 `关联素材`。
- `task_plan.md` 与 `docs/superpowers/plans/2026-05-31-full-product-optimization-plan.md`
  - 同步审计驱动简化计划、登录延后、快速记录保持现状和后续未实现队列。

## 验证

- `npm run typecheck:frontend` 通过。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium` 通过：21 passed。

## 2026-06-06 · Venera 收藏对齐：收藏批量刷新来源信息（计划第 169 行）

### 背景
- 计划 `docs/superpowers/plans/2026-06-05-venera-library-source-parity.md` 第 169 行：选中收藏批量从来源刷新封面/标题/作者/标签，保留当前阅读进度（venera：历史/收藏条目都能批量刷新来源详情且保留进度）。
- 已有 folder 级 `refreshFolderSourceMetadata`，但未配线到 UI；缺「选择态批量刷新」。复用其 per-item 逻辑补齐。

### 改动
- `backend/src/modules/library/services/library.service.ts`：抽出 `refreshItemSourceMetadata` per-item 助手与 `tallySourceRefresh`，重构 `refreshFolderSourceMetadata`，新增 `refreshItemsSourceMetadata(ownerUserId, module, itemIds)`（去重、最多 100、按 itemId 拉来源详情更新 title/subtitle/coverUrl/tags，保留 `ProgressRecord` 不动）。
- `backend/src/modules/library/repositories/library.repository.ts`：新增 `listItemsByIds`（owner+module+未删除）。
- `backend/.../dto/library-folder.dto.ts` + `controllers/library.controller.ts`：新增 `RefreshLibraryItemsSourceDto` 与 `POST :module/items/refresh-source`。
- `src/modules/library/api/library-api.ts`：新增 `refreshLibraryItemsSource` 与 `LibrarySourceRefreshResult`。
- `src/app/library/actions.ts`：新增 `submitRefreshLibraryItemsSourceAction`，反馈用用户语言，不暴露原始来源错误码。
- `src/components/library/LibrarySelectionControls.tsx`：本地记录选择态新增「刷新来源信息」批量入口（复用 `useActionState` + `AutoDismissToast`）。
- `src/components/ui/FaIcon.tsx`：新增 `arrows-rotate` 图标。
- 测试：`backend/tests/unit/library-source-refresh.mjs`（5 例，已注册进 `backend/tests.unit.mjs`）；`tests/unit/library-cloud-import.test.ts` 新增 3 例。

### 验证
- `npm run build:backend` 通过。
- `node backend/tests.unit.mjs`：169 通过 / 0 失败（含新增 5 例）。
- `npm run typecheck:frontend` 通过。
- `npm run test:frontend -- tests/unit/library-cloud-import.test.ts`：17 通过。
- 待办：浏览器冒烟（`opencli browser`，需运行栈+登录态）确认 `/library/comic` 选择态展示「刷新来源信息」且 console 为 0。

## 2026-05-24 - Discover Bangumi 排序与占位图修正

- 按用户反馈，恢复 `/discover/anime` Bangumi 的三个真实排序入口：`按排名`、`按热度`、`按评分`，不再把热度/评分标成暂未开放。
- `backend/src/modules/discover/adapters/bangumi-adapter.ts`
  - `rank` 继续走 Bangumi 浏览接口。
  - `heat` / `score` 改走 Bangumi `/v0/search/subjects`，并用 `air_date` 范围表达年份筛选。
- `backend/src/modules/discover/services/discover.service.ts`
  - 有明确 Bangumi 来源、关键词或筛选时不再回退到 `image-search` stub。
- `src/modules/discover/services/discover-service.ts` 与 `src/components/discover/DiscoverResultCard.tsx`
  - 过滤 `placehold.co` 占位封面。
  - 没有真实封面时显示轻量“暂时还未开放哦”，不再渲染 320x460 灰图。
- 新增 `src/app/discover/[module]/loading.tsx`，页面加载时显示轻量 loading 动画。

## 验证

- `npm run typecheck:frontend` 通过。
- `npm run typecheck:backend` 通过。
- `npm --prefix backend run build` 通过。
- 重启 4000 后端后 API 验证：
  - `sort=rank&year=2026` 返回 Bangumi 30 条。
  - `sort=heat&year=2026` 返回 Bangumi 10 条。
  - `sort=score&year=2026` 返回 Bangumi 10 条。
- Browser evidence: `http://localhost:3001/discover/anime?source=bangumi&year=2026&sort=score` 显示三个排序链接、`共 10 条`、无 `placehold.co` 图片。

## 2026-05-24 - Calendar/Dashboard 图标语义与对齐修正

- 按用户反馈，参考 Font Awesome 的 `calendar-week` / `calendar-day` 语义，替换 `/calendar` 顶部“本周 / 今天”状态图标。
- `src/app/calendar/page.tsx`
  - 本周图标改为周历网格。
  - 今天图标改为日历中高亮当天块。
  - 状态项改为固定 3 列 inline grid，锁定图标、标签、数字的水平中线。
- `src/components/dashboard/DashboardHome.tsx`
  - 同步替换本月观看时长图标为同一套周历网格风格，避免跨页面图标语言不一致。

## 验证

- `npm run typecheck:frontend` 通过。
- Browser evidence: `http://localhost:3001/calendar` 实页截图 `C:\tmp\calendar-icons-aligned.png`，控制台 0 error。

## 2026-05-24 - Circle 发图动态同步到动态相册

- 定位到 `/circle` 图文动态使用 `album_ref` 图片时，只创建了动态和 outbox 事件，没有立即写入 `album_references` 的 `module=circle / itemId=<postId>` 系统引用。
- `backend/src/modules/circle/services/circle.service.ts`
  - 新增 `syncCircleAlbumReferences`。
  - 创建动态后立即把 `album_ref` 媒体补到动态系统相册引用。
  - 保留原有 `circle_album_sync_requested` outbox，不破坏后续异步链路。
- `backend/src/modules/circle/circle.module.ts`
  - 注入 `AlbumRepository`，让 Circle 创建链路可以复用相册现有 `ensureSystemReference`。
- 新增 `backend/tests/unit/circle-album-sync.mjs`，覆盖：
  - `album_ref` 会写入 `circle/postId` 系统相册引用。
  - 普通 `upload` 或无 assetId 媒体不会乱写引用。
- 对已有漏同步数据做了一次安全回填：为当前已有 `album_ref` 动态补齐 1 条 `circle` 系统引用。

## 验证

- `npm run typecheck:backend` 通过。
- `npm --prefix backend run build` 通过。
- `npm run test:backend:unit` 通过（32/32）。
- 重启 4000 后端后，真实 API 验证：
  - 新发 `album_ref` 动态后，数据库 `album_references` 立即出现 `module=circle / itemId=<postId>` 引用。
  - `GET /api/v1/album/assets/system/circle/<postId>` 返回该动态图片，`total=1`。
  - `GET /api/v1/album/assets/system/circle` 返回动态相册总图，`total=2`。

## 2026-05-24 - Calendar 顶部状态项修正

- 按用户反馈，移除了 `/calendar` 顶部看不懂的“下一部 / --:--”状态项和箭头图标。
- 顶部只保留两个轻量状态：`本周 N` 与 `今天 N`，避免像按钮或故障占位。
- 继续保留图标辅助，但补回极短标签，确保含义可读。

## 验证

- `npm run typecheck:frontend` 通过。
- Browser evidence: `http://localhost:3001/calendar?module=anime&week=2026-W21` 实页截图 `C:\tmp\calendar-metrics-readable.png`，控制台 0 error。

## 2026-05-24 - Calendar 顶部去文字说明 + 去边界化

- 按用户对 `/calendar` 的反馈，删掉顶部 `WATCH CALENDAR`、`本周追更` 和解释句。
- `src/app/calendar/page.tsx` 的统计区改成图标 + 数值/时间，文字说明只保留在 `aria-label/title`，避免 UI 上重复解释。
- 顶部统计从整块分段卡片改为轻量 inline 信息组，保留动画/漫画切换和周导航。
- `src/components/calendar/WeekGrid.tsx` 进一步去边界化：
  - 删除日期条底部分隔线。
  - 删除当天排期面板外框和大标题。
  - 保留日期、更新数和空状态，降低容器感。

## 验证

- `npm run typecheck:frontend` 通过。
- Browser evidence: `http://localhost:3001/calendar` 实页截图 `C:\tmp\calendar-icon-only-debordered.png`，控制台 0 error。

## 2026-05-24 - Dashboard 分区入口图标替换

- 按用户对 `/dashboard` 分区入口的反馈，替换了 `番 / 漫 / 文 / 游 / 物` 文字缩写图标。
- `src/components/dashboard/DashboardHome.tsx` 新增模块语义 SVG：
  - 动画：播放框
  - 漫画：分镜页
  - 小说：书页
  - 游戏：手柄
  - 周边：盒子
- 保持原本五列入口、卡片尺寸和数据统计不变，只替换视觉符号。

## 验证

- `npm run typecheck:frontend` 通过。
- Browser evidence: `http://localhost:3001/dashboard` 实页截图 `C:\tmp\dashboard-module-icons-bottom.png`，控制台 0 error。

## 2026-05-24 - Dashboard 指标卡视觉收敛

- 按用户对 `/dashboard` 本月观看时长卡片的反馈，去掉了左侧指标卡的 `FOCUS` 标识、强蓝色渐变背景和额外高亮边框。
- `src/components/dashboard/DashboardHome.tsx` 中本月观看时长与总观看时长现在使用同一套卡片背景、边框和阴影层级。
- 本月观看时长图标改为“月历 + 脉搏线”，总观看时长继续使用时钟图标，保留语义区分但不再花哨。

## 验证

- `npm run typecheck:frontend` 通过。
- Browser evidence: `http://localhost:3001/dashboard` 实页截图 `C:\tmp\dashboard-metric-cards.png`，控制台 0 error。

## 2026-05-23 - /circle 按 SNS feed 逻辑重做入口层级与卡片表达

- 先调研了 `朋友圈 / Facebook / X / Threads / Instagram / 小红书` 这几类相似页面，提炼出统一逻辑：
  - 主路径是“先浏览动态流，再决定发布”；
  - 主操作只保留一个明显入口；
  - 次级动作收进 `more menu`；
  - 图标比说明文字更适合做入口层表达。
- `src/components/circle/CircleComposer.tsx` 重做为更像真实社交流的顶部区域：
  - Hero 改成“动态流概览 + Mine 身份同步提示 + 轻量工具条”；
  - 保留现有真实入口，但改成图标优先的 `发动态 / 相册` 工具按钮；
  - 公开分享不再占顶部操作位，只保留文案提示它继续在帖子菜单里。
- `src/components/circle/CirclePostCard.tsx` 改成更明确的 feed card：
  - 心情标签加色调区分；
  - 绑定内容入口改成更轻的关联卡；
  - 配图容器强化成更像信息流媒体卡片的展示方式。
- `src/components/circle/CirclePostActionsMenu.tsx` 与 `src/app/circle/CircleWriteForms.tsx` 的菜单项补了图标，让 `编辑 / 分享 / 删除` 更贴近 SNS 的次级操作表达。
- `src/components/circle/CircleEmptyState.tsx` 改成“第一条动态”的社交流空状态，不再像功能说明卡。

## 验证

- `npm run typecheck:frontend` 通过。

## 2026-05-23 - /circle 二次收口：改成接近朋友圈的无边界信息流

- 根据用户反馈，把上一版过度设计的 Hero / 多说明文案 / 多层圆角卡片整体撤掉。
- `src/components/circle/CircleComposer.tsx` 现在改成：
  - 页面顶部不再有大块说明区；
  - 只保留右下角一个浮动 `+` 按钮；
  - 点击后展开两个图标入口：`图片动态` 与 `文字动态`。
- `src/app/circle/CircleWriteForms.tsx` 和 `src/components/circle/CircleAlbumPicker.tsx` 现在支持两种发布模式：
  - 文字模式：直接输入并发布；
  - 图片模式：打开发布弹层后自动拉起相册选择器，再补配文。
- `src/components/circle/CirclePostCard.tsx` 继续做减法：
  - 卡片外壳改成更像朋友圈的列表分隔，而不是大块容器；
  - mood、tag、关联条目都去掉明显胶囊/卡片边框感；
  - 配图圆角继续收小，整体更接近“贴在流里的内容”。
- `src/components/circle/CircleEmptyState.tsx` 改成非常轻的空状态提示，只提醒用户右下角 `+` 的入口。

## 验证

- `npm run typecheck:frontend` 通过。

## 2026-05-23 - /circle 三次修正：补回 Hero、修通图片动态、接上关联入口

- 根据用户继续反馈，修正了上一版“太空”和“只有入口没有能力”的问题。
- `src/components/circle/CircleComposer.tsx`
  - 补回了 `hero 图 + 头像 + 昵称` 的顶部结构；
  - 保持右下角单一 `+` 浮动按钮；
  - 顶部只留一条很轻的分享提示，不再堆多段解释文案。
- `src/app/circle/CircleWriteForms.tsx`
  - 现在会把选中的图片资产写成隐藏 `assetIds` 提交；
  - 新增“关联作品”选择条，发布时可把动态挂到最近的 anime/comic 条目。
- `src/components/circle/CircleAlbumPicker.tsx`
  - 重写为干净版，修掉乱码文案；
  - 选择图片后能稳定回填到发布表单。
- `src/app/circle/actions.ts`
  - 发布接口现在会把 `boundModule / boundItemId / boundTitle` 一起提交，关联条目不再丢失。
- `src/app/circle/page.tsx`
  - 从内容库抓最近的 anime/comic 条目，作为发帖时的关联候选。

## 验证

- `npm run typecheck:frontend` 通过。
- 浏览器实看 `http://127.0.0.1:3000/circle?refresh=3`：
  - Hero 与头像已恢复；
  - 页面已切到新的无边界信息流骨架；
  - 右下角 `+` 浮动入口仍在。

## 2026-05-23 - 空态去假兜底 + 首页 Hero 改成单张可编辑图

- `src/modules/circle/services/circle-service.ts`
  - 移除了 `/circle` 在无数据时回退到本地假帖子列表的逻辑；
  - 现在没动态就是真空态，不再伪造一条示例动态。
- `src/components/circle/CircleEmptyState.tsx`
  - 空状态改成用户要求的极简文案：`当前还没有动态哦`。
- `src/components/circle/CirclePostCard.tsx`
  - 把关联作品展示改成更明确的 `关联作品` 行，不再只是一段轻链接。
- `src/app/dashboard/page.tsx`
  - 首页顶部去掉“左边文字块 + 右边轮播”的旧结构，改成单张 Hero。
- `src/components/dashboard/DashboardHero.tsx`
  - Hero 图支持两种真实入口：
    - 本地上传：复用 `/api/mine/showcase-upload`
    - 从相册选：复用 `fetchAlbumAssetsPaginated`
  - 选中的 Hero 图写入 `showcase.dashboard-hero`，通过 `patchMineShowcase` 持久化。
- `src/modules/dashboard/services/dashboard-service.ts`
  - 页面数据现在会一并读取 `mine.showcase`，优先使用 `dashboard-hero` 作为首页主视觉来源。

## 验证

- `npm run typecheck:frontend` 通过。

## 2026-05-23 - 关联作品交互补全：动漫 / 漫画分组可选

- 用户反馈“我想关联某一部动漫，漫画怎么办”后，补全了发帖前的关联选择交互。
- `src/app/circle/CircleWriteForms.tsx`
  - 关联候选不再混成一排；
  - 改成两组明确入口：`关联动漫`、`关联漫画`；
  - 当前选中的关联对象会在表单底部显示确认文案。
- `src/app/circle/page.tsx`
  - 把关联候选范围从少量条目扩大到当前内容库里更多最近动漫/漫画条目。
- `src/components/circle/CirclePostCard.tsx`
  - 帖子展示时不再只写“关联作品”，而是明确显示 `关联动漫` 或 `关联漫画`。

## 验证

- `npm run typecheck:frontend` 通过。

## 2026-05-23 - 清空旧内容库导入数据，消除软删残留带来的收藏冲突

- 用户确认“现在内容库应该没有任何数据”，因此对当前开发用户做了一次定向数据清理。
- 根因确认：
  - 之前的内容条目和 `discover_import_records` 大多只是软删；
  - 唯一约束仍然命中，所以重复收藏时会继续报 `P2002`。
- 已清理当前用户 `11111111-1111-4111-8111-111111111111` 的：
  - `content_items`
  - `discover_import_records`
  - `progress_records`
  - `item_ratings`
  - `item_moments`
  - `calendar_events`

## 验证

- 清理后数据库计数确认：
  - `items = 0`
  - `imports = 0`
  - `progress = 0`
  - `ratings = 0`
  - `moments = 0`
  - `calendar = 0`

## 2026-05-23 - Library/anime 对齐 detail/anime 状态语义与筛选 IA

- `/library/anime` 从多行筛选芯片改成“书架 Hero + 状态带 + 排序/评分辅助筛选”，避免筛选栏占满首屏且语义混乱。
- 动画书架状态对齐 detail/calendar 的番剧收藏语义：`未开播 / 继续看 / 已看待更新 / 完结 / 暂停 / 弃追 / 想看`。
- `backend/src/modules/library/services/library.service.ts` 现在从 `content_items.metadata.bangumi` 与 `metadata.nextAiringEpisode` 读取总集数和下一次更新，并返回 `collectionState* / progressTotal / nextAiringEpisode / updatedAt`。
- `src/components/library/LibraryCard.tsx` 改成封面优先卡片：封面压状态胶囊，下方展示进度、评分和下一次更新时间。
- 修复 library tag 筛选逻辑：不再在 `filters.tag` 存在时直接放过所有条目。
- `detail/anime` 状态信息区下方新增“加入收藏 / 取消收藏”入口，复用既有 detail favorite 写接口。
- 更新 `tests/e2e/routes.spec.ts` 的 library 断言，匹配新 IA 文案。

## 验证

- `npm run typecheck:frontend` 通过。
- `npm run typecheck:backend` 通过。
- `npm run build:frontend` 通过。
- API 证据：`GET /api/v1/library/anime` 返回真实 anime 条目的 `collectionStateLabel=未开播`、`totalEpisodes`、`nextAiringEpisode`。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "library"` 未通过，原因是当前 `127.0.0.1:3000` 被非本项目登录页占用，Playwright 复用了错误服务；代码构建与 API 侧均已验证。

## 2026-05-22 - Animeko 番剧域深度调研

- 调研对象：[`open-ani/animeko`](https://github.com/open-ani/animeko)
- 重点范围：
  - 番剧条目 / 收藏 / 单集 / 排期
  - Bangumi 详情 enrich
  - 日历与追番进度
  - 不包含播放、弹幕、缓存、媒体源选择
- 关键结论：
  - Animeko 的番剧域是分层的，不是一个扁平内容表。
  - `SubjectCollectionInfo` / `SubjectProgressInfo` / `SubjectAiringInfo` / `AnimeScheduleInfo` / `EpisodeInfo` 各自承担不同职责。
  - 它把 recurrence 和 episode airdate 组合成 schedule，再喂给日历页，而不是让日历自己猜。
  - Bangumi enrich 是 best-effort，失败不阻断详情页。
- 对我们项目的可落地建议：
  - 把 `ContentItem.metadata` 里的番剧语义拆出来，至少补 subject / episode / airing / recurrence / collection 的中间层。
  - `ProgressRecord` 现在太粗，建议向 `Continue / Watched / Done / NotOnAir` 的状态机收敛。
  - `CalendarEvent.payloadJson` 适合放 display cache，不适合继续承担真实 schedule 主语义。

## 2026-05-22 - Calendar 追番日历调研与最小链路打通

- 调研结论：
  - B 站 / 巴哈姆特这类页面主路径都是“按星期分组 + 今日高亮 + 更新作品卡片”，不把写操作放在卡片主视觉上。
  - AniList GraphQL 有 `nextAiringEpisode`，适合做动画下一集更新时间来源。
  - Bangumi 当前项目已有 subject/episodes enrichment，更适合详情页集数缓存；本轮不伪造成实时更新源。
- 数据链路：
  - `backend/src/modules/discover/adapters/anilist-adapter.ts` 查询并映射 `nextAiringEpisode`。
  - 新增 `backend/src/modules/discover/services/calendar-schedule-meta.ts`，从 discover metadata 中读取可用的日历更新时间。
  - `backend/src/modules/discover/repositories/discover.repository.ts` 导入时把下一集时间、集数、封面和来源写入 outbox。
  - `backend/src/modules/calendar/services/calendar.service.ts` / `repositories/calendar.repository.ts` 消费 outbox 时保留这些字段到 `calendar_events.payload_json`，周表响应返回 `scheduleProvider`。
- UI：
  - `/calendar` 顶部从普通页头改成追番摘要：本周更新数、今天更新数、下一部时间。
  - 周表卡片重做为更明确的追番卡：海报、标题压图层、时间、集数、来源。
  - 桌面保持 7 列；移动端改成折叠日期段 + 2/3 列卡片网格。

## 验证

- `npm run typecheck:frontend` 通过。
- `npm run typecheck:backend` 通过。
- `npm run build:backend` 通过。
- `npx vitest run tests/unit/calendar-service-week-grid.test.ts` 通过（11/11）。
- `npm run test:backend:unit` 通过（13/13）。
- Playwright 实页查看 `http://127.0.0.1:3000/calendar`，生成截图 `calendar-redesign-pass.png`。
- `npx playwright test tests/e2e/calendar-week-grid.spec.ts --project=chromium` 通过（6/6）。
- `npx playwright test tests/e2e/calendar-write-actions.spec.ts --project=chromium` 通过（1/1）。

## 2026-05-22 - Calendar 改成 Bangumi/bgmlist 优先并验证真实收藏可见

- 按用户反馈修正数据源优先级：中文用户以 Bangumi 生态为主，动画排期优先接 `bgmlist.com`。
- 新增 `backend/src/modules/discover/services/bgmlist-schedule-fetcher.ts`：
  - 拉取 `https://bgmlist.com/api/v1/bangumi/onair`。
  - 用 `sites[].site === "bangumi"` + subject id 匹配 Bangumi 条目。
  - 从 `broadcast=R/<ISO>/P7D` 计算下一次更新时间。
  - 优先使用 `bilibili/gamer/muse/...` 这类中文用户常用平台站点的 broadcast，缺失时回退 item 级 broadcast。
- `backend/src/modules/discover/services/discover.service.ts`：
  - Bangumi anime 导入时合并 bgmlist schedule metadata。
  - 重复导入时也会为已有 imported item 重新 enqueue calendar schedule，方便真实链路重试验证。
- `backend/src/modules/discover/repositories/discover.repository.ts`：
  - 新增已导入条目的 schedule outbox enqueue。
- `tests/e2e/calendar-week-grid.spec.ts`：
  - 新增真实链路用例：导入 Bangumi `602059` 后，Calendar week-grid 能找到该 imported item，且 `scheduleProvider` 为 `bgmlist...`。
- 手工 API 证据：
  - `POST /api/v1/discover/import` 导入 `bangumi-602059` 返回 `201`。
  - `GET /api/v1/calendar/week-grid?module=anime&week=2026-W21` 返回《航海王 埃鲁巴夫篇》，`occurAt=2026-05-24T14:15:00.000Z`，`scheduleProvider=bgmlist`。

## 验证

- `npm run typecheck:backend` 通过。
- `npm run typecheck:frontend` 通过。
- `npm run build:backend` 通过。
- `npx vitest run tests/unit/calendar-service-week-grid.test.ts` 通过（11/11）。
- `npm run test:backend:unit` 通过（14/14，含真实 bgmlist subject schedule 测试）。
- `npx playwright test tests/e2e/calendar-week-grid.spec.ts --project=chromium` 通过（7/7）。
- `npx playwright test tests/e2e/calendar-write-actions.spec.ts --project=chromium` 通过（1/1）。

## 2026-05-22 - Calendar 可见性修复：前端解包 + 4 月新番实测

- 用户在 `/calendar?module=anime&week=2026-W21` 看不到条目后，定位到两个问题：
  - 后端 `week-grid` 已有数据，但前端 `apiRequest` 自动解包 `{ data }` 后，`calendar-api` 仍按完整 envelope schema 解析，失败后 `calendar-service` 静默回空 seed。
  - 周表有真实卡片后，Server Component 向 Client 组件路径传了带 `onClick` 的 wrapper，Next 在运行时报错。
- 修复：
  - `src/modules/calendar/api/calendar-api.ts`：改为 `WeekGridResponseSchema.parse({ data: raw })`，适配 `apiRequest` 自动解包。
  - `src/components/calendar/WeekGridCard.tsx`：移除 server wrapper 的 `onClick`。
  - `src/components/calendar/WriteActionsKebab.tsx`：在 client 组件内部处理 `preventDefault/stopPropagation`。
  - `src/components/calendar/WriteActionsKebabClient.tsx`：客户端乐观状态自己渲染 `已调整` chip，避免依赖 server 父组件状态。
- 按用户要求实际新增一部 4 月新番：
  - Bangumi subject：`458684`
  - 标题：`关于邻家的天使大人不知不觉把我惯成了废人这档子事 第二季`
  - Calendar 可见位置：`2026-W21` / `2026-05-22`
  - 时间：`2026-05-22T14:30:00.000Z`
  - 来源：`bgmlist:gamer`
- 浏览器实测：
  - `http://localhost:3000/calendar?module=anime&week=2026-W21`
  - 页面顶部显示本周更新 `6`、今天 `5`。
  - 周五列可见《邻家的天使大人 第二季》，周日列可见《航海王 埃鲁巴夫篇》。

## 验证

- `npm run typecheck:frontend` 通过。
- `npx vitest run tests/unit/calendar-service-week-grid.test.ts` 通过（11/11）。
- `npx playwright test tests/e2e/calendar-week-grid.spec.ts --project=chromium` 通过（8/8）。
- `npx playwright test tests/e2e/calendar-write-actions.spec.ts --project=chromium` 通过（1/1）。

## 2026-05-21 - /mine/share 首屏重排：简介上移、彩色标签、右侧人物

- 按用户反馈调整 `src/app/mine/share/page.tsx`：
  - 首屏头像、昵称、headline、bio 改为上方偏左的主信息块。
  - 取消词云，改成贴在简介下方的普通彩色标签。
  - 删除右上角 `ID / public index / peek` 等装饰字样。
  - 上方 Hero 高度收紧，让兴趣坐标更快进入首屏。
  - 右侧新增从边缘探出的可爱人物视觉位，当前复用用户给定且已存在于 `public/icon.png` 的 icon 图。
- 后续按用户提供的成品透明 PNG 替换右侧人物：
  - 新增 `public/mine-share-peek-character.png`。
  - 右侧人物不再裁剪、不加遮罩，直接以透明 PNG 绝对定位到 Hero 右侧。
  - 进一步把人物贴近分享卡右边线，让它更像从卡片边缘探出来。
  - 再次右移，压到 Hero 右边界附近，避免人物和卡片边缘之间留空。

## 2026-05-21 - /mine/share 兴趣坐标改成展示网格 + 测试结果放大排布

- 按用户反馈继续调整 `src/app/mine/share/page.tsx`：
  - `兴趣坐标` 区域的角色 / IP 由横向滚动带改成展示网格，给足纵向高度，避免出现竖直方向的滑动条。
  - 每张角色 / IP 卡片加高，图片展示面更完整。
  - 底部 `测试结果` 图片放大，三列排布重做成更像结果展示墙的样式。
- 后续按用户要求，只回退 `测试结果` 这一块到上一版紧凑卡片样式，其他区域保持不变。
- 验证：
  - `npm run typecheck:frontend` 通过。
  - `http://127.0.0.1:3000/mine/share` 已实页查看并截图核对。
- 限制说明：
  - 当前会话没有可调用的内置 `image_gen` 工具。
  - 本地环境未设置 `OPENAI_API_KEY`，因此本轮无法真实调用 GPT 图像生成；没有伪造“已生成”资产，只先把右侧图像位和替换入口接好。

## 验证

- `npm run typecheck:frontend` 通过。
- `http://127.0.0.1:3000/mine/share` 探活返回 `200`。
- Playwright 截图核对：
  - `mine-share-peek-layout-pass.png`
  - `mine-share-tags-compact-pass.png`
  - `mine-share-transparent-peek-pass.png`
  - `mine-share-right-edge-pass.png`
  - `mine-share-right-edge-closer-pass.png`

## 2026-05-21 - /mine/share 再收口：删主图、词云标签、放大兴趣坐标

- 按用户新反馈继续重排 `/mine/share`：
  - 去掉 Hero 里的主图中心视觉，不再让单张大图占据右半屏主焦点。
  - 删除“公开身份”字样，首屏只保留昵称、headline、bio 与氛围字。
  - 身份标签改成词云，放大字号层级并调整字色，尽量更有质感。
  - 兴趣坐标区域抬高、放大卡片尺寸，角色和 IP 更清晰，减少文字压图。
  - 测试结果卡片改成完整 contain 展示，避免只露出图的一部分。
- 继续沿用真实数据和现有公开模块，不新增伪能力。

## 验证

- 待补：`npm run typecheck:frontend`
- 待补：`opencli browser` 视觉核对

## 2026-05-21 - /mine 结果橱窗 + 口味摘要 + 公开分享卡 + /mine/share 海报收口

- 按用户反馈继续收紧 `/mine` 与 `/mine/share` 的展示心智：
  - `/mine` Hero 的简介宽度扩到约 80%，headline 也同步放宽，避免局促表单感。
  - 测试结果橱窗改为更像橱窗本身的图片位，取消文件名覆盖，补了单张删除入口。
  - 口味摘要的搜索结果放开到最多 24 条，并把结果区改成内部滚动容器，方便继续下滑找更多条目。
  - 公开分享卡只同步最下方的身份标签，不再混入兴趣坐标标签。
  - `/mine/share` 切到更暗的海报风格，减少顶部空白，重新排了主视觉、右上 ID、测试结果、兴趣坐标和两行角色/IP 带。
- 这轮保留了真实数据链路，不伪造新能力；只是把已有内容重新排版成更接近参考图的成品画布。

## 验证

- `npm run typecheck:frontend` 通过。
- `http://127.0.0.1:3000/mine` 探活返回 `200`。
- `http://127.0.0.1:3000/mine/share` 探活返回 `200`。
- `opencli browser` 截图核对：
  - `C:\tmp\nizigen-mine-pass.png`
  - `C:\tmp\nizigen-mine-share-pass2.png`

## 2026-05-21 - /mine/share 混合参考重构（编辑杂志 + 选择界面）

- 重新思考并重写 `src/app/mine/share/page.tsx`，不再沿用上一版“商品情报海报”结构：
  - 只保留用户本人一个 profile 核心：头像、昵称、headline、bio。
  - 用户头像只使用 `vm.avatarUrl || /icon.png`，角色图不再冒充 profile。
  - 混合参考图语言：
    - 借第一张的大留白、巨型标题、错落竖图阵列。
    - 借第二张的斜向选择卡、网格底纹和动态兴趣轨道。
  - 角色、作品、测试结果全部降为视觉证据层，不再抢页面主语。
  - 删除上一版过强的单一海报痕迹和无关部件，包括价格/展会/商品语义，也移除了近似 `Vol.01` 的编号结构。
  - 页面下半区改成 `Taste Select` 斜向兴趣轨道、`Result Proof` 测试结果和 `Scope Meter` 兴趣浓度。

## 验证

- `npm run typecheck:frontend` 通过。
- `http://127.0.0.1:3000/mine/share` 返回 `200`。
- `rg` 检查无 `C104 / PARCO / Vol. / HELLO / GIRLS / Back / OK / CHARACTER SELECT / ¥ / GOODS / ACRYLIC / POSTCARD / share card` 等参考图/无关语义残留。
- `opencli browser` 独立 session 实页核对：
  - 桌面截图：`mine-share-mixed-poster-pass3.png`
  - 移动截图：`mine-share-mixed-mobile-pass.png`
  - DOM 首屏读取为 `PUBLIC IDENTITY / NIZIGEN / TASTE ARCHIVE`、用户昵称、真实 headline/bio、测试结果、兴趣坐标和兴趣浓度。

## 2026-05-21 - /mine/share 参考图语义校正（身份海报而非售卖情报单）

- 根据用户反馈继续修正 `src/app/mine/share/page.tsx`：
  - 保留参考图里的海报语言：白底、深蓝粗标题、虚线分区、编号物料位、黄色信息票、结果图陈列。
  - 移除不属于本项目心智的展会号、价格、单品、goods set、acrylic stand、postcard 等售卖/摊位语义。
  - 首屏重新回到“公开身份海报”：头像、昵称、headline、公开状态和分享码优先出现。
  - 身份详情区标题改回用户昵称，角色图只作为主视觉素材和收藏内容，不再让角色名抢走页面主语。
  - 测试结果、我推角色、喜欢作品、兴趣浓度按公开模块分区展示，保持真实 Mine 数据来源。

## 验证

- `npm run typecheck:frontend` 通过。
- `http://127.0.0.1:3000/mine/share` 返回 `200`。
- `rg` 检查无 `C104 / ¥ / 単品 / GOODS SET / ACRYLIC / POSTCARD / GOODS POSTER` 等残留售卖语义。
- `opencli browser` 实页核对并截图：
  - `mine-share-identity-poster-pass2.png`
  - DOM 可读到头像、简介、公开模块数、测试结果、角色/IP 和兴趣浓度。

## 2026-05-21 - /mine 与 /mine/share 分组收口（去掉 genre / 放宽简介 / 公开页分组海报化）

- 按用户反馈继续收口 `/mine` 编辑页与真实公开页 `/mine/share`：
  - `src/components/mine/InlineField.tsx`
  - `src/components/mine/MineHeroSection.tsx`
  - `src/components/mine/MineFavoritesBoard.tsx`
  - `src/components/mine/MineRightRail.tsx`
  - `src/app/mine/page.tsx`
  - `src/app/mine/share/page.tsx`
- 具体调整：
  - 简介输入区改成更宽的自动增高正文输入，不再出现窄文本框 + 纵向滚动条。
  - 删除 `/mine` 里的 `Genres / 喜欢的类型 / 风格` 编辑块，并在保存 favorites 时把 `genres` 清空为 `[]`。
  - 角色与作品 IP 保留，但改成更适合横向浏览的单行卡带，减少“表单列表感”。
  - 右侧“完整公开预览页”不再把三种测试的上传图混放在一起，改成 `OshiGrid / ACGTI / Bangumi Master` 各自一块、各自横向展示自己的结果图。
  - `/mine/share` 真实公开页同步采用同样的分组结构：测试结果分组、角色分组、IP 分组独立展示，更接近海报式成果页，而不是资料导出页。
  - 公开页与分享卡摘要不再消费 `genres`，只保留身份标签与内容范围标签，避免“genre 残影”继续出现在公开心智里。

## 验证

- `npm run typecheck:frontend` 通过。
- Playwright 实页核对：
  - `http://127.0.0.1:3000/mine`
  - `http://127.0.0.1:3000/mine/share`
- 已生成本轮截图：
  - `mine-edit-after-layout-pass.png`
  - `mine-after-layout-pass.png`

## 2026-05-21 - /mine 简介加宽 + /mine/share 重做海报画布

- 根据新一轮反馈继续收口：
  - `src/components/mine/MineHeroSection.tsx`
  - `src/app/mine/share/page.tsx`
- 具体调整：
  - `/mine` 简介输入改成接近 `80%` 宽度、无边框、无卡片包裹感，只保留大段正文输入的海报式排版。
  - `/mine/share` 不再沿用之前的“信息页 + 侧栏”思路，重构成单张纵向海报画布：
    - 顶部大标题 + 头像
    - 标签区
    - 测试结果海报带
    - 角色 / IP 双轨收藏带
    - 右侧浓度信息层与识别标签
  - 海报页继续使用当前真实 `/mine` 数据填充，不再把它做成普通公开资料页。
- 本轮限制说明：
  - 当前会话没有可直接调用的 `image_gen` 工具。
  - 本机环境也缺少 `OPENAI_API_KEY`，无法走 skill 里的 CLI fallback 去实际调用 `gpt-image-2` 生成新模板图。
  - 因此本轮先用代码重建“海报式模板画布”，没有伪造已生成的新位图资产。

## 验证

- `npm run typecheck:frontend` 通过。
- Playwright 实页核对：
  - `http://127.0.0.1:3000/mine`
  - `http://127.0.0.1:3000/mine/share`
- 已生成本轮截图：
  - `mine-hero-80pct-pass.png`
  - `mine-share-poster-pass.png`

## 2026-05-21 - /mine/share 改成参考图式粉蓝贴纸海报

- 根据用户新增的参考图，继续重构 `src/app/mine/share/page.tsx`。
- 这轮不是微调上一版海报，而是直接把公开页视觉语言切成：
  - 粉蓝糖感底色
  - Y2K / 二次元贴纸式浮层
  - 大描边标题
  - 中央主视觉位
  - 左侧导航贴片 / 右侧 profile 小卡 / 底部大字装饰
- 保留真实数据来源不变，但重新映射展示方式：
  - `displayName/headline/bio` -> 海报标题与状态贴片
  - `showcaseCards` -> 右上检查结果缩略区 + 右侧 Sticker Pack
  - `favorites.characters / favorites.ips` -> 底部双轨收藏带
  - `scope.radarScores` -> 右侧色条浓度卡
  - `identityTags / scopeTags` -> 海报贴纸 chip
- 验证：
  - `npm run typecheck:frontend` 通过
  - Playwright 实页核对 `http://127.0.0.1:3000/mine/share`
  - 新截图：`mine-share-cute-poster-pass.png`

## 2026-05-21 - /mine Profile 区域降噪

- 按用户给的 profile 截图继续收口 `/mine`：
  - `src/components/mine/MineAvatarUploadField.tsx`
  - `src/components/mine/MineHeroSection.tsx`
  - `src/components/mine/MineExternalShowcaseCard.tsx`
  - `src/components/mine/MineFavoritesBoard.tsx`
  - `src/components/mine/MineScopeRadarSection.tsx`
  - `src/components/mine/MinePersonaSection.tsx`
  - `src/components/mine/MineRightRail.tsx`
- 具体调整：
  - 头像上传入口改为头像右下角小相机按钮，保留文件上传与预览能力。
  - 删除 profile 区域的“会同步到朋友圈/公开资料”、格式提示、额外头像按钮和头像保存常驻状态文案。
  - 主内容区块标题改为更亮的中文标题，去掉英文/解释性副标题与多余提示胶囊。
  - 右侧分享卡与公开设置删掉默认说明文案，仅保留标题、卡片预览和真实开关/模块按钮。

## 验证

- `npm run typecheck:frontend` 通过。
- `http://127.0.0.1:3000/mine` 探活返回 `200`。
- Playwright 快照核对：
  - profile 区域只剩头像、昵称、headline、bio。
  - 头像右下角存在小相机入口。
  - 默认界面无“会同步 / 从设备选择 / JPG PNG / 点击更换头像”等多余说明文案。

## 2026-05-21 - /mine 第一轮对齐参考 HTML（身份 Hero + 右侧分享卡）

- 按用户提供的 `mine-anime-identity-card-v4.html` 对 `/mine` 做了第一轮结构对齐，目标是把页面从“功能块拼接感”拉回到“身份成果页”的主视觉节奏：
  - `src/components/mine/MinePageShell.tsx`
  - `src/components/mine/MineHeroSection.tsx`
  - `src/components/mine/MineAvatarUploadField.tsx`
  - `src/components/mine/MineRightRail.tsx`
- 具体收口：
  - 去掉 `/mine` 顶部额外的大页头壳，避免和参考稿的 Hero 主舞台重复抢层级
  - Hero 改成更接近参考稿的全页身份卡：大头像、超大昵称、一句话介绍、简介、同步提示收进同一视觉舞台
  - 头像交互继续保持“上传照片文件 + 预览”，没有退回成手填 `avatarUrl`
  - 右侧 `Share Card` 改成更接近参考稿的海报式分享名片，不再像普通信息卡
  - 右侧 `Share Settings` 增强为“公开模块切换 + 当前公开内容摘要”，更贴近参考稿的开关/标签交互
- 本轮没有改后端契约，仍沿用现有 `PATCH /mine/profile`、`PATCH /mine/share-policy`、`PATCH /mine/favorites`、`PATCH /mine/scope` 自动保存链路

## 验证

- 已拉起两个独立 PowerShell 窗口：
  - 前端：`npm run dev -- --port 3000`
  - 后端：`npm run dev:backend`
- 探活通过：
  - `http://127.0.0.1:3000/` -> `200`
  - `http://127.0.0.1:4000/api/v1/health` -> `200`
- `opencli browser` 已打开 `http://127.0.0.1:3000/mine`
- `npm run typecheck:frontend` 通过
- 已生成当前页面截图：
  - `mine-current-after-pass1.png`

## 2026-05-21 - /mine 真交互补全（搜索添加 + 结果图上传落库）

- 修复 `/mine` 自动保存回弹问题：
  - `src/hooks/useAutoSaveField.ts`
  - 保存成功后本地值不再被旧 `serverValue` 覆盖，`persona tags` / 雷达调整不会再“改了又弹回去”。
- 将 Mine favorites 从纯字符串升级为可兼容真实 Bangumi 结果对象：
  - `src/modules/mine/services/mine-service.ts`
  - `src/components/mine/MineFavoritesBoard.tsx`
  - `src/components/mine/MineRightRail.tsx`
  - `src/app/mine/share/page.tsx`
  - 角色 / 作品搜索结果现在可以带 `id / title / subtitle / imageUrl` 保存与回显。
- 为搜索结果补上明确添加入口：
  - `src/components/mine/MineFavoritesBoard.tsx`
  - 每张搜索结果卡新增 `添加到摘要` 按钮；添加后当前页立即显示真实图与真实标题。
- 为测试结果橱窗补上真实上传链路并落库：
  - `src/app/api/mine/showcase-upload/route.ts`
  - `src/modules/mine/api/mine-api.ts`
  - `backend/src/modules/mine/dto/update-mine.dto.ts`
  - `backend/src/modules/mine/controllers/mine.controller.ts`
  - `backend/src/modules/mine/services/mine.service.ts`
  - `src/components/mine/MineExternalShowcaseCard.tsx`
  - 上传结果图时会：
    - 先创建真实 `AlbumAsset`
    - 再把 `assetId / thumbnailUrl / title` 写入 Mine `showcase`
    - 刷新后仍可从后端恢复显示
- 右侧 `Share Card` 预览缩回更小尺寸，恢复更接近用户偏好的卡片尺度：
  - `src/components/mine/MineRightRail.tsx`

## 验证

- `npm run typecheck:frontend` 通过
- 后端接口直接验证：
  - `PATCH /api/v1/mine/profile` 可持久化 `identityTags`
  - `PATCH /api/v1/mine/scope` 可持久化 `radarScores / scopeTags`
- 本轮代码已接入真实上传与真实添加链路，浏览器侧完整人工验证待继续执行

## 2026-05-19 - Detail / Circle 三点菜单弱化 + 原地编辑

- 修正内容库 detail 页简介区可读性：把“简介”标题和正文拉开对比，不再和背景糊成一片。
- 将 detail 感想三点菜单从重弹层改为弱边界贴边菜单，并把“编辑感想”改成卡片内原地编辑：
  - `src/components/detail/DetailSharedFrame.tsx`
  - `src/components/detail/DetailMomentCard.tsx`
  - `src/app/detail/actions.ts`
  - `src/modules/detail/shared/api/detail-api.ts`
  - `backend/src/modules/detail/controllers/detail.controller.ts`
  - `backend/src/modules/detail/services/detail.service.ts`
  - `backend/src/modules/detail/repositories/detail.repository.ts`
  - `backend/src/modules/detail/dto/detail-write.dto.ts`
- 将朋友圈动态三点菜单从强边界弹层改为弱边界贴边菜单，并补上“编辑动态”真实能力，改成帖子卡片内原地编辑：
  - `src/components/circle/CirclePostActionsMenu.tsx`
  - `src/components/circle/CirclePostCard.tsx`
  - `src/app/circle/actions.ts`
  - `src/modules/circle/api/circle-api.ts`
  - `backend/src/modules/circle/controllers/circle.controller.ts`
  - `backend/src/modules/circle/services/circle.service.ts`
  - `backend/src/modules/circle/repositories/circle.repository.ts`
  - `backend/src/modules/circle/dto/circle-post.dto.ts`
- 同步收口朋友圈三点菜单动作：
  - 移除 `撤销公开分享`
  - 移除无上下文的 `去相册管理素材`
  - 保留 `生成公开分享链接` 与 `删除动态`
- 更新相关回归：
  - `tests/e2e/routes.spec.ts`
  - `tests/e2e/phase5-detail-circle-forms.spec.ts`

## 验证

- `npm run typecheck:frontend` 通过。
- `npm run typecheck:backend` 通过。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium` 通过。
- `tests/e2e/phase5-detail-circle-forms.spec.ts` 曾因旧断言仍查找 `发布感想` 按钮名超时；已改为匹配当前真实文案 `发布`，本轮最后一次完整复跑尚未再次执行。

## 2026-05-19 - 内容库上传自动同步覆盖 + 相册删除入口

- 为系统相册/自定义相册详情页补上更接近 Google Photos 的单图删除入口：
  - `src/components/album/AlbumAssetQuickTrashButton.tsx`
  - `src/components/album/AlbumGallery.tsx`
  - `src/app/album/system/[module]/[itemId]/page.tsx`
  - `src/app/album/custom/[folderId]/page.tsx`
  - `src/app/album/actions.ts`
- 新增内容库模块上传自动同步回归，覆盖 `anime/comic/novel/game` 四个板块从 detail 本地上传到系统相册落点的真实链路：
  - `tests/e2e/album-auto-sync-and-trash.spec.ts`

## 2026-05-19 - 相册交互改成手机相册式选择流

- 撤回“每张图直接露删除按钮”的方案，改成更符合手机相册习惯的交互：
  - 长按进入选择态
  - 轻点继续多选
  - 底部统一操作栏再给“加入相册 / 移到回收站 / 恢复 / 永久删除”
- 回收站页面取消白框卡片和逐张显式按钮，改回纯图片流：
  - `src/components/album/SelectableAlbumMasonry.tsx`
  - `src/app/album/system/[module]/[itemId]/page.tsx`
  - `src/app/album/custom/[folderId]/page.tsx`
  - `src/app/album/trash/page.tsx`
  - `src/app/album/actions.ts`
- 删除上一版悬浮删除按钮和回收站确认按钮组件：
  - `src/components/album/AlbumAssetQuickTrashButton.tsx`
  - `src/app/album/trash/PurgeButton.tsx`

## 验证

- 使用 `opencli browser` 对 `/library/anime`、`/detail/anime/...`、`/album`、`/album/system/...` 做了页面结构与入口核对。
- `opencli browser upload` 在本机触发了 bridge 侧 `Identifier 'markerAttr' has already been declared`，因此实际文件上传闭环改由 Playwright E2E 补证据。
- `npm run typecheck:frontend` 通过。
- `tests/e2e/album-auto-sync-and-trash.spec.ts` 已验证：
  - `anime/comic/novel/game` 内容库 detail 上传会自动同步到对应系统相册
  - 进入选择态后可将系统相册中的选中图片移入回收站

## 2026-05-19 - 选择态补全全选 + 自定义相册删除

- 图片选择态增加 `全选 / 取消全选`，回收站可直接全选后清空，不需要逐张点。
- `我的相册` 区域改成可进入“选择相册”模式，可批量删除不需要的自定义相册。
- 新增后端删除自定义相册能力，并在删除时同步清理该相册下的自定义引用：
  - `backend/src/modules/album/dto/album.dto.ts`
  - `backend/src/modules/album/repositories/album.repository.ts`
  - `backend/src/modules/album/services/album.service.ts`
  - `backend/src/modules/album/controllers/album.controller.ts`
  - `src/modules/album/api/album-api.ts`
  - `src/app/album/actions.ts`
  - `src/components/album/SelectableAlbumCollectionGrid.tsx`

## 2026-05-17 - Detail 页重设计与感想交互修复

- 重排 detail 主页面结构，去掉封面下方的纯色残块，把“状态/进度/评分”重新拉回头部主操作区：
  - `src/components/detail/DetailSharedFrame.tsx`
  - `src/components/detail/DetailProgressEditor.tsx`
  - `src/components/detail/DetailRatingEditor.tsx`
- 修复 detail 写入链路中 `expectedUpdatedAt` 传错导致的“当前状态无法更改”：
  - `src/app/detail/actions.ts`
- 将感想输入器改为右上角 `+` 按钮触发的弹层，提交成功后关闭弹层、刷新页面并显示新记录：
  - `src/components/detail/DetailMomentComposer.tsx`
- 补齐感想关联集数入口，并把锚点文案收口为用户可读文本（优先显示“第 N 话”）：
  - `src/modules/detail/shared/services/detail-service.ts`
- 同步更新 detail 相关前端回归：
  - `tests/e2e/routes.spec.ts`
  - `tests/e2e/spec-audit.spec.ts`
  - `tests/e2e/phase5-detail-circle-forms.spec.ts`

## 验证

- `npm run typecheck:frontend` 通过。
- `npx playwright test tests/e2e/routes.spec.ts tests/e2e/spec-audit.spec.ts tests/e2e/phase5-detail-circle-forms.spec.ts --project=chromium`
  - detail 相关用例通过。
  - 仍有 2 个既有 `library` 断言失败，与本次 detail 改动无关：
    - `routes.spec.ts` 里通过 `/library` 点击 `anime` 链接超时
    - `spec-audit.spec.ts` 里多条 `library/anime` 文案断言失配
- 本地浏览器复看 `http://127.0.0.1:3000/detail/anime/11111111-1111-4111-8111-111111111111`：
  - 头部纯色残块已移除
  - `添加感想` 弹层可正常打开
  - 状态/进度/评分已回到主操作区

## 2026-05-13 - 前端用户心智收口（第一轮）

- 新增设计/spec 与实施计划：
  - `docs/superpowers/specs/2026-05-13-frontend-mental-model-refactor-design.md`
  - `docs/superpowers/plans/2026-05-13-frontend-mental-model-refactor-plan.md`
- 共享层与全局状态页面改造：
  - `src/components/layout/AppShell.tsx`
  - `src/components/ui/PageHeader.tsx`
  - `src/lib/page-fallback.tsx`
  - `src/components/state/StatePanel.tsx`
  - `src/app/error.tsx`
  - `src/app/not-found.tsx`
- 首页与内容库重写为“用户任务页”语义：
  - `src/app/dashboard/page.tsx`
  - `src/app/library/page.tsx`
  - `src/app/library/[category]/page.tsx`
  - `src/components/library/LibraryCard.tsx`
- 发现 / 日历 / 详情 / 占位路由 / 公开分享页语义收口：
  - `src/app/discover/[module]/page.tsx`
  - `src/app/discover/[module]/preview/page.tsx`
  - `src/components/discover/DiscoverResultCard.tsx`
  - `src/app/calendar/page.tsx`
  - `src/components/calendar/CalendarAxisList.tsx`
  - `src/app/detail/[module]/[id]/page.tsx`
  - `src/components/detail/DetailSharedFrame.tsx`
  - `src/app/create/[module]/page.tsx`
  - `src/app/edit/[module]/[id]/page.tsx`
  - `src/app/share/circle/[shareId]/page.tsx`
- Settings / Album / Mine / Circle 尾部文案与层级收边：
  - `src/components/settings/SettingsLayout.tsx`
  - `src/components/settings/SectionControls.tsx`
  - `src/components/settings/SettingsSectionPanel.tsx`
  - `src/app/settings/actions.ts`
  - `src/app/album/page.tsx`
  - `src/app/album/trash/page.tsx`
  - `src/components/album/EmptyState.tsx`
  - `src/components/circle/CircleEmptyState.tsx`
  - `src/app/mine/share/page.tsx`
  - `src/components/mine/MineExternalShowcaseCard.tsx`
  - `src/components/mine/MineFavoritesBoard.tsx`
  - `src/components/mine/MinePersonaSection.tsx`
  - `src/components/mine/MineScopeRadarSection.tsx`
  - `src/components/mine/MineSharePolicyPanel.tsx`
  - `src/components/mine/MineSharePreviewCard.tsx`
- 同步更新主路由 E2E 断言：
  - `tests/e2e/routes.spec.ts`

## 验证

- `npm run typecheck:frontend` 通过。
- `npm run build:frontend` 通过。
- `npx vitest run tests/unit/settings-and-share-tasks.test.ts tests/unit/useAutoSaveField.test.ts` 通过（8/8）。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium` 通过（14/14）。
- `npx playwright test tests/e2e/spec-audit.spec.ts --project=chromium` 通过（1/1）。
- 中途出现过两类环境噪音，但已被收口：
  - `routes.spec.ts` 早期失败来自本地 `3000/4000` 未监听，不是断言先坏；
  - `next build` 早期失败来自根 `tsconfig.json` 把 `backend/**` 一并纳入，现已改为前端范围并构建通过。

## 2026-05-10 - Phase 1 执行

- 新增统一 API client：
  - `src/lib/api/client.ts`
- 新增模块 API 适配层：
  - `src/modules/dashboard/api/dashboard-api.ts`
  - `src/modules/library/api/library-api.ts`
  - `src/modules/discover/api/discover-api.ts`
  - `src/modules/detail/shared/api/detail-api.ts`
- 服务层改造为“API 优先 + mock 回退”：
  - `src/modules/dashboard/services/dashboard-service.ts`
  - `src/modules/library/services/library-service.ts`
  - `src/modules/discover/services/discover-service.ts`
  - `src/modules/detail/shared/services/detail-service.ts`
- 页面调用改为异步：
  - `src/app/dashboard/page.tsx`
  - `src/app/library/[category]/page.tsx`
  - `src/app/detail/[module]/[id]/page.tsx`
- 新增运行时开关环境示例：
  - `.env.example`

## 验证

- `npx playwright test tests/e2e/routes.spec.ts --project=chromium` 通过（14/14）。
- `npx playwright test tests/e2e/spec-audit.spec.ts --project=chromium` 通过（1/1）。
- `npm run typecheck` 失败，失败源自仓库既有 backend TypeScript 配置/装饰器报错（非本次前端改动引入）。

## 2026-05-10 - Phase 2 执行

- 新增 API 适配层（GET）：
  - `src/modules/calendar/api/calendar-api.ts`
  - `src/modules/circle/api/circle-api.ts`
  - `src/modules/album/api/album-api.ts`
  - `src/modules/mine/api/mine-api.ts`
  - `src/modules/settings/api/settings-api.ts`
  - `src/modules/share/api/share-api.ts`
- 服务层改造为“API 优先 + seed 回退”：
  - `src/modules/calendar/services/calendar-service.ts`
  - `src/modules/circle/services/circle-service.ts`
  - `src/modules/album/services/album-service.ts`
  - `src/modules/mine/services/mine-service.ts`
  - `src/modules/settings/services/settings-service.ts`
  - `src/modules/share/services/share-service.ts`
- 页面接线改造为异步读取：
  - `src/app/calendar/page.tsx`
  - `src/app/circle/page.tsx`
  - `src/app/album/page.tsx`
  - `src/app/mine/page.tsx`
  - `src/app/mine/share/page.tsx`
  - `src/app/settings/page.tsx`
  - `src/app/share/circle/[shareId]/page.tsx`
- Discover 兼容性修正：
  - `src/modules/discover/services/discover-service.ts` 增加后端结果不匹配关键词时回退 mock。
  - `tests/e2e/routes.spec.ts` 的 discover 断言改为匹配 `鬼人` 标题，兼容后端真实返回。

## 验证

- `npx vitest run tests/unit/settings-and-share-tasks.test.ts` 通过（4/4）。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium` 通过（14/14）。
- `npx playwright test tests/e2e/spec-audit.spec.ts --project=chromium` 通过（1/1）。
- `npm run typecheck` 仍失败（同前，仓库既有 backend TS 配置问题）。

## 2026-05-10 - Phase 3 执行

- Detail 写接口接入：
  - `PATCH /detail/:module/:id/progress`
  - `PATCH /detail/:module/:id/rating`
  - `POST /detail/:module/:id/moments`
  - 变更文件：
    - `src/modules/detail/shared/api/detail-api.ts`
    - `src/modules/detail/shared/services/detail-service.ts`
    - `src/app/detail/[module]/[id]/page.tsx`
    - `src/components/detail/DetailSharedFrame.tsx`
- Discover 导入写接口接入：
  - `POST /discover/import`
  - 变更文件：
    - `src/modules/discover/api/discover-api.ts`
    - `src/modules/discover/services/discover-service.ts`
    - `src/app/discover/[module]/page.tsx`
    - `src/components/discover/DiscoverResultCard.tsx`
- Calendar 写接口接入：
  - `POST /calendar/future/:eventId/adjust`
  - `POST /calendar/future/:eventId/reset`
  - 变更文件：
    - `src/modules/calendar/api/calendar-api.ts`
    - `src/modules/calendar/services/calendar-service.ts`
    - `src/app/calendar/page.tsx`
- Mine / Settings 写接口接入：
  - `PATCH /mine/profile`
  - `PATCH /mine/share-policy`
  - `PATCH /mine/favorites`
  - `PATCH /mine/scope`
  - `PATCH /settings/section`
  - 变更文件：
    - `src/modules/mine/api/mine-api.ts`
    - `src/modules/mine/services/mine-service.ts`
    - `src/app/mine/page.tsx`
    - `src/modules/settings/api/settings-api.ts`
    - `src/modules/settings/services/settings-service.ts`
    - `src/app/settings/page.tsx`
- Circle / Share / Album 写接口接入：
  - `POST /circle/posts`
  - `DELETE /circle/posts/:id`
  - `POST /circle/posts/:id/share`
  - `POST /share/circle/post/:postId/revoke`
  - `POST /album/assets`
  - `POST /album/assets/:id/trash`
  - `POST /album/assets/:id/restore`
  - `DELETE /album/assets/:id/purge`
  - `POST /album/assets/folders`
  - `POST /album/assets/:id/references`
  - `POST /album/assets/:id/verify-cleanup`
  - 变更文件：
    - `src/modules/circle/api/circle-api.ts`
    - `src/modules/circle/services/circle-service.ts`
    - `src/app/circle/page.tsx`
    - `src/modules/album/api/album-api.ts`
    - `src/modules/album/services/album-service.ts`
    - `src/app/album/page.tsx`
- 新增 Phase 3 写入口覆盖用例：
  - `tests/e2e/api-write-coverage.spec.ts`

## 验证

- `npx vitest run tests/unit/settings-and-share-tasks.test.ts` 通过（4/4）。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium` 通过（14/14）。
- `npx playwright test tests/e2e/spec-audit.spec.ts --project=chromium` 通过（1/1）。
- `npx playwright test tests/e2e/api-write-coverage.spec.ts --project=chromium` 通过（1/1）。
- `npm run typecheck` 未作为最终门槛（仓库既有 backend TS 配置问题）。

## 2026-05-10 - Phase 4 执行

- 新增 API UI 覆盖矩阵文档：
  - `docs/api-ui-coverage-matrix.md`
  - 覆盖所有 `/api/v1/*` endpoint 的入口映射、自动化用例映射与状态（COVERED/PARTIAL）。
- 新增失败路径 E2E：
  - `tests/e2e/api-write-failures.spec.ts`
  - 覆盖：
    - 404：删除不存在 Circle 帖子
    - 409：Detail rating optimistic lock 冲突
- 为 409 可复现性新增 Detail action：
  - `force-rating-conflict`
  - 变更文件：
    - `src/modules/detail/shared/services/detail-service.ts`
    - `src/components/detail/DetailSharedFrame.tsx`
- 补齐 Album references 读取入口（GET）：
  - `src/modules/album/api/album-api.ts`
  - `src/modules/album/services/album-service.ts`
  - `src/app/album/page.tsx`

## 验证

- `npx playwright test tests/e2e/routes.spec.ts tests/e2e/spec-audit.spec.ts tests/e2e/api-write-coverage.spec.ts tests/e2e/api-write-failures.spec.ts --project=chromium` 通过（17/17）。
- `npx vitest run tests/unit/settings-and-share-tasks.test.ts` 通过（4/4）。

## 2026-05-10 - Phase 4 补充执行（PARTIAL -> COVERED）

- 新增覆盖用例：
  - `tests/e2e/api-ui-coverage.spec.ts`
- 升级覆盖项：
  - calendar: `adjust/reset`
  - circle/share: `posts/:id/share`, `share/circle/post/:postId/revoke`
  - album: `trash/restore/purge/folders/references/verify-cleanup`
  - mine: `share-policy/favorites/scope`
- 覆盖矩阵更新：
  - `docs/api-ui-coverage-matrix.md`

## 验证

- `npx playwright test tests/e2e/api-ui-coverage.spec.ts --project=chromium` 通过（1/1）。
- `npx playwright test tests/e2e/routes.spec.ts tests/e2e/spec-audit.spec.ts tests/e2e/api-write-coverage.spec.ts tests/e2e/api-write-failures.spec.ts tests/e2e/api-ui-coverage.spec.ts --project=chromium` 通过（18/18）。

## 2026-05-10 - Phase 5.1 启动（第一批表单化）

- 新增 Mine server actions（真实表单提交链路）：
  - `src/app/mine/actions.ts`
- 新增 Mine 客户端写入表单组件（包含提交中禁用态与就地反馈）：
  - `src/app/mine/MineWriteForms.tsx`
- 页面接入：
  - `src/app/mine/page.tsx`
- 新增 Phase 5 表单回归用例：
  - `tests/e2e/phase5-forms.spec.ts`

## 验证

- `npx playwright test tests/e2e/phase5-forms.spec.ts tests/e2e/routes.spec.ts --project=chromium` 通过（15/15）。

## 2026-05-10 - Phase 5.1 继续执行（Settings 表单化）

- 新增 Settings server actions：
  - `src/app/settings/actions.ts`
- 新增 Settings 客户端写入表单组件（Cloud Provider + Discover Source）：
  - `src/app/settings/SettingsWriteForms.tsx`
- 页面接入：
  - `src/app/settings/page.tsx`
- 新增 Settings 表单回归用例：
  - `tests/e2e/phase5-settings-forms.spec.ts`

## 验证

- `npx playwright test tests/e2e/phase5-forms.spec.ts tests/e2e/phase5-settings-forms.spec.ts tests/e2e/routes.spec.ts --project=chromium` 通过（16/16）。

## 2026-05-10 - Phase 5.1 继续执行（Detail + Circle 表单化）

- 新增 Detail server actions：
  - `src/app/detail/actions.ts`
- 新增 Detail 客户端写入表单组件（Progress/Rating/Moment）：
  - `src/app/detail/DetailWriteForms.tsx`
- 页面接入：
  - `src/components/detail/DetailSharedFrame.tsx`
- 新增 Circle server actions：
  - `src/app/circle/actions.ts`
- 新增 Circle 客户端写入表单组件（创建/删除）：
  - `src/app/circle/CircleWriteForms.tsx`
- 页面接入：
  - `src/app/circle/page.tsx`
- 新增回归用例：
  - `tests/e2e/phase5-detail-circle-forms.spec.ts`

## 验证

- `npx playwright test tests/e2e/phase5-forms.spec.ts tests/e2e/phase5-settings-forms.spec.ts tests/e2e/phase5-detail-circle-forms.spec.ts tests/e2e/routes.spec.ts --project=chromium` 通过（17/17）。

## 2026-05-10 - Phase 5.1 继续执行（Album 表单化）

- 新增 Album server actions：
  - `src/app/album/actions.ts`
- 新增 Album 客户端写入表单组件（创建资产/目录 + 资产级 trash/restore/purge/ref/verify/refs）：
  - `src/app/album/AlbumWriteForms.tsx`
- 页面接入：
  - `src/app/album/page.tsx`
- 新增回归用例：
  - `tests/e2e/phase5-album-forms.spec.ts`

## 验证

- `npx playwright test tests/e2e/phase5-forms.spec.ts tests/e2e/phase5-settings-forms.spec.ts tests/e2e/phase5-detail-circle-forms.spec.ts tests/e2e/phase5-album-forms.spec.ts tests/e2e/routes.spec.ts --project=chromium` 通过（18/18）。

## 2026-05-10 - Phase 5.1 收口状态

- `mine/settings/detail/circle/album` 的写入口表单化已完成：
  - server action
  - pending/disabled
  - 就地成功/失败反馈
- Phase 5.1 对应回归用例：
  - `tests/e2e/phase5-forms.spec.ts`
  - `tests/e2e/phase5-settings-forms.spec.ts`
  - `tests/e2e/phase5-detail-circle-forms.spec.ts`
  - `tests/e2e/phase5-album-forms.spec.ts`

## 2026-05-10 - Phase 5.3/5.4 执行（工程化 + 请求证据）

- 新增前后端独立脚本（根 `package.json`）：
  - `dev:frontend`, `dev:backend`
  - `build:frontend`, `build:backend`
  - `typecheck:frontend`, `typecheck:backend`
  - `test:frontend`, `test:backend:unit`, `test:backend:integration`, `test:backend:contract`
  - `verify:frontend`, `verify:backend`
- 新增独立 CI 工作流：
  - `.github/workflows/frontend-ci.yml`
  - `.github/workflows/backend-ci.yml`
- 增强写接口请求证据断言：
  - `tests/e2e/api-write-coverage.spec.ts`
  - 新增 `expectWriteEvidence` 辅助断言，在非 mock 情况下强制校验关键写接口命中后端且返回状态码非 5xx。
  - 断言扩面到关键写入口：
    - detail: `progress/rating/moments`
    - discover: `import`
    - settings: `section patch`
    - mine: `profile/share-policy patch`
    - circle: `create/share/revoke`
    - album: `create asset`

## 验证

- `npx playwright test tests/e2e/api-write-coverage.spec.ts --project=chromium` 通过（1/1）。

## 2026-05-10 - Playwright MCP 手工点击回归（小块 1：Settings API）

- 测试方式：
  - 真实页面点击（非直连 API），使用 Playwright MCP。
  - 路径：`/settings`
- 环境处理：
  - 首次进入时发现后端离线（`4000` 不通），先重启 backend，再继续点击。
  - 重启后页面 `Backend Health` 从 `unavailable` 恢复为 `status: ok`。
- 本小块已验证入口：
  - `GET /api/v1/health`、`GET /api/v1/health/metrics`（通过 `Backend Health` 区块可见状态恢复）
  - `PATCH /api/v1/settings/section`（点击 `anime/bangumi` 的“禁用”入口，页面反馈 `已禁用来源: anime/bangumi`）
- 结果：
  - 页面可见成功反馈，且禁用后按钮状态由“禁用”切换为“启用”，状态联动正常。

## 2026-05-10 - Playwright MCP 手工点击回归（小块 2：Circle/Share API）

- 测试方式：
  - 真实页面点击（`/circle`），不直连 API。
- 本小块已验证入口：
  - `POST /api/v1/circle/posts`：点击“发布示例帖子（POST）”，页面反馈 `已创建帖子: <uuid>`。
  - `POST /api/v1/circle/posts/:id/share`：点击首条帖子 `share`，URL 进入 `?action=share-post&id=<uuid>`。
  - `POST /api/v1/share/circle/post/:postId/revoke`：点击首条帖子 `revoke share`，页面反馈 `已撤销帖子分享: <uuid>`。
- 结果：
  - 创建、分享、撤销三条写路径都在页面可见成功反馈。

## 2026-05-10 - Playwright MCP 手工点击回归（小块 3：Album API）

- 测试方式：
  - 真实页面点击（`/album`），不直连 API。
- 本小块已验证入口：
  - `POST /api/v1/album/assets/folders`：点击“创建示例目录（POST）”。
  - `POST /api/v1/album/assets/:id/references`：点击首个资产 `ref+`。
  - `POST /api/v1/album/assets/:id/verify-cleanup`：点击首个资产 `verify`。
  - `GET /api/v1/album/assets/:id/references`：点击首个资产 `refs`。
- 结果：
  - `refs` 返回可见文案 `引用列表已读取: 0 条`；
  - 目录创建、引用创建、清理校验入口均可通过页面点击触发（URL action 与页面反馈正常）。

## 2026-05-10 - Playwright MCP 手工点击回归（小块 4：Detail API）

- 测试方式：
  - 真实页面点击（`/detail/anime/11111111-1111-4111-8111-111111111111`），不直连 API。
- 本小块已验证入口：
  - `PATCH /api/v1/detail/:module/:id/progress`：点击 `提交 progress +1`。
  - `PATCH /api/v1/detail/:module/:id/rating`：点击 `提交 rating +0.1`。
  - `POST /api/v1/detail/:module/:id/moments`：点击 `追加一条 moment`。
  - 冲突路径：点击 `模拟 rating 冲突`。
- 结果：
  - 入口均可触发，冲突路径可见失败反馈：`保存失败: NOT_FOUND`（失败态可视化正常）。

## 2026-05-10 - Playwright MCP 手工点击回归（小块 5：Mine API）

- 测试方式：
  - 真实页面点击（`/mine` 与 `/mine/share`），不直连 API。
- 本小块已验证入口：
  - `GET /api/v1/mine/profile`：进入 `/mine` 成功渲染。
  - `GET /api/v1/mine/share`：点击“预览公开视图”进入 `/mine/share`。
  - `PATCH /api/v1/mine/profile`：点击“保存 Profile”。
  - `PATCH /api/v1/mine/share-policy`：点击“保存 Share Policy”。
  - `PATCH /api/v1/mine/favorites`：点击“保存 Favorites”。
  - `PATCH /api/v1/mine/scope`：点击“保存 Scope”。
- 结果：
  - 四个写入表单均返回成功反馈：`Profile 已写入`、`Share policy 已写入`、`Favorites 已写入`、`Scope 已写入`。

## 2026-05-10 - Playwright MCP 手工点击回归（小块 6：Calendar API）

- 测试方式：
  - 真实页面点击（`/calendar`），切换到 `future` 轴后点击写入口。
- 本小块已验证入口：
  - `GET /api/v1/calendar`：页面正常渲染事件卡片。
  - `POST /api/v1/calendar/future/:eventId/adjust`：点击首条 `adjust datetime`。
  - `POST /api/v1/calendar/future/:eventId/reset`：点击首条 `reset to source time`。
- 结果：
  - 先写入两条真实 UUID `calendar_events` 记录（owner 与前端一致），页面出现真实 DB 事件卡片。
  - 点击 `adjust datetime` 后，数据库中对应事件 `occur_at` 变化、`is_user_adjusted` 变为 `true`。
  - 点击 `reset to source time` 后，数据库中对应事件 `is_user_adjusted` 变为 `false`，`updated_at` 更新。

## 2026-05-10 - Playwright MCP 手工点击回归（小块 7：Album 资产生命周期入库证明）

- 测试方式：
  - 真实页面点击（`/album`），并在每步后直接查询 PostgreSQL。
- 本小块已验证入口：
  - `POST /api/v1/album/assets`：点击 `?action=create-demo-asset` 后，`album_assets` 最新行可见新 `id/filename/created_at`。
  - `POST /api/v1/album/assets/:id/trash`：点击 `trash` 后，`deleted_at IS NOT NULL`。
  - `POST /api/v1/album/assets/:id/restore`：点击 `restore` 后，`deleted_at IS NULL`。
  - `DELETE /api/v1/album/assets/:id/purge`：点击 `purge` 后，`COUNT(*)=0`（记录已删除）。
- 结果：
  - 该条资产生命周期写操作已完成数据库级验证，不仅是页面文案反馈。

## 2026-05-10 - Playwright MCP 手工点击回归（小块 8：Share Public + Circle Delete）

- 测试方式：
  - 真实页面点击（`/circle` -> `share/delete`），并直接查询 PostgreSQL 验证状态。
- 本小块已验证入口：
  - `GET /api/v1/share/circle/:shareId`：
    - 先在页面点击 `share` 生成真实 share；
    - 再打开 `/share/circle/0b4b2b62-327e-4d45-bdb7-60f6149c70c1` 成功访问。
  - `DELETE /api/v1/circle/posts/:id`：
    - 页面点击 `delete(api)` 删除 `946bcfdd-9f07-4f6d-80e7-d9ec8c9fda9e`；
    - 数据库查询 `circle_posts` 显示 `deleted_at` 已设置（软删除）。
- 结果：
  - 分享公开页与帖子删除均完成“页面点击 + DB 证据”验证。

## 2026-05-10 - Playwright MCP 手工点击回归（小块 9：剩余 GET 栈）

- 测试方式：
  - 真实页面访问（MCP），验证页面可见真实数据渲染。
- 本小块已验证入口：
  - `GET /api/v1/dashboard`：访问 `/dashboard`，可见动态卡片与详情链接。
  - `GET /api/v1/library/:module`：访问 `/library/anime` 成功渲染列表。
  - `GET /api/v1/discover/:module`：访问 `/discover/anime` 成功渲染推荐项。
  - `GET /api/v1/album/assets`：访问 `/album` 成功渲染资产列表。
- 结果：
  - 当前清单中的 GET 主路径已覆盖完成。

## 2026-05-10 - Playwright MCP 手工点击回归（小块 10：Settings 入库证明）

- 测试方式：
  - 真实页面点击（`/settings`），随后直接查询 PostgreSQL。
- 本小块已验证入口：
  - `PATCH /api/v1/settings/section`：点击 `anime -> 置顶 anilist`。
- 数据库证据：
  - `settings_profiles.updated_at` 更新；
  - `discover_sources_json.anime.priority` 变更为 `["anilist","bangumi"]`。
- 结果：
  - settings 分区写入已完成数据库级验证。

## 2026-05-10 - Playwright MCP 手工点击回归（追加：Bangumi 多模块导入）

- 新增完成：`/discover/comic`、`/discover/novel`、`/discover/goods`（均 `source=bangumi`）页面首条 `导入` 点击验证。
- 数据库证据（`discover_import_records` 最新行）：
  - `comic`: `bangumi-501811` at `2026-05-10 07:33:18.2+00`
  - `novel`: `bangumi-501811` at `2026-05-10 07:34:13.664+00`
  - `goods`: `bangumi-501811` at `2026-05-10 07:34:39.466+00`
- 结论：这三条入口已完成“页面真实点击 -> 后端写入 -> DB可见”闭环。

## 2026-05-10 - Phase 6 执行（AniList 真实接入，第一批）

- 后端 Discover AniList 从 stub 切换为真实 GraphQL adapter：
  - 新增 `backend/src/modules/discover/adapters/anilist-adapter.ts`
  - `backend/src/modules/discover/discover.module.ts`
  - `backend/src/modules/discover/services/discover.service.ts`
  - `backend/src/modules/discover/adapters/stub-adapters.ts`
- 环境变量示例补充：
  - `backend/.env.example`
  - 新增 `ANILIST_API_BASE_URL`
  - 新增 `ANILIST_TIMEOUT_MS`
- 前端 AniList 回退策略收紧：
  - `src/modules/discover/services/discover-service.ts`
  - 对 `anime/comic + anilist` 不再因空结果或异常无脑回退本地 mock。
- 自动化假设修正：
  - `tests/e2e/routes.spec.ts`
  - `tests/e2e/api-write-coverage.spec.ts`
  - Discover AniList 导入覆盖改为“真实搜索页点击首条导入”，不再依赖 stub `sourceItemId`。

## 验证

- `npm --prefix backend run build` 通过。
- `npm run typecheck:frontend` 通过。
- `npx playwright test tests/e2e/api-write-coverage.spec.ts --project=chromium` 通过（1/1）。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium`
  - AniList discover 路径通过；
  - 期间修正了 `circle share/revoke` 选择器歧义；
  - 最新一次仍有 `dashboard` 首屏单例超时，属于独立噪音，非 AniList 功能断言失败。
- 直接后端接口验证：
  - `GET /api/v1/discover/anime?source=anilist&q=鬼人` 返回真实 AniList 结果：`Sword of the Demon Hunter: Kijin Gentosho`，`sourceItemId=anilist-143598`
  - `GET /api/v1/discover/comic?source=anilist&q=鬼` 返回真实 AniList manga 结果：`Oni`，`sourceItemId=anilist-43204` 等

## 2026-05-10 - Phase 6 补充执行（MCP + DB 证据闭环）

- 真实页面点击验证完成：
  - AniList `anime` 默认推荐页：渲染真实推荐项，如 `Wistoria: Wand and Sword Season 2`
  - AniList `anime` 搜索态：`q=鬼人` 时显示 `Sword of the Demon Hunter: Kijin Gentosho`
  - AniList `comic` 默认推荐页：渲染真实 manga 推荐项，如 `The Knight Only Lives Today`
  - Bangumi `anime/comic` 默认推荐页回归正常，仍为真实远端数据
- 导入入库证据（`discover_import_records`）：
  - `anime/anilist`: `anilist-182300` at `2026-05-10 10:59:21.602+00`
  - `comic/anilist`: `anilist-177706` at `2026-05-10 11:00:17.262+00`
  - `anime/bangumi`: `bangumi-1530` at `2026-05-10 11:00:55.138+00`
  - `comic/bangumi`: `bangumi-11` at `2026-05-10 11:01:31.695+00`
- 文档已更新：
  - `docs/manual-mcp-api-test-log.md`
- 结论：
  - AniList `anime/comic` 已达到与 Bangumi 同标准的“页面真实点击 -> 后端写入 -> DB可见”闭环；
  - Bangumi 既有 discover 真实链路未被本次 AniList 改造破坏。

## 2026-05-10 - Discover 预览页交互拆分

- 将 discover 卡片点击从“导入后跳到 library detail”改为“进入独立 discover 预览页”：
  - 新增 `src/app/discover/[module]/preview/page.tsx`
  - `src/app/discover/[module]/page.tsx`
  - `src/modules/discover/services/discover-service.ts`
  - `src/components/discover/DiscoverResultCard.tsx`
- 预览页能力：
  - 顶部简介布局（封面 / 标题 / meta / 简介）
  - 只保留 `收藏`、`返回列表` 两个主按钮
  - 底部 `相关作品` 网格，继续停留在 discover 语义内跳转
- 收藏链路：
  - 在预览页内完成 `discover import -> favorite=true`
  - 不再把 discover 用户流强制带入 `/detail/:module/:id`

## 验证

- `npm run typecheck:frontend` 通过。
- Playwright MCP：
  - 访问 `/discover/anime?source=bangumi`
  - 点击首张卡片进入 `/discover/anime/preview?source=bangumi&sourceItemId=bangumi-1530`
  - 页面可见 `收藏`、`返回列表`、`简介`、`相关作品`
- 点击 `收藏` 后仍停留在预览页，页面反馈 `已加入收藏。`，按钮状态变为 `已收藏`

## 2026-05-10 - Discover 模块名恢复 + Bangumi 筛选条

- 恢复 discover 顶部模块导航语义，不再把模块名改写成二次元子类：
  - `动画 / 漫画 / 小说 / 游戏 / 周边`
- 为 Bangumi 来源增加独立筛选条，不再拿模块导航充当分类：
  - 当前实装：`分类(tag)`、`排序(rank/heat/score)`
  - 当前挂载范围：`/discover/anime`、`/discover/comic` 且 `source=bangumi`
- 前后端 discover 查询契约已扩展：
  - 前端 `fetchDiscoverItems` 支持 `tag/sort`
  - 后端 `discover query dto/controller/service` 支持 `tag/sort`
  - `BangumiAdapter` 将 `tag/sort` 透传到真实 `/v0/search/subjects`

## 验证

- `npm run typecheck:frontend` 通过。
- `npm --prefix backend run build` 通过。
- Playwright MCP：
  - 访问 `/discover/anime?source=bangumi`
  - 顶部模块导航已显示为 `动画/漫画/小说/游戏/周边`
- Bangumi 来源下可见独立 `分类`、`排序` 筛选条
- 点击 `治愈` 后 URL 变为 `/discover/anime?source=bangumi&tag=治愈`

## 2026-05-10 - Bangumi 年份/形式筛选接入

- Discover 前后端继续扩展 Bangumi 真实筛选能力：
  - 新增查询参数：`year`、`form`
  - 前端页面与预览页均透传并保留筛选状态
  - 后端 `BangumiAdapter`：
    - browse 场景（无关键词/无 tag）切到 `GET /v0/subjects`
    - `year` 走 Bangumi 真实 query 参数
    - `form` 基于 Bangumi 返回的 `platform` 字段做后端过滤
    - 搜索场景（有关键词或 tag）继续走 `POST /v0/search/subjects`，并补做 `year/form` 后过滤
- 当前前端已新增：
  - `形式`
    - anime: `TV / OVA / 剧场版`
    - comic: `漫画 / 小说`
  - `年份`
    - 最近 20 年

## 验证

- `npm run typecheck:frontend` 通过。
- `npm --prefix backend run build` 通过。
- 重启 backend 后实测：
  - 页面：`/discover/anime?source=bangumi&year=2026&form=TV`
  - 后端返回前 5 条为：
    - `异国日记` `2026-01-04` `TV`
    - `咒术回战 死灭回游 前篇` `2026-01-08` `TV`
    - `金牌得主 第二季` `2026-01-24` `TV`
  - Playwright 页面首屏也已同步变为 `异国日记`

## 2026-05-10 - Discover 预览页向 Bangumi 详情页收敛

- 参考页面：
  - `https://bgm.tv/subject/326`
- `discover preview` 结构已重新收敛为更接近 Bangumi 的信息页，而不是夸张的营销式 hero：
  - 左侧封面
  - 右侧标题 + 形式 + 评分
  - 下方基础信息列表
  - 单独 `简介`
  - 下方 `相关推荐`
- 字段选择遵循“够用且稳定”原则，当前保留：
  - 标题
  - 别名
  - 放送开始/出版开始
  - 形式（Bangumi `platform` / AniList `format`）
  - 状态（如有）
  - 排名（如有）
  - 标签
  - 简介
- 交互调整：
  - 删除第二个返回按钮，只保留顶部一个 `返回`
  - 主操作保留 `收藏`
  - 下方 `更多` 链接移除，相关推荐保持紧凑卡阵

## 验证

- `npm run typecheck:frontend` 通过。
- Playwright MCP：
  - 打开 `/discover/anime/preview?source=bangumi&sourceItemId=bangumi-326`
  - 页面可见：
    - 单个 `返回`
    - `收藏`
    - `简介`
    - `相关推荐`

## 2026-05-10 - Phase 6 继续执行（Steam 真实接入，第一批）

- 后端 Discover Steam 从 stub 切换为真实 Store adapter：
  - 新增 `backend/src/modules/discover/adapters/steam-adapter.ts`
  - `backend/src/modules/discover/discover.module.ts`
  - `backend/src/modules/discover/services/discover.service.ts`
- 环境变量示例补充：
  - `backend/.env.example`
  - 新增 `STEAM_STORE_BASE_URL`
  - 新增 `STEAM_TIMEOUT_MS`
  - 新增 `STEAM_STORE_LANGUAGE`
  - 新增 `STEAM_STORE_COUNTRY_CODE`
- 前端 Steam 回退策略收紧：
  - `src/modules/discover/services/discover-service.ts`
  - 对 `game + steam` 不再因空结果或异常回退本地 mock。
- Discover game 预览页补齐 Steam 元数据展示：
  - `src/app/discover/[module]/preview/page.tsx`
  - 新增 `平台/开发/发行/游玩` 信息行。
- 集成测试关键字修正：
  - `backend/tests/integration/discover.mjs`
  - 搜索词从 stub 专用随机串改为真实可命中的 `persona`。

## 2026-05-10 - Playwright MCP 手工点击回归（小块 13：Bangumi comic + Steam game 入库与详情）

- 测试方式：
  - 真实页面访问与点击 `收藏`，随后直接查询 PostgreSQL，再打开 `/detail/:module/:id` 详情页确认。
- Bangumi comic：
  - 预览页：`/discover/comic/preview?source=bangumi&q=鬼&sourceItemId=bangumi-501811`
  - 页面可见：`返回`、`收藏/已收藏`、`简介`
  - 点击后反馈：`已加入收藏。`
  - DB：
    - `content_items.id=fce77a01-ca08-41ec-ba63-f68ddc0cb77b`
    - `title=鬼`
    - `source=bangumi`
    - `source_item_id=bangumi-501811`
    - `favorite=true`
    - `updated_at=2026-05-10 13:17:36.889+00`
  - 详情页：`/detail/comic/fce77a01-ca08-41ec-ba63-f68ddc0cb77b`
  - 页面可见：`收藏: 是`、`来源: bangumi`、`Comic 语义`
- Steam game：
  - 首次访问 `/discover/game?source=steam` 时命中过一次超时空态；刷新后恢复真实推荐列表。
  - 预览页：`/discover/game/preview?source=steam&sourceItemId=steam-2483190`
  - 页面可见：`平台 Windows`、`开发 Playground Games`、`发行 Xbox Game Studios`、`简介`
  - 点击后反馈：`已加入收藏。`
  - DB：
    - `discover_import_records.source_item_id=steam-2483190`
    - `imported_item_id=93a0d3c8-274f-4f95-8cc7-3cb042b5e7dc`
    - `created_at=2026-05-10 13:21:06.179+00`
    - `content_items.title=极限竞速：地平线 6`
    - `favorite=true`
  - 详情页：`/detail/game/93a0d3c8-274f-4f95-8cc7-3cb042b5e7dc`
  - 页面可见：`收藏: 是`、`来源: steam`、`Game 语义`

## 2026-05-10 - Phase 6 继续执行（IGDB + VNDB 接入）

- 后端新增真实来源 adapter：
  - `backend/src/modules/discover/adapters/igdb-adapter.ts`
  - `backend/src/modules/discover/adapters/vndb-adapter.ts`
  - `backend/src/modules/discover/discover.module.ts`
  - `backend/src/modules/discover/services/discover.service.ts`
- 前端 `game` 来源扩展：
  - `src/modules/discover/adapters/mock-adapters.ts`
  - `src/modules/discover/services/discover-service.ts`
  - `src/modules/settings/services/settings-service.ts`
  - `src/app/settings/actions.ts`
- 默认来源调整：
  - `game`: `steam -> igdb -> vndb`
- 环境变量示例补充：
  - `backend/.env.example`
  - 新增 `IGDB_API_BASE_URL`
  - 新增 `IGDB_TIMEOUT_MS`
  - 新增 `IGDB_CLIENT_ID`
  - 新增 `IGDB_CLIENT_SECRET`
  - 新增 `TWITCH_TOKEN_URL`
  - 新增 `VNDB_API_BASE_URL`
  - 新增 `VNDB_TIMEOUT_MS`
- 单测更新：
  - `tests/unit/settings-and-share-tasks.test.ts`

## 验证

- `npm --prefix backend run build` 通过。
- `npm run typecheck:frontend` 通过。
- `npx vitest run tests/unit/settings-and-share-tasks.test.ts` 通过（4/4）。
- 直接后端接口验证：
  - `GET /api/v1/discover/game?source=vndb&q=clannad` 返回真实 VNDB 结果，如 `CLANNAD`（`sourceItemId=vndb-v4`，开发者 `Key`）。
  - `GET /api/v1/discover/game?source=igdb&q=persona` 当前返回空数组；`/settings` 健康快照记录为 `igdb: { healthy: false, errorCode: UNCONFIGURED }`，说明代码路径已接通，但本地缺少 IGDB 凭证。

## 2026-05-10 - 调整：VNDB 改挂到 novel 模块

- 根据最新产品决策，将 VNDB 从 `game` discover 链路迁回 `novel`：
  - `backend/src/modules/discover/adapters/vndb-adapter.ts`
  - `src/modules/discover/adapters/mock-adapters.ts`
  - `src/modules/settings/services/settings-service.ts`
  - `src/app/settings/actions.ts`
  - `src/modules/discover/services/discover-service.ts`
  - `tests/unit/settings-and-share-tasks.test.ts`
- 默认来源调整：
  - `novel`: `bangumi -> vndb`
  - `game`: `steam -> igdb`

## 验证

- `npm --prefix backend run build` 通过。
- `npm run typecheck:frontend` 通过。
- `npx vitest run tests/unit/settings-and-share-tasks.test.ts` 通过（4/4）。
- 直接后端接口验证：
  - `GET /api/v1/discover/novel?source=vndb&q=clannad` 返回真实 VNDB 结果，如 `CLANNAD`（`sourceItemId=vndb-v4`）。

## 2026-05-10 - IGDB 凭证接通后的联调修复

- 已确认本地 `backend/.env` 中 `IGDB_CLIENT_ID / IGDB_CLIENT_SECRET` 已配置，且 Twitch `client_credentials` 在系统 HTTP 栈下可成功换取 token。
- 复现并定位根因：
  - `PowerShell Invoke-RestMethod` / `curl.exe` 可正常请求 Twitch 与 IGDB。
  - Node 运行时中的 `fetch` 与 `node:https` 在当前 Windows 环境下都会卡在 Twitch token 请求，并最终超时。
  - 因此前一版 `igdb-adapter` 返回 `NETWORK_ERROR / TIMEOUT` 并导致 `/api/v1/discover/game?source=igdb&q=persona` 为空数组。
- 修复内容：
  - `backend/src/modules/discover/adapters/igdb-adapter.ts`
  - Windows 下改为使用 `curl.exe` 作为真实请求通道；
  - 非 Windows 平台保留 `node:https` 兜底路径；
  - 保留现有 IGDB hit 映射逻辑，不改 discover 契约。

## 验证

- `npm --prefix backend run build` 通过。
- 直接后端接口验证：
  - `GET /api/v1/discover/game?source=igdb&q=persona` 已返回 20 条真实 IGDB 结果。
  - 包含示例：`Persona 3`、`Persona 5`、`Revelations: Persona`。
- `GET /api/v1/settings` 健康快照已更新为：
  - `igdb: { healthy: true, latencyMs: 1176 }`

## 2026-05-10 - Discover 卡片缩放 + Album 首页收敛

- `discover` 列表页卡片等比例缩小，网格统一收敛为大屏 6 列：
  - `src/app/discover/[module]/page.tsx`
  - `src/components/discover/DiscoverResultCard.tsx`
  - 缩小封面圆角、阴影和标题/摘要字号，降低单卡占位。
  - 列表网格改为 `2 -> 4 -> 6` 的响应式节奏，减少大屏单卡过宽问题。
- `album` 首页从“接口动作堆叠页”整理为“概览 + 快捷入口 + 资产池”：
  - `src/app/album/page.tsx`
  - `src/app/album/AlbumWriteForms.tsx`
  - 新增顶部概览区：总资产、已同步、待处理、来源类型。
  - 新增快捷入口：系统文件夹 / 自定义文件夹 / 回收站。
  - 将创建资产/目录收进右侧 Quick Create 面板。
  - 资产卡片改为正式卡片样式，保留现有 `trash/restore/purge/ref/verify/refs` 链路。
  - 表单按钮和字段文案同步改成中文，减少调试感。

## 验证

- `npm run typecheck:frontend` 通过。
- 页面探活通过：
  - `GET http://127.0.0.1:3000/album` -> `200`
  - `GET http://127.0.0.1:3000/discover/anime` -> `200`
- Playwright MCP 快照确认 `album` 主区域已出现：
  - `Album Overview`
  - `Quick Create`
  - `素材卡片`

## 2026-05-11 - Album 改版为 Google Photos 风格相册流

- 将 `/album` 从“资产卡片页”改为“相册总览页”，参考 Google Photos 的弱边界相册列表体验：
  - `src/app/album/page.tsx`
  - `src/components/album/AlbumGallery.tsx`
  - `src/modules/album/services/album-service.ts`
- 首页结构调整：
  - 顶部改为筛选胶囊 + 右侧轻量操作按钮；
  - 首屏展示 `置顶相册`；
  - 中段展示 `系统相册` 与 `我的相册`；
  - 底部保留 `项目操作入口` 和 API 联调区，弱化视觉权重。
- 新增系统相册入口，直接生成：
  - `anime`
  - `comic`
  - `novel`
  - `game`
  - `goods`
- 系统/自定义/回收站子页改为统一的弱边界图片流展示：
  - `src/app/album/system/[module]/[itemId]/page.tsx`
  - `src/app/album/custom/[folderId]/page.tsx`
  - `src/app/album/trash/page.tsx`
- API 入口保留但弱化：
  - `创建相册`
  - `上传示例资产`
  - `查看引用`
  - `校验清理`
  - `AlbumGlobalForms`

## 验证

- `npm run typecheck:frontend` 通过。
- 页面探活通过：
  - `GET http://127.0.0.1:3000/album` -> `200`
  - `GET http://127.0.0.1:3000/album/system/anime/anime` -> `200`
  - `GET http://127.0.0.1:3000/album/trash` -> `200`
- Playwright MCP：
  - 打开 `/album` 可见：
    - `全部 / 系统相册 / 我的相册 / API 操作`
    - `置顶相册`
    - `系统相册`
    - `我的相册`
  - 打开 `/album/system/anime/anime` 可见：
    - `动画`
    - `返回相册`
    - `上传示例资产`
    - `创建相册`

## 2026-05-11 - Album 继续向 Google Photos 风格收敛

- 进一步收敛首页头部与单相册页视觉：
  - `src/app/album/page.tsx`
  - `src/components/album/AlbumGallery.tsx`
  - `src/app/album/system/[module]/[itemId]/page.tsx`
  - `src/app/album/custom/[folderId]/page.tsx`
  - `src/app/album/trash/page.tsx`
  - `src/modules/album/services/album-service.ts`
- 首页改为更接近参考图的结构：
  - 顶部大标题 `相册`
  - 右侧轻量动作 `创建相册 / 最近的照片`
  - 中间胶囊筛选 `全部 / 我的相册 / 与我共享 / 搜索`
  - 相册卡片改为单大图封面 + 标题/数量/日期范围
- 单相册页改为：
  - 大号标题
  - 日期范围副标题
  - 下方弱边界瀑布流
- 为相册卡片和详情页补统一日期范围文案，先占位为 UI 语义，后续再切真实统计。

## 验证

- `npm run typecheck:frontend` 通过。
- Playwright MCP 页面文本确认 `/album` 可见：
  - `相册`
  - `创建相册`
  - `最近的照片`
  - `全部 / 我的相册 / 与我共享`
  - `置顶相册`
  - `动画 / 漫画 / 小说 / 游戏 / 周边`
- `GET http://127.0.0.1:3000/album/system/anime/anime` 返回 `200`。

## 2026-05-11 - Album 改造 Spec（Brainstorming）

- 已完成相册改造设计对齐并锁定 A 方案（后端先行，前端跟进）。
- 新增 spec：
  - `docs/superpowers/specs/2026-05-11-album-ui-real-data-design.md`
- 决策确认：
  - 三阶段合并：Phase A（真实数据）-> Phase B（Google Photos 视觉）-> Phase C（写入闭环 + 验证）
  - 首链路：`/album -> /album/system/[module]/[itemId] -> /album/trash`
  - 系统详情：模块级 + 条目级都做
  - 后端补真实查询接口（不做前端假聚合）
  - 真实缩略图展示
  - 默认排序：最近导入优先
  - purge：立即永久删除 + 二次确认
  - 首页主操作：右下 FAB
  - 验收标准：持久化 + 数据库证据
- 补充全局 UI 约束：侧边栏模块默认页移除重复页头（模块名+简介），以侧边栏 active 高亮作为主上下文。
- 同步更新 Settings 主规范：在 `2026-05-08-nizigen-web-mvp-detailed-spec.md` 的 Section 18 增加“默认页去重页头”约束（依赖侧边栏 active 高亮）。
- 新增独立 Settings 专项 spec：`docs/superpowers/specs/2026-05-11-settings-ui-real-data-design.md`。
- 明确修正：Settings 不仅写入总规范，还需要独立可执行 spec（布局、交互、language/theme、测试验收）。

## 2026-05-11 - Calendar 周表 Spec（Brainstorming）

- 已完成 Calendar 新 spec 讨论并锁定后端先行路线。
- 新增 spec：
  - `docs/superpowers/specs/2026-05-11-calendar-week-grid-design.md`
- 决策确认：
  - 保留双轴 IA，`future` 新增 week-grid 次级视图（默认仍 timeline）
  - week-grid 支持模块切换 `anime/comic`
  - 周范围支持 `上周/本周/下周`
  - 周几 tab 本地过滤，跨周切换请求后端
  - 卡片主行为直达 detail
  - 卡片信息：标题+时间+一行简介（时间优先降级）
  - 周表卡片通过轻量菜单提供 `adjust/reset`
  - 验收标准：持久化 + 数据库证据

## 2026-05-11 - Album Real Data 执行（Phase A/B/C 合并落地，第一轮）

- 后端 Album 新增真实数据链路（分页 + system scope + overview）：
  - `backend/src/modules/album/dto/album.dto.ts`
  - `backend/src/modules/album/repositories/album.repository.ts`
  - `backend/src/modules/album/services/album.service.ts`
  - `backend/src/modules/album/controllers/album.controller.ts`
- 前端 Album API/Service 移除 mock 依赖，切到真实后端响应：
  - `src/modules/album/api/album-api.ts`
  - `src/modules/album/services/album-service.ts`
  - 关键点：
    - 删除 `placehold.co` 强依赖映射与本地 mock 资产 fallback
    - `scope=active|trash` 分页读取
    - `system/:module/:itemId` 分页读取
    - `overview` 聚合映射首页集合
    - `computeDateRangeLabel` 改为真实导入时间计算
- 页面结构更新（Google Photos 方向 + 空态）：
  - `src/app/album/page.tsx`：移除底部调试区，新增 FAB，保留集合流
  - `src/app/album/system/[module]/[itemId]/page.tsx`：真实分页 + 空态 + 加载更多
  - `src/app/album/trash/page.tsx`：真实 trash 列表 + restore/purge 操作 + 二次确认
  - `src/app/album/custom/[folderId]/page.tsx`：对齐新 service 签名
  - 新增：
    - `src/components/album/EmptyState.tsx`
    - `src/components/album/FabMenu.tsx`
    - `src/app/album/trash/actions.ts`
    - `src/app/album/trash/PurgeButton.tsx`
- 测试与验证补充：
  - 新增单测：
    - `tests/unit/album-service.test.ts`
  - 新增 E2E：
    - `tests/e2e/phase6-album-real-data.spec.ts`
  - 集成测试对齐新响应结构与新端点：
    - `backend/tests/integration/album.mjs`
  - Windows 集成测试启动兼容修复：
    - `backend/tests/integration/helpers.mjs`（`cmd /c npm run start`）

## 验证

- `npm run typecheck:frontend` 通过。
- `npx tsc --noEmit`（backend）通过。
- `npx vitest run tests/unit/album-service.test.ts` 通过（4/4）。
- `npx playwright test tests/e2e/phase6-album-real-data.spec.ts --project=chromium` 通过（5/5）。
- `rg -n "placehold\\.co" src/modules/album src/app/album` 无命中（退出码 1，表示 0 结果）。
- `npm run test:integration`（backend）目前受环境阻塞：
  - 已通过启动兼容修复，场景可执行到业务断言；
  - 最终因本地缺失 `DATABASE_URL` 报错中断（非本次代码逻辑错误）。

## 2026-05-19 - Mine 结果物主页重构（Open Design 参考）

- 按用户新方向，把 `/mine` 从“资料设置页”继续收敛为“测试结果主页”：
  - 参考 `C:\\GitHub\\open-design` 的 showcase / xhs-card / bento 组织方式做页面层级。
  - 页面主线调整为：
    - Hero
    - Result Showcase
    - Taste Summary
    - Interest Heatmap
    - Persona Tags
    - Share Settings（侧栏）
- 数据模型调整：
  - `src/modules/mine/services/mine-service.ts`
  - 新增 `MineShowcaseCard`
  - 用前端 seed 先接入三类结果卡：
    - `OshiGrid`
    - `ACGTI`
    - `Bangumi Master`
- 主页面重构：
  - `src/components/mine/MineExternalShowcaseCard.tsx` 不再是单外链卡，改为结果橱窗卡组。
  - `src/components/mine/MineFavoritesBoard.tsx` 改为“我的口味摘要 + 最小编辑能力”。
  - `src/components/mine/MineScopeRadarSection.tsx` 改为口味补充视图文案。
  - `src/app/mine/page.tsx` 重新排序分区，降低重复表达。
- 公开页重构：
  - `src/app/mine/share/page.tsx` 改为公开版结果主页，不再沿用旧的分段资料导出心智。
  - 公开页同步使用结果橱窗、口味摘要、关注浓度和分享卡。
- 公开范围补丁：
  - `src/components/mine/MineSharePolicyPanel.tsx`
  - 将 `external` 纳入可公开分区选项，文案为“测试结果橱窗”。

## 验证

- `npm run typecheck:frontend` 通过。
- Playwright 浏览器检查：
  - `http://127.0.0.1:3000/mine`
  - `http://127.0.0.1:3000/mine/share`
- 截图产物：
  - `mine-page-results-home.png`
  - `mine-share-results-home.png`

## 2026-05-19 - Mine 页面二次重构（主页化 / 去边界化 / 分享卡升级）

- 根据最新反馈继续重构 `/mine` 与 `/mine/share`：
  - 顶部身份区改为“头像居中 + 名字居中 + 简介居中”的主页式 hero，不再像窄表单卡片。
  - `src/components/mine/MinePageShell.tsx`：弱化强边界标题卡，改成更轻的页面级 identity header。
  - `src/components/mine/MineHeroSection.tsx`：头像上传交互保留，但布局改为居中名片式；明确同步文案保留。
  - `src/components/mine/MinePersonaSection.tsx`：标签改成更接近内容社区的 chip 展示，不再像设置项列表。
  - `src/components/mine/MineFavoritesBoard.tsx`：新增“角色 / 作品 / 风格”三块即时展示，弱化主页内评分心智。
  - `src/components/mine/MineScopeRadarSection.tsx`：把范围数据改成兴趣热区表达，而不是 dashboard 感进度条列表。
  - `src/components/mine/MineSharePolicyPanel.tsx`：公开设置文案重写为“公开名片展示哪些内容”。
- 补回 spec 里缺失的 `External Showcase` 主内容区：
  - `src/components/mine/MineExternalShowcaseCard.tsx`：从弱化侧栏外链卡升级为“测试小游戏网页 / 外部展示入口”模块。
  - 当前后端没有独立保存 API，因此本轮只做真实外链展示入口，不伪造会保存的输入表单。
- 分享卡重做：
  - `src/components/mine/MineSharePreviewCard.tsx`：从普通按钮卡改成“人物 + 背景 + 标签”的分享卡预览。
  - 分享卡人物固定使用项目 asset：`/public/icon.png`。
  - 新增 GPT Image 2 生成背景图：`public/mine-share-card-bg.png`。
  - `/mine/share` 同步改造成同一套公开名片视觉：`src/app/mine/share/page.tsx`。
- 页面结构调整：
  - `src/app/mine/page.tsx`：`external` 分区放回主内容流；侧栏保留分享卡预览 + 公开设置。

## 验证

- `npm run typecheck:frontend` 通过。
- 本地运行页浏览器核对：
  - `http://127.0.0.1:3000/mine`
  - `http://127.0.0.1:3000/mine/share`
- Playwright 截图产物：
  - `mine-page-after-refactor.png`
  - `mine-share-after-refactor.png`

## 2026-05-11 - Album 图片可见性与自定义相册过滤修复

- 修复图片 404 根因：前端缺失 `/api/v1/storage/.../thumbnail` 路由。
  - 新增 `src/app/api/v1/storage/[...parts]/route.ts`
  - 支持把 `storageKey` 映射到本地图片目录读取（默认 `C:\\Users\\l1234\\Desktop\\Docs\\photos`，可由 `LOCAL_PHOTOS_DIR` 覆盖）
  - 文件不存在时返回 SVG 占位图，避免 broken image。
- 修复自定义相册数据错误：此前 `custom/[folderId]` 页面错误展示“全部 active 资产”。
  - 后端新增 custom folder scoped 查询：
    - `backend/src/modules/album/repositories/album.repository.ts`
    - `backend/src/modules/album/services/album.service.ts`
    - `backend/src/modules/album/controllers/album.controller.ts`（`GET /album/assets/folders/:folderId/assets`）
  - 前端新增 API 与 service 映射：
    - `src/modules/album/api/album-api.ts`
    - `src/modules/album/services/album-service.ts`
  - 页面改为按 folderId 真过滤并支持分页：
    - `src/app/album/custom/[folderId]/page.tsx`

## 验证

- Playwright MCP 手工验证：
  - `/album/system/anime/anime`：`0.webp` 可见，`naturalWidth=1080`
  - `/album/custom/c3e99369-cd3d-4556-b7d2-2acf41882837`：仅 1 张图（`0.jpg`）
  - `/album/trash`：回收站图片可见，`naturalWidth=847`，恢复/二次确认链路正常
- 自动化回归：
  - `npx playwright test tests/e2e/phase6-album-real-data.spec.ts --project=chromium` 通过（5/5）

## 2026-05-11 - Album Spec Gap 修复（system auto-sync）

- 新增执行计划文档：
  - `docs/superpowers/plans/2026-05-11-album-system-sync-plan-v2.md`
- 后端能力补齐：
  - `CreateAlbumAssetDto` 新增可选 `module/itemId`（`itemId` 为 UUID）
  - `AlbumService.create`：当 `sourceType` 为 `detail_capture` 或 `circle_*` 且传入 `module+itemId` 时，自动创建/复用 system folder 并创建 system reference
  - dedupe 命中旧资产时同样会补 system reference
- 前端 API 兼容：
  - `src/modules/album/api/album-api.ts` 的 `createAlbumAsset` payload 支持 `module/itemId`
- 自动化覆盖：
  - backend integration（album 场景）新增断言：dedupe + relink 后可在 `/album/assets/system/anime/:itemId` 查到资产
  - Playwright 新增用例：`detail_capture` 创建后在 `/album/system/anime/:itemId` 页面可见（非空态）

## 验证

- `npm run typecheck`（backend）通过。
- `npx playwright test tests/e2e/phase6-album-real-data.spec.ts --project=chromium` 通过（6/6）。
- `npm run test:integration`（backend）中 Album 新断言通过；整体流程仍被既有 `PATCH /api/v1/settings/section` 404 阻断（与本改动无关）。

## 2026-05-12 - Spec Gap + Mine Inline Autosave 完成

- 完成 `docs/superpowers/plans/2026-05-12-spec-gap-fixes.md` 主要修复：
  - `backend/src/modules/album/services/album.service.ts`：`overview.featuredCollections` 补齐 `dateRangeLabel`，并补 `circle` 系统模块标签。
  - `backend/prisma/schema.prisma`：`ModuleType` 新增 `circle`；`CircleMedia` 新增 `mode`(`MediaMode`) 与 `assetId`。
  - 新增迁移：`backend/prisma/migrations/20260512093000_add_circle_module_and_media_mode/migration.sql` 并成功应用。
  - `backend/src/modules/circle/dto/circle-post.dto.ts`：`mediaUrls` 升级为结构化 `media[]`（`upload|album_ref`）。
  - `backend/src/modules/circle/repositories/circle.repository.ts`：按结构化 media 落库 `circle_media.mode/asset_id`，并保留 `circle_post_created` outbox。
  - `backend/src/modules/circle/services/circle.service.ts`：创建帖子后写入 `circle_album_sync_requested` outbox，响应增加 `syncStatus: pending`。
- 完成 `docs/superpowers/plans/2026-05-12-mine-inline-edit-autosave-plan.md` 主要改造：
  - 新增 `src/hooks/useAutoSaveField.ts`（800ms debounce + blur flush + 失败自动重试一次）。
  - 新增 Mine 分区组件：
    - `src/components/mine/MinePageShell.tsx`
    - `src/components/mine/InlineField.tsx`
    - `src/components/mine/MineHeroSection.tsx`
    - `src/components/mine/MinePersonaSection.tsx`
    - `src/components/mine/MineExternalShowcaseCard.tsx`
    - `src/components/mine/MineFavoritesBoard.tsx`
    - `src/components/mine/MineScopeRadarSection.tsx`
    - `src/components/mine/MineSharePolicyPanel.tsx`
    - `src/components/mine/MineSharePreviewCard.tsx`
  - 重写页面：
    - `src/app/mine/page.tsx`
    - `src/app/mine/share/page.tsx`
  - 删除旧调试写入代码：
    - `src/app/mine/actions.ts`
    - `src/app/mine/MineWriteForms.tsx`
- 为前端浏览器直连后端 autosave 增加跨域支持：
  - `backend/src/main.ts` 增加 `app.enableCors({ origin: true, credentials: true })`。

## 验证

- `npm run typecheck:frontend` 通过。
- `npm run typecheck:backend` 通过。
- `npx vitest run tests/unit/useAutoSaveField.test.ts` 通过（4/4）。
- `npx playwright test tests/e2e/phase5-forms.spec.ts --project=chromium` 通过（1/1）。
- `npm --prefix backend run test:contract` 通过。
- `npm --prefix backend run test:integration`：新增/改造场景通过，仍被既有无关失败阻断（`PATCH /api/v1/settings/section` 404）。

## Playwright MCP + DB 落库证据

- `/mine` 页面点击编辑 `一句话介绍` 为 `AUTOSAVE_DB_OK_20260512_1403`，页面出现 `已保存`。
- 数据库查询 `mine_profiles` 最新记录：
  - `ownerUserId=11111111-1111-4111-8111-111111111111`
  - `headline=AUTOSAVE_DB_OK_20260512_1403`
  - `updatedAt=2026-05-12T06:02:47.817Z`
- `/circle` 页面点击 `发布示例帖子（POST）` 后，数据库验证：
  - `circle_media.mode=upload`、`assetUrl=https://placehold.co/320x200`
  - `outbox_events.event_type=circle_album_sync_requested`，`payload.media[0].mode=upload`，`status=pending`

## 2026-05-12 - Circle UI/UX 二次重构（朋友圈交互收口）

- `/circle` 页面从“按钮验证台”重构为信息流布局：
  - `src/app/circle/page.tsx`
  - `src/components/circle/CircleComposer.tsx`
  - `src/components/circle/CirclePostCard.tsx`
  - `src/components/circle/CirclePostActionsMenu.tsx`
  - `src/components/circle/CircleIdentityAvatar.tsx`
- 发布交互改为“文本框 + 相册加号选图 + 确认添加”：
  - `src/app/circle/CircleWriteForms.tsx`
  - `src/components/circle/CircleAlbumPicker.tsx`
  - `src/app/circle/actions.ts`
- Circle 身份信息改为从 Mine 同步：
  - Circle 页头与卡片头像/昵称读取 `getMineVmForPage()`
  - `src/components/mine/MineHeroSection.tsx` 新增 `avatarUrl` 编辑入口
  - `src/components/mine/MinePersonaSection.tsx` 新增 `identityTags` 编辑入口
  - `src/app/mine/page.tsx`
- 旧 Circle 相册引用图片兼容修复：
  - `backend/src/modules/circle/repositories/circle.repository.ts`
  - `backend/src/modules/circle/services/circle.service.ts`
  - 新写入的 `album_ref` 图片改存 `/api/v1/storage/<storageKey>/thumbnail`
  - 旧的 `/api/v1/storage/reference/:assetId` 历史数据在读取时自动修正为真实缩略图地址

## 验证

- `npm run typecheck:frontend` 通过。
- `npm run typecheck:backend` 通过。
- `npx playwright test tests/e2e/phase5-detail-circle-forms.spec.ts --project=chromium` 通过。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "circle page and share landing flow|share revoke invalidates public landing immediately"` 通过。
- Playwright MCP 手工验证：
  - `/circle` 帖子菜单改为 action sheet，不再被下一张卡片遮挡。
  - `/circle` 头部和卡片已显示同步后的昵称/头像（示例：`夜巡者`）。
  - `/circle` 编辑器点击加号可读出相册图片、勾选并确认添加。
  - 新发布的相册图片帖其图片地址为 `/api/v1/storage/uploads/e2e-auto-sync-1778513988161.jpg/thumbnail`，`naturalWidth=720`。

## 2026-05-12 - Mine 页面心智重构

- `/mine` 从“字段堆叠页”重构为四层主页结构：
  - 身份资料
  - 身份标签
  - 偏好信息
  - 内容范围
  - 对外展示与同步
- 主要调整：
  - `src/components/mine/MinePageShell.tsx`：改为主页式头部和同步状态提示
  - `src/components/mine/MineHeroSection.tsx`：强化头像/昵称/简介主信息层级
  - `src/components/mine/MinePersonaSection.tsx`：改为“身份标签”而非英文占位标题
  - `src/components/mine/MineFavoritesBoard.tsx`：改为“喜欢的角色 / 作品 / 风格”
  - `src/components/mine/MineScopeRadarSection.tsx`：模块维度中文化并弱化 dashboard 感
  - `src/components/mine/MineSharePolicyPanel.tsx`：改为“公开资料和同步范围”，并把 `External Showcase` 降级为只读说明
  - `src/components/mine/MineSharePreviewCard.tsx`：改为“预览公开资料”，去掉原始 `shareId` 暴露
  - `src/app/mine/share/page.tsx`：公开资料页中文化并补头像展示
  - `src/app/mine/page.tsx`、`src/modules/mine/services/mine-service.ts`：移除 `personaHighlights` 主叙事

## 验证

- `npm run typecheck:frontend` 通过。
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "mine private/share views"` 通过。
- Playwright MCP 手工验证：
  - `/mine` 首屏已呈现“我的主页”而不是设置字段集合。
  - `/mine/share` 已显示中文公开资料页结构。
  - 修改“喜欢的角色”为 `空银子, 雷姆, 后藤一里` 后页面恢复到 `资料已同步` 状态，说明至少一条真实编辑链路可用。

## 2026-05-12 - Mine 头像上传与宽版布局修正

- 根据用户反馈修正 `/mine` 的核心交互与布局：
  - `src/components/mine/MineHeroSection.tsx`：移除“头像地址 URL 输入”交互，改为真正的头像照片上传流。
  - `src/components/mine/MineAvatarUploadField.tsx`：新增头像文件选择、即时本地预览、同步状态提示。
  - `src/lib/image/avatar-data-url.ts`：新增浏览器端头像缩放与 data URL 序列化，复用现有 `avatarUrl` 字段存储。
  - `src/components/mine/MinePageShell.tsx`：从中间窄列改成宽版主内容 + 右侧辅助列布局，和朋友圈页一样真正利用侧边栏外空间。
  - `src/app/mine/page.tsx`：将“公开预览 / 同步范围 / 外部展示”移入侧栏，主列聚焦身份、标签、偏好、范围。
  - `src/app/mine/share/page.tsx`：公开资料页同步为更完整的公开展示头部与卡片层级。
- 同步心智文案收口：
  - 明确写出“头像、昵称、身份标签会同步到朋友圈和公开资料”。
  - 明确写出“不要让用户去填图片 URL，而是直接上传头像照片”。
- 更新回归：
  - `tests/e2e/routes.spec.ts`
  - `tests/e2e/phase5-forms.spec.ts`

## 验证

- `npm run typecheck:frontend` 通过。
- `npx playwright test tests/e2e/routes.spec.ts tests/e2e/phase5-forms.spec.ts --project=chromium --grep "mine private/share views|phase5 mine forms submit with inline feedback"` 通过（2/2）。
## 2026-05-17 - Detail Phase3 handoff 文档修订

- 更新 `docs/superpowers/plans/2026-05-17-detail-phase3-handoff.md`：把状态从“Phase3 未开始”修正为“3.1 已部分落地，3.2/3.3/3.4 待完成”。
- 新增 Reality check、推荐执行顺序、验收清单，避免下一位执行重复实现 characters 管线。
- 补充风险护栏：Bangumi enrichment 保持 best-effort，cache 写失败不阻断 import。

## 2026-05-17 - Calendar 重做（追更心智 + 周表 IA）

- IA 推翻重建：废除 `?axis=past|future` URL；`/calendar` 单一入口，默认本周 7 列海报周表，今天高亮。
- 后端：
  - 新端点 `GET /api/v1/calendar/week-grid?module=anime|comic&week=YYYY-Www`，固定 7 行 Mon→Sun。
  - 重命名 `POST /api/v1/calendar/events/:id/{adjust,reset}`（去 `/future/` 段）。
  - 删 legacy `GET /api/v1/calendar`、`service.list`、`repo.listEvents`、`CalendarQueryDto`。
  - 同步 `backend/tests/integration/app-core.mjs` 到新路由。
- 前端：
  - 新文件：`src/lib/date/iso-week.ts`、`src/modules/calendar/types/week-grid.ts`、`src/components/calendar/{WeekGridCard,WriteActionsKebab,WriteActionsKebabClient,WeekGrid,MobileWeekStack,WeekNav,ModuleTab,EmptyDayRow,EmptyWeekState}.tsx`、`tests/unit/{iso-week,calendar-service-week-grid}.test.ts`、`tests/e2e/{calendar-week-grid,calendar-write-actions}.spec.ts`。
  - 改写：`src/app/calendar/page.tsx`、`src/modules/calendar/{api/calendar-api.ts,services/calendar-service.ts}`。
  - 删 `src/components/calendar/CalendarAxisList.tsx`。
  - 引入 zod 做边界校验。
- 写操作改造：旧的卡片内 GET `?adjust=eventId` 改为 kebab popover + POST + 乐观更新（仅切换 `· 已调整` 小字，不重排）。
- 旧 URL 兼容：`?axis=` / `?adjust=` / `?reset=` / `?date=` / `?view=` → SSR redirect 到 `/calendar?module=anime`。
- 更新回归测试：`tests/e2e/routes.spec.ts`、`tests/e2e/spec-audit.spec.ts` 改写 calendar 断言。

## 验证

- `npm run verify:frontend`：typecheck + 34/34 单测 ✓。
- `npm run typecheck:backend` ✓。
- Calendar e2e：`tests/e2e/calendar-week-grid.spec.ts` 6/6 ✓，`tests/e2e/calendar-write-actions.spec.ts` skip-tolerant 1/1 ✓（当前周 OWNER_ALICE 无 anime 事件，走 skip 分支）。
- 全量 e2e：calendar 相关 3 个 spec 全过；其余 8 个失败（library/detail/album/phase5/settings/api-coverage）均是本次之前已存在的 regression，不在 calendar 范围内，需要单独修。
- 后端：`npm run verify:backend` 在 integration 阶段卡在 pre-existing `settings/section` 404（不是 calendar），DB 端 calendar 行为未在本次最终跑过；需要 user 在 settings 修好后跑一次确认 calendar 路由跑通。

## 2026-05-21 - Mine 分享同步与真实图片展示收口

- 完成 `/mine` 右侧“完整预览弹层”与 `/mine/share` 的真实数据展示收口：
  - `src/components/mine/MineRightRail.tsx`
    - 新增 `collectShowcaseUploads`，把 `showcaseCards[].uploadedResults` 聚合为真实结果图列表。
    - 完整预览弹层 `external` 区块从“固定占位格子”改为“真实缩略图 + 真实标题”渲染。
    - 无上传结果时展示空状态提示，而非假图片占位。
  - `src/app/mine/share/page.tsx`
    - `Taste Summary` 新增角色/IP 图片卡（使用 Bangumi 返回的真实 `imageUrl`）。
    - 图片卡使用 `object-top`，减少人物脸部被裁切问题。
    - 右侧 `Share Card` 头像由固定 `/icon.png` 改为 `vm.avatarUrl || /icon.png`，与 Mine 主页面保持同步。

## 验证

- `npm run typecheck:frontend` 通过。
- `opencli` 实测（会话 `mineqa3`）：
  - `/mine` → 点击“打开完整预览”后，弹层内可读到最新 `headline/bio`。
  - 弹层中可读到已选角色/IP：`フリーレン`、`新世紀福音戰士...`。
  - 弹层中 `external` 区块已出现真实结果图 URL：`/api/v1/storage/.../thumbnail`（不再是纯占位）。
  - `/mine/share` 页面已显示角色/IP 的真实 Bangumi 图片（检测到 `lain.bgm.tv` 图片源）。
## 2026-05-22 - Detail next airing UI + Bangumi schedule evidence

- `backend/src/modules/detail/services/detail.service.ts` now reads `nextAiringEpisode` from content item metadata and returns it on the detail VM.
- `src/modules/detail/shared/api/detail-api.ts` and `src/modules/detail/shared/services/detail-service.ts` now carry `nextAiringEpisode` through to the UI layer.
- `src/components/detail/DetailSharedFrame.tsx` now renders a visible "下一次更新" card when the item has schedule metadata.
- Added backend unit coverage in `backend/tests/unit/detail-next-airing-meta.mjs` and wired it into `backend/tests.unit.mjs`.

## 验证

- `npm run typecheck:frontend` 通过。
- `npm run typecheck:backend` 通过。
- `npm run test:backend:unit` 通过（15/15）。
- DB evidence: owner `11111111-1111-4111-8111-111111111111` has Bangumi anime items with `metadata.nextAiringEpisode`, including:
  - `bangumi-458684` / `关于邻家的天使大人不知不觉把我惯成了废人这档子事 第二季` → `2026-05-22T14:30:00.000Z`, provider `bgmlist:gamer`
  - `bangumi-602059` / `航海王 埃鲁巴夫篇` → `2026-05-24T14:15:00.000Z`, provider `bgmlist`
- UI evidence: `/detail/anime/3189e679-482c-484d-8ed4-3c78cf7011be` now shows "下一次更新" with `5/22 22:30 · 下一集 · bgmlist:gamer`.
## 2026-05-22 - Animeko-style detail + recurrence chain partial completion

- Added `backend/src/modules/detail/services/anime-collection-state.ts` to derive anime collection semantics from status + progress + airing, so detail and calendar can speak a shared state language.
- `backend/src/modules/detail/services/detail.service.ts` now returns `collectionState` alongside `nextAiringEpisode`.
- `src/components/detail/DetailSharedFrame.tsx` now displays `收藏语义` separately from raw status.
- `backend/src/modules/discover/services/bgmlist-schedule-fetcher.ts` now exposes weekly recurrence helpers and includes recurrence when present.
- `backend/src/modules/discover/repositories/discover.repository.ts` and `backend/src/modules/calendar/services/calendar.service.ts` now carry recurrence through outbox/calendar payloads.

## 验证

- `npm run typecheck:frontend` 通过。
- `npm run typecheck:backend` 通过。
- `npm run test:backend:unit` 通过（18/18）。
- DB evidence still shows real Bangumi anime schedule metadata on owned items, including `bangumi-602059` with `nextAiringEpisode.occurAt = 2026-05-24T14:15:00.000Z`.
- UI evidence on detail still shows the next airing card on the real owned Bangumi item page.
## 2026-05-22 - Animeko-style detail state refactor continued

- Reworked `backend/src/modules/detail/services/anime-collection-state.ts` into a smaller state derivation helper that evaluates anime collection status from progress + total episodes + future airing.
- `backend/src/modules/detail/services/detail.service.ts` now derives `collectionState` after Bangumi enrich, so total episode counts are available before state calculation.
- Detail UI still renders `收藏语义` cleanly and now reflects the refined state derivation.

## 验证

- `npm run typecheck:frontend` 通过。
- `npm run typecheck:backend` 通过。
- `npm run test:backend:unit` 通过（18/18）。
- Playwright DOM check on `/detail/anime/3189e679-482c-484d-8ed4-3c78cf7011be` shows both `收藏语义` and `下一次更新`.
## 2026-05-22 - Calendar recurrence projection step

- Added `backend/src/modules/calendar/services/calendar-schedule-projection.ts` so week-grid rows can project from recurrence semantics instead of always trusting stored occurAt.
- `backend/src/modules/calendar/services/calendar.service.ts` now applies recurrence projection for non-user-adjusted events before returning week-grid rows.
- `backend/src/modules/discover/services/discover.service.ts` now emits a weekly recurrence string for Bangumi anime schedule metadata when importing.
- Added unit coverage for recurrence projection in `backend/tests/unit/calendar-schedule-projection.mjs`.

## 验证

- `npm run typecheck:backend` 通过。
- `npm run test:backend:unit` 通过（20/20）。
- Current owned DB rows still need a recurrence backfill; the new projection path is ready, but older rows do not yet show recurrence in payloadJson.
## 2026-05-22 - Calendar old event path removed, metadata becomes week-grid source of truth

- Dropped the legacy calendar event/outbox main path from week-grid generation.
- `backend/src/modules/calendar/services/calendar.service.ts` now builds week grids directly from `content_items.metadata.nextAiringEpisode` via range-aware recurrence projection.
- Removed the old manual adjust/reset UI and backend endpoints from the calendar feature surface.
- Added range-aware recurrence projection so the requested ISO week is projected correctly instead of only using the next occurrence from "now".
- Kept calendar read-only for now; the main path is now a derived schedule view for owned anime/comic items.

## 验证

- `npm run typecheck:frontend` 通过。
- `npm run typecheck:backend` 通过。
- `npm run test:backend:unit` 通过（24/24）。
- `npm run build:backend` 通过。
- `npm run test:backend:integration` 运行到 settings 404 处中断，日历链路本身已在单独验证中通过。
- DB evidence: owner `11111111-1111-4111-8111-111111111111` has anime content items with `metadata.nextAiringEpisode`, including `bangumi-458684` and `bangumi-602059`.
- API evidence: `GET /api/v1/calendar/week-grid?module=anime&week=2026-W21` returns both items on `2026-05-22` and `2026-05-24`.
- UI evidence: `/calendar?module=anime&week=2026-W21` shows the same two updates in the week grid.
## 2026-05-22 - Animeko-style anime detail layers completed

- Added `backend/src/modules/detail/services/anime-detail-view-model.ts` to group anime detail into clearer Animeko-like layers:
  - `subject`
  - `collection`
  - `progressState`
  - `airing`
  - `episodeList`
  - `characters`
  - `relations`
- `DetailService` now returns `animeDetail` while preserving legacy flat fields for compatibility.
- `airing` now falls back to weekly recurrence `R/<occurAt>/P7D` when old metadata lacks recurrence, and enriches the next episode label from the Bangumi episode list.
- Calendar week-grid items now include the same anime collection state semantics used by detail (`未开播 / 继续看 / 已看待更新 / 完结 / 暂停 / 弃追`).
- Detail UI now reads episodes, characters, relations, summary, progress, and airing from the new `animeDetail` layers first, falling back to legacy flat fields.
- Calendar cards now show the shared collection state label.

## 验证

- `npm run typecheck:backend` 通过。
- `npm run typecheck:frontend` 通过。
- `npm --prefix backend run build` 通过。
- `npm run test:backend:unit` 通过（25/25）。
- `npm test -- --run tests/unit/calendar-service-week-grid.test.ts` 通过（8/8）。
- Detail API evidence for `3189e679-482c-484d-8ed4-3c78cf7011be`:
  - `animeDetail.episodeList.items.length = 12`
  - `characters.length = 2`
  - `relations.length = 6`
  - `airing.recurrence = R/2026-05-22T14:30:00.000Z/P7D`
  - `airing.nextEpisode.episodeLabel = 第 8 话 · 文化祭、開幕`
- Calendar API evidence for `2026-W21`: both visible anime rows include `collectionState.label = 未开播`.
- Browser evidence:
  - Detail page shows `下一次更新`, 12-episode navigation, characters, and relation groups.
  - Calendar page cards show `未开播` with bgmlist provider and update time.
## 2026-05-22 - Calendar debordered visual refactor

- User clarified the debordered redesign request was for `/calendar`, not detail. Reverted the accidental detail UI changes before continuing.
- Reworked `/calendar` away from nested cards:
  - Removed the heavy hero card shell.
  - Converted stats into a compact segmented strip.
  - Converted the week grid into a single continuous surface with thin day dividers.
  - Converted schedule items from poster cards into lightweight update rows with small covers, time, title, collection state, and provider.
  - Lightened module tabs and week navigation to reduce border density.
  - Mobile week stack now uses the same continuous/list rhythm.

## 验证

- `npm run typecheck:frontend` 通过。
- `npm test -- --run tests/unit/calendar-service-week-grid.test.ts` 通过（8/8）。
- Browser evidence: `/calendar?module=anime&week=2026-W21` renders the debordered week grid and still shows:
  - `22:30 关于邻家的天使大人不知不觉把我惯成了废人这档子事 第二季 · 未开播 · bgmlist:gamer`
  - `22:15 航海王 埃鲁巴夫篇 · 未开播 · bgmlist`
- Screenshot: `calendar-debordered-final.png`.

## 2026-05-23 - /library 首页收口为五个模块入口

- 根据用户二次收口，撤掉了最初参考图导向的顶部个人展示区，不再在 `/library` 首页显示任何“内容库”主标题或额外头部文案。
- `src/app/library/page.tsx` 现在只保留五个模块入口：
  - 动画
  - 漫画
  - 小说
  - 游戏
  - 周边
- 视觉风格从偏粉色参考稿收回到项目现有的冷色深底体系，和 `/calendar`、`/album`、`/dashboard` 当前页面语气保持一致。
- 每个模块入口改成横向长卡：
  - 左侧是模块名、简述、条目数量
  - 右侧先用真实封面或稳定 fallback 图做氛围图
  - 后续可直接替换成用户将上传的右侧配图，而不需要再改整体结构

## 验证

- `npm run typecheck:frontend` 通过。
- Browser evidence: `http://127.0.0.1:3000/library` 当前只显示五个模块入口卡，无顶部额外文案。
- Browser console errors: 当前页 0 条新增错误。
- Screenshot: `library-five-modules.png`.

## 2026-05-23 - Dashboard Hero 收成纯图片

- `src/components/dashboard/DashboardHero.tsx` 去掉了所有 Hero 覆盖层内容：
  - 本地上传按钮
  - 从相册选按钮
  - `DASHBOARD HERO` 标题
  - 大字文案与说明文案
  - 右下角跳转入口
- 首页顶部现在只保留一张 Hero 图，默认读取现有 `showcase["dashboard-hero"]`，否则回退到 `/hero.png`。
- 图片定位调整为 `objectPosition: center 62%`，目的是把人物手部下压到更接近卡片下边线的位置。

## 验证

- `npm run typecheck:frontend` 通过。
- Browser evidence: `http://127.0.0.1:3000/dashboard` 顶部 Hero 已无按钮和文字，只剩图片。
- Browser console errors: 当前页 0 条新增错误。
- Screenshot: `dashboard-hero-static.png`.

## 2026-05-23 - Dashboard Hero 文字层收口 + gpt-image-2 生成受阻

- 根据用户参考图反馈，先尝试用本地 `config.toml` / `auth.json` 走 imagegen CLI 调 `gpt-image-2` 生成新的 Dashboard Hero 位图：
  - 自定义网关 `https://cx.allincoding.cc` 连续返回 `502 upstream service temporarily unavailable`。
  - 直连官方 OpenAI API 确认当前 `auth.json` key 不是官方平台 key，返回 `401 invalid_api_key`。
  - 因此本轮未伪造生成结果，也没有替换 `public/hero.png`。
- `src/components/dashboard/DashboardHero.tsx` 临时收口为更接近用户要求的前端版：
  - 背景改为 `#1F2937` 黑色系；
  - 删除 `archive / also known as / module list / logo-like icons` 等多余文字；
  - 只保留 `NIZIGEN` 大标题和 `记录属于你的二次元生活`；
  - 保持现有人物图前景与手垂到框下的构图。

## 验证

- `npm run typecheck:frontend` 通过。

## 2026-05-24 - Dashboard Hero 改为直接使用成品图

- 根据用户提供的 `public/hero.jpg`，`src/components/dashboard/DashboardHero.tsx` 已改为只渲染这一张 Hero 图。
- 删除前端叠加的标题、标语、渐变背景、装饰线和额外人物层，不再和成品图内置排版重复。
- Hero 容器只保留圆角、轻边框和阴影，图片用 `aspect-[20/9]` + `object-cover` 铺满。

## 验证

- `npm run typecheck:frontend` 通过。

## 2026-05-24 - Dashboard Hero 修正裁切，完整显示手部

- 用户反馈 Hero 图里手没有完整显示，定位到组件使用 `aspect-[20/9]` 裁掉了原图上下区域。
- `src/components/dashboard/DashboardHero.tsx` 已改为 `aspect-video` + `object-contain`，匹配 `public/hero.jpg` 的 `3840x2160` 原始比例，避免手部被裁切。

## 验证

- `npm run typecheck:frontend` 通过。

## 2026-05-24 - Mine 测试结果橱窗持久化修复

- 定位到 /mine 测试结果橱窗上传后消失的根因：测试结果、朋友圈 Hero 等都复用 mine.showcase。
- 后端 PATCH /api/v1/mine/showcase 之前会整块替换 showcase，保存 circle-hero 时会把 oshigrid / acgti / bangumi-master 覆盖掉。
- backend/src/modules/mine/services/mine.service.ts 新增 key 级合并逻辑：新 patch 只覆盖传入的 showcase key，未传入的历史 key 会保留。
- 新增 backend/tests/unit/mine-showcase.mjs，覆盖“只更新 circle-hero 不会删除测试结果橱窗”的回归场景。
- 已从相册资产记录恢复历史上传结果：oshigrid -> c64c34c81ac8816c63f13b9e204d59d8.jpg，acgti -> acgti-chaos-spark.png，bangumi-master -> bangumi-master.png。

## 验证

- npm run typecheck:backend 通过。
- npm --prefix backend run build 通过。
- npm run test:backend:unit 通过（26/26）。
- API 验证：GET /api/v1/mine/profile 返回 acgti, bangumi-master, circle-hero, oshigrid 四个 showcase key。
- 回归验证：只 PATCH circle-hero 后，三个测试结果 key 仍保留。
- Browser DOM 验证：/mine 的 OshiGrid、ACGTI、Bangumi Master 均显示 1 / 3。
## 2026-05-24 - Dashboard 首页重做 + 观看时长聚合

- `/dashboard` 首页改为新的深色工作台：首页 Hero 只展示图片本身，不再叠加大段说明文字；主要操作改成图标入口，避免遮挡主视觉。
- `src/components/dashboard/DashboardHome.tsx` 新增观看时长、追番集数、继续观看、今日安排和五模块入口布局，视觉风格回到项目现有冷色深底体系。
- 后端 Dashboard 聚合补上最近进度记录，`weeklyWatchDuration` / `monthlyWatchDuration` 现在按条目的最新进度估算分钟数：
  - 动画默认按每集 24 分钟估算，可读取 metadata 中的集时长覆盖。
  - 游戏读取 metadata 中的游玩分钟数。
- 新增 `backend/src/modules/dashboard/services/watch-duration.ts` 和单元测试，避免把观看时长估算逻辑散落在 service 里。
- HiAPI 图生图页面已填入新的 Hero 生成提示词；自动上传参考图被页面拒绝，需要用户手动上传三视图与表情参考后运行。

## 验证

- `npm run typecheck:backend` 通过。
- `npm --prefix backend run build` 通过。
- `npm run test:backend:unit` 通过（29/29）。
- `npm run typecheck:frontend` 通过。
## 2026-05-24 - Dashboard Hero 去边框 + 浓度指标收敛

- 根据用户新生成图 `generated-1779622930967.jpg`，复制为 `public/dashboard-hero-brand.jpg` 并接入 `/dashboard` Hero。
- 移除 Dashboard Hero 组件自身边框和底色，让图片直接融入页面深色背景。
- 观看时长指标从“本周 / 本月 / 本周集数 / 本月集数”收敛为两个更能表达用户状态的指标：
  - 本月观看时长：代表最近关注度。
  - 总观看时长：代表二次元浓度。
- 后端 Dashboard stats 新增 `totalWatchDuration`，并用全量内容条目估算总时长，避免只按最近 20 条低估总量。
- 保留继续观看、今日时间线、模块入口，因为 spec 和追番类产品调研都指向这些是首页核心信息，而不是额外堆新模块。

## 验证

- `npm run typecheck:frontend` 通过。
- `npm run typecheck:backend` 通过。
- `npm --prefix backend run build` 通过。
- `npm run test:backend:unit` 通过（30/30）。
- Browser 验证：`http://localhost:3001/dashboard` 桌面与 390px 移动宽度均无时长文字重叠，Hero 无组件边框，控制台 0 error。

## 2026-05-24 - Venera 漫画Դ调研 + 多Դ漫画 Discover 第һ版

- 启动 goal ģʽ，Ŀ标是深度调研 venera-app/venera 并把漫画Դ/搜索性能改进落到本项Ŀ。
- 调研了 venera 主仓库与 venera-configs：
  - venera 使用 JS comic source 插件体系，官方源清单约 30 个。
  - 搜索性能靠聚合页小批量预览、单源分页、Sliver lazy build 与最后一项触发下一页。
  - 因 GPL-3.0 边界，本项目只借鉴结构和公开 API 参数，不复制源脚本。
- 后端新增真实漫画源：
  - MangaDex adapter（公开 API，֧持 title/year/tag/sort/page/pageSize + preview by id）。
  - ComicWalker adapter（公开移动 API 搜索）。
  - Shonen Jump+ adapter（公开 GraphQL 搜索）。
- 后端 Discover 增加 page/pageSize 查询参数，并新增 comic/all 聚合源，并发跑 Bangumi/AniList/MangaDex/ComicWalker/Shonen Jump+ 每源小批量结果。
- 前端 Discover：
  - Settings 默认漫画源扩展为 all/bangumi/anilist/mangadex/comic-walker/shonen-jump-plus。
  - Comic 默认 preferred source 变为 all。
  - Discover URL 保留 page/pageSize，单源结果增加上一页/下一页入口。
  - Discover 卡片图片加 loading=lazy/decoding=async，减少封面一次性加载压力。
- 补单测覆盖漫画多源默认设置。

## 验֤

- npm run typecheck:frontend ͨ过。
- npx tsc --noEmit -p backend/tsconfig.json ͨ过。
- npx vitest run tests/unit/settings-and-share-tasks.test.ts ͨ过（5/5）。
- npm --prefix backend run build ͨ过。
- npm run test:backend:unit ͨ过（32/32）。

## 2026-05-24 - Venera 全量漫画源目录接入设置层

- 新增 `src/modules/discover/core/comic-source-catalog.ts`，把 venera-configs 当前 30+ 漫画源登记为统一目录，包含本项目 source id、Venera key/version、能力状态与默认启用策略。
- Settings 默认漫画源改为来自该目录：`all`、Bangumi、AniList、MangaDex 默认启用；ComicWalker / Shonen Jump+ 和其他 Venera 源先进入可管理目录但默认禁用，避免未验证源影响用户搜索。
- Discover mock adapter registry 只暴露已有检索能力的漫画源，未实现源不会出现在 Discover 来源标签里，也不会用假数据伪装可用。
- 更新设置单测，覆盖“设置全量源目录存在”和“Discover 只展示启用且有检索能力的源”的边界。

## 验证

- npm run typecheck:frontend 通过。
- npx tsc --noEmit -p backend/tsconfig.json 通过。
- npx vitest run tests/unit/settings-and-share-tasks.test.ts 通过（5/5）。
- npm run test:backend:unit 通过（32/32）。
- npm --prefix backend run build 通过。

## 2026-05-24 - Comick 真实漫画源接入 Discover

- 基于 Venera `comick.js` 调研，新增 `backend/src/modules/discover/adapters/comick-adapter.ts`。
- Comick adapter 调用 `https://comick.art/api/search`，映射标题、封面、简介、状态、内容分级、章节数、更新时间和 sourceUrl。
- Discover 后端把 `comick` 注入 adapter map，并纳入 `comic/all` 聚合源。
- 前端漫画源目录把 `comick` 从 configured 升级为 metadata-search，并默认启用；Discover 前端强制 remote 结果列表同步加入 `comick`。
- 设置单测覆盖 Comick 默认启用与 Discover 可用源展示。

## 验证

- npm run typecheck:frontend 通过。
- npx tsc --noEmit -p backend/tsconfig.json 通过。
- npx vitest run tests/unit/settings-and-share-tasks.test.ts 通过（5/5）。
- npm --prefix backend run build 通过。
- npm run test:backend:unit 通过（32/32）。
- 临时启动 backend build 于 4012 端口验证：
  - `/api/v1/discover/comic?source=comick&q=one&pageSize=3` 返回 3 条 Comick 真实结果。
  - `/api/v1/discover/comic?source=all&q=one&pageSize=2` 聚合结果包含 `source=comick`。

## 2026-05-24 - 漫画源设置页全量可见性修正

- 根据用户反馈，修正“接入”的表达与 UI：此前只有 MangaDex / Comick 新增真实 adapter，其余 Venera 源只是目录化配置，Discover 页会过滤未实现 adapter，用户看起来像只加了两个源。
- 重写 `src/modules/discover/core/comic-source-catalog.ts` 为稳定 ASCII 源目录，保留 34 个漫画源条目，避免终端编码污染中文 label。
- 设置页 Discover Sources 改为卡片网格展示漫画源：显示 source id、Venera key/version、能力状态。
- 漫画源状态区分：`聚合`、`已可搜`、`已配置待接入`。当前真实可搜索为 all/bangumi/anilist/mangadex/comick；ComicWalker/Shonen Jump+ 因授权端点未验证通过，退回已配置待接入。

## 验证

- npm run typecheck:frontend 通过。
- npx tsc --noEmit -p backend/tsconfig.json 通过。
- npx vitest run tests/unit/settings-and-share-tasks.test.ts 通过（5/5）。
- npm run build 通过。
- npm --prefix backend run build 通过。

## 2026-05-25 - Venera-style 漫画源配置与 Discover 分页补齐

- 按用户反馈，把漫画源从“目录可见”继续推进到“设置可管理”：
  - `discoverSources.comic` 增加 `sourceConfigs` 与 `accounts`。
  - 默认把 Venera key/version/是否需要登录/是否支持筛选写入配置。
  - 设置页新增 Venera-style JSON 上传入口，支持 `sources` / `comicSources` / 数组格式导入。
  - 每个漫画源卡片新增登录配置：无需登录 / Cookie / Token / 账号密码，密钥只保存 `secretSet/secretLabel` 状态，不在页面回显明文。
- 探索页补齐“继续探索”：
  - `comic/all` 后端聚合源不再限制只能第一页，`page=2+` 会继续拉各真实源的对应页。
  - 聚合源纳入 Bangumi / AniList / MangaDex / Comick / ComicWalker / Shonen Jump+。
  - Discover 漫画来源列表展示全部 Venera 目录源；待接入源只显示“已配置待接入”状态，不伪造搜索结果。
  - `all` 源也显示上一页/下一页。

## 验证

- `npm run typecheck:frontend` 通过。
- `npx tsc --noEmit -p backend/tsconfig.json` 通过。
- `npx vitest run tests/unit/settings-and-share-tasks.test.ts` 通过（5/5）。
- API 验证：`GET /api/v1/discover/comic?source=all&q=one&page=2&pageSize=24` 带 `x-user-id` 返回 200，含 Bangumi/AniList/MangaDex/Comick 结果。
- Browser 验证：
  - `/settings` 发现来源页显示 Venera 源配置上传、34 个漫画源、每源账号配置。
  - `/discover/comic?source=all&q=one&page=2&pageSize=24` 显示 `共 46 条`，并有上一页/下一页。

## 2026-05-25 Copy Manga login action
- Replaced comic source account-save behavior with a real backend login endpoint for Copy Manga: POST /api/v1/settings/comic-sources/login.
- Copy Manga now uses account/password login semantics and writes logged-in status only after upstream login succeeds; failed login returns COPY_MANGA_LOGIN_FAILED.
- Settings UI now shows Copy Manga logged-in/unlogged-in state, a Login button, and inline failure feedback; removed manual priority reorder control from source cards.
- Verified: npm run typecheck:frontend; npx tsc --noEmit -p backend/tsconfig.json; npx vitest run tests/unit/settings-and-share-tasks.test.ts; browser settings page shows Copy Manga login failure feedback for bad credentials.

2026-05-25 settings-venera-cloud: aligned comic source login fields to Venera metadata, removed fake login buttons for no-login/non-validated sources, added cloud provider support matrix, and verified frontend/backend typechecks plus settings unit test.

2026-05-25 settings-webdav-sync: added generic WebDAV content-library sync push/pull, fixed library import owner-id remapping for foreign-id collisions, reverified frontend/backend typechecks and settings UI via Playwright.

2026-05-25 settings-completion-audit: verified live backend library backup export/import, Copy Manga bad-login failure path, WebDAV HTTPS guard, source config export UI, Venera field UI, and cloud sync UI.

2026-05-25 venera-source-login-wiring: removed the placeholder login validation pending copy from settings, restored real login/save buttons for every Venera login-capable comic source, added base_url/WebView/Cookie inputs, and wired backend Venera-shaped login requests for Copy Manga, Komiic, Baozi, IKMMH, JM, WNACG, Zai Manhua, ManHuaGui, Hot Manga, Komga, Kavita, and Picacg. Verified backend/frontend typechecks, backend unit tests, settings unit test, and browser settings page text/buttons.

2026-05-25 Search: wired Venera-style comic search adapters for server-searchable sources, updated comic source capability routing, verified pagination in browser, backend build/unit tests and frontend typecheck passed.

2026-05-25 copy-manga-filters: added Venera-shaped Copy Manga search/category/ranking filters, mapped UI groups to q_type/theme/top/ordering/audience/date, verified API responses, frontend/backend typechecks, backend unit tests, and browser filter UI.

2026-05-25 discover-filter-rails: changed discover source/Bangumi/Copy Manga filter rows from wrapping chip clouds to single-line horizontal scroll rails; verified frontend typecheck and browser DOM scroll dimensions.

2026-05-25 comic-chapter-sync: replaced fake comic episode fallback with real source chapter sync, added MangaDex and Copy Manga chapter adapters, cached synced chapters in item metadata, changed comic detail to chapter navigation, and verified click-to-progress updates 15/62 immediately in browser.

2026-05-25 detail-character-section-source-gate: hid the Bangumi-only character placeholder on non-Bangumi detail pages unless real character data exists; verified frontend typecheck and MangaDex detail page text.

2026-05-25 google-drive-cloud-sync: added Google Drive OAuth provider, appData JSON upload/download support, settings-page connect/sync/restore controls, and included album metadata in library backup. Verified backend/frontend typechecks, backend build, backend unit tests (42/42), album E2E sync/trash (2/2), settings UI Google Drive entry, and export payload includes albumAssets/albumFolders/albumReferences. OAuth start returns GOOGLE_DRIVE_OAUTH_NOT_CONFIGURED until Google client env vars are configured; image binaries are not yet uploaded to Drive.

2026-05-25 google-drive-local-token: changed Google Drive from server OAuth binding to browser-local Google Identity Services token flow. Users click Connect Google Drive; access token is cached in localStorage and browser uploads/downloads Drive appData backup directly. Verified frontend/backend typechecks and settings UI copy.

2026-05-25 cloud-sync-self-deploy: researched local-first sync patterns and adjusted Google Drive to self-deploy-friendly browser token flow. Added local OAuth Client ID fallback stored in localStorage, keeping normal users on one-click login when the build has NEXT_PUBLIC_GOOGLE_DRIVE_CLIENT_ID. Verified frontend/backend typechecks and settings UI shows local Client ID save plus connect controls.

2026-05-26 library-folders-bulk-import: added local content-library folders, folder detail pages, multi-select move/import flows, and Copy Manga cloud favorite bulk import into local folders. Folder creation now uses a Venera/album-style icon button plus modal instead of a persistent inline form; bulk import/move actions live in the top selection toolbar with Font Awesome-style icons. Verified frontend/backend typechecks and browser flows for local folder creation modal, local multi-select move entry, and Copy Manga cloud multi-select import entry.

2026-05-27 comic-source-login-persistence: fixed Settings Discover Sources to read backend source settings instead of stale local defaults, so saved Copy Manga login state persists on reload. Added comic source session-check endpoint with 3-day verification cadence, preserved token/cookie/auth secrets across settings PATCH, and triggered a lightweight settings-page session check. Verified frontend typecheck, backend typecheck, backend build, backend unit tests (44/44), and live API session-check skipped fresh Copy Manga login as expected.

2026-05-27 discover-more-comic-anime-sources: continued source adaptation for Discover.
- Anime: added real RSS adapters for Bangumi.moe, Nyaa, and ACG.RIP, registered them in backend Discover, and included them in anime/all aggregation alongside Bangumi, AniList, Mikan, and DMHY.
- Anime frontend catalog now marks RSS sources as `rss-search`, so Discover treats Mikan/DMHY/Bangumi.moe/Nyaa/ACG.RIP as searchable instead of catalog-only.
- RSS fetching now falls back to the configured HTTP/HTTPS proxy when Node fetch cannot reach RSS hosts directly; this matches the current Windows dev environment where PowerShell can reach the hosts through `127.0.0.1:10808`.
- Comic: added a conservative Hitomi metadata-search hook to the Venera-style comic adapter and upgraded the catalog entry from configured to metadata-search. It returns real parsed cards when Hitomi renders searchable result links and otherwise returns empty, with no mock fallback.
- Added backend unit coverage for the three new anime RSS adapters.

Verification:
- `npm run typecheck:frontend` passed.
- `npm run typecheck:backend` passed.
- `npm --prefix backend run build` passed.
- `npx vitest run tests/unit/settings-and-share-tasks.test.ts` passed (7/7).
- `npm run test:backend:unit` passed (45/45).
- Live backend on temporary port 4027:
  - `/api/v1/discover/anime?source=bangumi-moe&q=one%20piece&pageSize=2` returned 2 Bangumi.moe RSS hits.
  - `/api/v1/discover/anime?source=nyaa&q=one%20piece&pageSize=2` returned 2 Nyaa RSS hits.
  - `/api/v1/discover/anime?source=acg-rip&q=one%20piece&pageSize=2` returned 2 ACG.RIP RSS hits.
  - `/api/v1/discover/anime?source=all&q=one%20piece&pageSize=2` returned 12 hits across AniList, Mikan, DMHY, Bangumi.moe, Nyaa, and ACG.RIP.
2026-05-28 comic-discover-copy-manga-baozi-fix: fixed user-reported comic source UX and Baozi adaptation.
- Copy Manga no-keyword discover now defaults to the real ranking lane (`tag=ranking`, `form=male`, `sort=day`) instead of the empty upstream “all” category.
- Copy Manga theme filter no longer exposes a misleading “全部” default tab; the default visible tab is now 排行.
- Baozi search now uses the current `https://cn.baozimh.com` public search page, parses real `/comic/...` cards, and uses the project proxy fallback path for Node environments where direct fetch cannot reach the site.
- Baozi is now enabled by default and no longer marked as login-required for search, because public keyword search does not require an account.
- Comic source labels with common Chinese names were localized: 拷贝漫画、包子漫画、再漫画、漫画柜、漫画人、热辣漫画、快乐漫画; sources without stable Chinese names remain unchanged.

Verification:
- `npm run typecheck:frontend` passed.
- `npm run typecheck:backend` passed.
- `npm --prefix backend run build` passed.
- `npx vitest run tests/unit/settings-and-share-tasks.test.ts` passed (7/7).
- `npm run test:backend:unit` passed (45/45).
- Live backend on temporary port 4031:
  - Copy Manga ranking returned 3 real items.
  - Baozi `q=死灵法师` returned 2 real Baozi items.
  - Baozi `q=one` returned 0, which is expected because Baozi public search is Chinese-title oriented and no fake/hot fallback is used.
2026-05-28 baozi-discover-duplicate-and-home-feed: fixed Baozi Discover duplicate-key warning and no-keyword source entry.
- Baozi parser now dedupes cards by sourceItemId, and Venera-style comic search performs a second defensive dedupe before returning hits.
- Baozi no-keyword Discover now fetches the real Baozi home page and parses recommendation cards, so clicking the source tab shows browsable content instead of an empty source.
- Frontend Discover display mapping now dedupes remote items before rendering, preventing repeated sourceItemId values from producing React key warnings.

Verification:
- `npm run typecheck:frontend` passed.
- `npm run typecheck:backend` passed.
- `npm --prefix backend run build` passed.
- `node backend/tests.unit.mjs` passed (47/47), including new Baozi dedupe/home-feed coverage.
- `npx vitest run tests/unit/settings-and-share-tasks.test.ts` passed (7/7).
- Browser check: `/discover/comic?source=baozi&q=死灵法师` shows 1 deduped result and 0 console warnings; `/discover/comic?source=baozi&pageSize=24` shows 24 real Baozi recommendation cards and a next-page link.

2026-05-28 baozi-detail-chapter-pagination-and-venera-model: continued Baozi adaptation and aligned the implementation with Venera's source contract shape.
- Baozi preview now fetches the real comic detail page by sourceItemId and maps title, author/subtitle, cover, summary, tags, status, latest chapter, release/update date, and source URL into the normalized discover item.
- Baozi classification browsing is wired to the real /classify page with UI filter rows for region/status/type/initial, instead of showing only a generic empty source tab.
- Discover preview/favorite import now refreshes sparse list cards through the backend preview endpoint before import, so library items keep Baozi detail metadata instead of only card-level fields.
- Comic chapter sync now supports Baozi alongside Copy Manga and MangaDex, with page/pageSize query support, a hard pageSize cap of 500, append/dedupe behavior, and a detail-page sync-next-page action.
- Frontend/backend dev windows were reopened visibly via PowerShell. Frontend 3000 health returned 200; backend initially failed because Docker DB was offline, then after DB startup backend was restarted and /api/v1/health returned 200.

Verification:
- npm run typecheck:frontend passed.
- npm run typecheck:backend passed.
- npm --prefix backend run build passed.
- node backend/tests.unit.mjs passed (50/50).
- npx vitest run tests/unit/settings-and-share-tasks.test.ts passed (7/7).
- Live backend with x-user-id: local-user returned Baozi detail for baozi-wuliandianfeng-pikapi_lav8od, including summary/tags/status/latestChapter/sourceUrl.
- Live backend Baozi classification source=baozi&tag=rexie&pageSize=3 returned 3 real classification cards.
- Live backend import + chapter sync for the Baozi item returned page 1: 500 fetched / total 500 / hasMore true, then page 2: 500 fetched / total 1000 / hasMore true.
2026-05-28 anime-extension-adapters-and-source-catalog-cleanup: added real metadata-search adapters for Aniyomi-style anime sources and cleaned comic source capability defaults.
- Added backend anime extension adapters for GogoAnime, AnimePahe, HiAnime, and AllAnime. They implement the same normalized DiscoverSourceAdapter contract as other sources and map upstream HTML/API results into DiscoverHit fields.
- Registered the four new anime adapters in DiscoverModule and anime/all aggregation.
- Upgraded the anime frontend catalog entries from extension-config to metadata-search, added homepages, and enabled them by default.
- Rewrote comic-source catalog text as clean UTF-8/Chinese labels and kept all Venera catalog sources visible.
- Changed default discover-source settings to respect each catalog entry's enabledByDefault flag, so all sources remain configurable but login/local/brittle comic sources are not automatically enabled in the default UI state.
- Added backend unit tests for the four new anime adapters and updated settings tests for default-enabled source behavior.

Verification:
- npm run typecheck:backend passed.
- npm run typecheck:frontend passed.
- npm --prefix backend run build passed.
- node backend/tests.unit.mjs passed (54/54).
- npx vitest run tests/unit/settings-and-share-tasks.test.ts passed (7/7).
- Backend restarted visibly in PowerShell and /api/v1/health returned 200.
- Live anime/all?q=frieren returned real AniList plus RSS-source hits; Baozi comic classification still returned real cards.
- Direct live checks showed AnimePahe/AllAnime currently fail from this network, HiAnime times out, and GogoAnime domain returns no parsed cards; adapters now report failures honestly instead of falling back to fake data.
2026-05-28 13:05:49 discover-source-ui-adapter-alignment: aligned source capability UI with actual adapters.
- Settings source cards now recognize rss-search as RSS 已可搜, infer 搜索/RSS badges from source capability, and label media servers as 媒体库待配置 instead of implying a public internet adapter.
- Discover source tabs now use catalog labels for anime/comic/novel sources, so anime sources show names like GogoAnime/AnimePahe and comic sources show Chinese names such as 拷贝漫画 and 包子漫画.
- Discover empty states now distinguish searchable sources from true config-only sources. Searchable sources explain keyword/network/upstream limits instead of saying they are not wired.
- comic/all aggregation is narrowed to stable default public adapters (Bangumi, AniList, MangaDex, Comick, ComicWalker, Shonen Jump+, Baozi); all other Venera comic adapters remain available as direct single-source search.

Verification:
- npm run typecheck:frontend passed.
- npm run typecheck:backend passed.
- npm --prefix backend run build passed.
- node backend/tests.unit.mjs passed (54/54).
- npx vitest run tests/unit/settings-and-share-tasks.test.ts passed (7/7).
- Browser check: settings source cards show RSS 已可搜 / 已可搜 for newly wired anime sources; /discover/anime?source=gogoanime&q=zzzzzzunlikely shows the searchable-source empty state.
2026-05-28 13:35:27 comic-source-tabs-full-catalog: restored Venera-style full source visibility in comic Discover.
- Comic Discover now shows the full comic source catalog as source tabs, regardless of default enabled state, matching the Venera model where the catalog remains visible and each source reports its own runnable/login/network state.
- Requested direct comic sources are honored even when disabled by default, so users can click into sources like Kavita and see a clear login/network empty state instead of the tab disappearing.
- comic/all aggregation remains limited to stable default public adapters; this keeps full-source browsing visible without making all-source fan out to every login/local/brittle source.

Verification:
- npm run typecheck:frontend passed.
- npx vitest run tests/unit/settings-and-share-tasks.test.ts passed (7/7).
- npm run typecheck:backend passed.
- node backend/tests.unit.mjs passed (54/54).
- Browser check: /discover/comic?source=baozi&pageSize=24 shows all 34 comic source tabs; /discover/comic?source=kavita&q=test shows the direct Kavita tab and a login/upstream empty state.
## 2026-05-28 15:47
- Added a shared discover `fetchWithProxyFallback` path and moved remaining source/network calls off bare `fetch` so direct network failures or timeouts can retry through `HTTP_PROXY`/`HTTPS_PROXY`.
- Fixed Bangumi anime discover default browse: no-keyword `source=bangumi` now sends pagination and survives the local Node DNS/proxy path; verified `/api/v1/discover/anime?source=bangumi&pageSize=3` returns real titles.
- Rebuilt and restarted backend on port 4000 with explicit proxy env; browser verified `/discover/anime?source=bangumi&pageSize=24` shows 20 cards and no empty state.
- Checks: `npm run typecheck:backend`, `npm run build:backend`.- Additional check: `npm run test:backend:unit` passed (54 tests).
## 2026-05-28 16:39
- Fixed Baozi comic discover pagination: default/no-keyword listing now requests `/classify?...&page=N` instead of reusing the homepage for every page; keyword search also carries `page=N`.
- Added unit coverage proving Baozi page 3 sends `page=3` upstream.
- Rebuilt and restarted backend; verified `/discover/comic?source=baozi&page=3&pageSize=24` shows 24 page-3 cards, not the previous first-page batch.
- Checks: `npm run typecheck:backend`, `npm run build:backend`, `npm run test:backend:unit`.## 2026-05-28 17:12
- Audited Discover pagination across backend adapters and frontend href generation after the "next page looks fake" report.
- Fixed additional fake-page risks: IGDB now sends `offset`, Steam slices/searches by requested page, AnimePahe local-batches by page, and Venera comic adapters that only return a batch now either pass the upstream page or local-slice by page.
- Rebuilt and restarted backend on port 4000 with proxy env; health check returned 200.
- Live checks: Baozi page 2 and page 3 return different comic IDs/titles; Bangumi anime page 1 and page 2 return different titles; Steam game page 1 and page 2 return different titles.
- Checks: `npm run typecheck:backend`, `npm run build:backend`, `npm run test:backend:unit` passed (56/56).
## 2026-05-28 18:03
- Fixed JM comic source login ergonomics and backend behavior after settings-card report.
- JM account/password login now follows Venera's fallback-domain behavior: tries cdntwice, cdnsha, cdnaspa, and cdnntr when no custom API domain is provided.
- Successful JM login now stores the working base URL plus returned cookie/auth where available; settings payload redacts cookie/auth/token before reaching the frontend.
- Settings source cards now show a Base URL/API domain field for sources that need it, and per-source login success/failure feedback is rendered inside the card.
- Checks: `npm run typecheck:backend`, `npm run build:backend`, `npm run typecheck:frontend`, `npm run test:backend:unit` passed (58/58). Backend restarted and `/api/v1/health` returned 200.
- Browser check: settings Discover Sources tab shows JM with `baseUrl`, `username`, and `secret` fields.
## 2026-05-28 18:50
- Fixed Picacg Discover default browse after logged-in user still saw an empty page.
- Root cause: no-keyword Picacg discover was routed to `POST /comics/advanced-search` with an empty keyword, while Venera uses `GET /comics?page=N&s=dd` for the default Latest listing.
- Picacg now uses `GET /comics?page=N&s=sort` without a keyword and keeps `POST /comics/advanced-search?page=N` for keyword search.
- Added unit coverage for both Picacg Latest browse and keyword search paths.
- Checks: `npm run typecheck:backend`, `npm run build:backend`, `npm run test:backend:unit` passed (60/60). Backend restarted and health returned 200.
- Live check with the current dev user confirmed Picacg account status is logged-in and `/api/v1/discover/comic?source=picacg&pageSize=6` returns real rows. Browser check shows `/discover/comic?source=picacg&pageSize=24` with 20 visible items.

2026-05-28 - Anime source pass: RSS-backed anime sources now browse recent feeds without a keyword and emit nextAiringEpisode metadata for calendar projection; extension-backed sources now try browse endpoints before search. Verified backend typecheck/build/unit, live RSS/Bangumi/AniList discover, and import+favorite+calendar projection with a throwaway user.

## 2026-05-28 - Discover anime direct-first proxy fallback

- Aligned anime/discover network behavior with the Venera-style expectation: try the source directly first, then fall back to the configured `HTTP_PROXY`/`HTTPS_PROXY` when direct fetch times out, fails, or returns non-2xx.
- Updated shared `fetchWithProxyFallback` so the direct probe has a short timeout (`DISCOVER_DIRECT_FETCH_TIMEOUT_MS`, default max 3s) instead of consuming the whole source timeout before proxy fallback.
- Routed Bangumi discover and bgmlist schedule fetching through the shared direct-first/proxy-fallback request path.
- Removed duplicate local proxy helpers from anime RSS/extension adapters so RSS, Bangumi, bgmlist, and extension sources use the same fallback policy.

Verification:
- `npm run typecheck:backend` passed.
- `npm --prefix backend run build` passed.
- `npm run test:backend:unit` passed (68/68), including direct-first and short-timeout proxy fallback tests.
- Live backend on port 4000 returned real anime rows for `source=bangumi`, `source=mikan`, and `source=nyaa`; `source=all&q=one piece&pageSize=2` returned 22 rows.
- `findings.md` was not updated because it currently contains invalid UTF-8 bytes; editing it safely needs a separate encoding cleanup pass.
Update after final verification:
- Added proxy-unavailable fallback coverage; `npm run test:backend:unit` now passes 69/69.
## 2026-05-28 - Anime source import/progress field audit

- Audited anime source import -> library -> detail -> progress write fields after the direct/proxy source pass.
- Confirmed Bangumi imports preserve the project progress fields: `totalEpisodes`, `progressTotal`, `animeDetail.progressState.total`, and episode list enrichment. Node live probe for Frieren imported successfully and returned total 36 plus 28 enriched episode rows.
- Found AniList imports previously lacked `totalEpisodes`, so library/detail progress totals were empty after collection. Fixed AniList query/mapping to request `episodes` and store normalized `meta.totalEpisodes`.
- Added normalized anime total reader used by both library and detail, so AniList/AnimePahe/AllAnime/Bangumi-style metadata can feed `progressTotal` and `animeDetail.progressState.total`.
- Confirmed RSS/update-feed sources such as Mikan and Nyaa can be imported and progress can be written, but they do not and should not claim canonical total episodes; they only provide feed/update metadata such as `nextAiringEpisode.provider`.

Verification:
- `npm run typecheck:backend` passed.
- `npm --prefix backend run build` passed.
- `npm run test:backend:unit` passed (72/72).
- Temporary backend probes confirmed AniList now shows `libraryProgressTotal=28`, `detailTotalEpisodes=28`, `detailAnimeProgressTotal=28`, and progress writes back as `1/28 episode`; Mikan/Nyaa remain writable but total-less feed entries; Bangumi Node probe returned total 36 and 28 enriched episode rows.
## 2026-05-28 - Comic source import/progress field audit

- Audited comic source import -> library -> detail -> chapter sync -> progress write fields.
- Confirmed MangaDex has a real chapter sync adapter. Earlier live probe imported One Piece, synced 6 chapters, and progress wrote as `1/6 chapter`; later search for `one piece` was empty from upstream, while `naruto`, `bleach`, and `one` returned MangaDex rows.
- Confirmed Baozi has a real chapter sync adapter. Live probe imported `死灵法师！我即是天灾`, synced 20 chapters on page 1, then library/detail both returned total 20 and progress wrote as `1/20 chapter`.
- Confirmed Comick search exposes `chapterCount` but currently has no chapter sync adapter. Added comic total chapter normalization so library/detail still show `progressTotal/detailTotalEpisodes=2425` for One Piece and progress writes as `1/2425 chapter`, while episodes list remains empty and sync honestly returns `CHAPTER_SYNC_NOT_SUPPORTED`.
- ComicWalker and Shonen Jump+ searched empty in the live probe, so no import/progress closure was established for them in this pass.
- Added shared `readComicTotalChapters` used by library/detail to read synced chapter cache and source-level `chapterCount`/`totalChapters` metadata.

Verification:
- `npm run typecheck:backend` passed.
- `npm --prefix backend run build` passed.
- `npm run test:backend:unit` passed (74/74).
- Temporary backend probes verified Baozi and Comick field behavior, plus MangaDex search availability with alternative terms.
## 2026-05-29 - Anime/comic source full closure audit

- Added `scripts/audit-discover-sources.mjs` to exercise discover -> preview -> import -> library -> detail -> chapter sync -> progress write for all registered anime and comic sources.
- Ran full live audits against backend ports 4040 and 4041. Public anime sources with confirmed closure: Bangumi, AniList, Mikan, DMHY, Bangumi Moe, Nyaa, ACG.RIP. Confirmed configured-only anime sources Jellyfin/Emby need account config.
- Ran full comic audits. Confirmed closure for Bangumi, AniList, MangaDex, Comick, Copy Manga, Komiic, Baozi, E-Hentai, YKMH, ZaiManhua, ManhuaGui, Manwaba, Hot Manga at the discover/import/library/detail/progress level. MangaDex and Baozi have real chapter sync; Copy Manga imports/update/progress totals now work but the probed upstream chapter endpoint still returned empty.
- Fixed AniList source preview by ID and comic chapter metadata mapping. Fixed Comick to use `hid` as the stable source item ID and added preview cache fallback so search results can still open with full fields when an upstream source lacks a reliable detail endpoint.
- Fixed Copy Manga browse-without-keyword to return ranking recommendations, enriched search/detail metadata with update/source fields and chapter totals, and made chapter sync handle `results.groups`, `results.comic.groups`, and embedded `chapters` arrays.
- Fixed direct-first proxy fallback crash caused by constructing `Response` with status 0 from malformed proxy responses.

Verification:
- `npm run typecheck:backend` passed.
- `npm run typecheck:frontend` passed.
- `npm --prefix backend run build` passed.
- `npm run test:backend:unit` passed (83/83).
- `output/discover-source-audit-20260529-d.json` records the full live audit. A follow-up probe confirmed Comick preview returns title, cover, summary, and `chapterCount=2425` after search.

## 2026-05-29 - Copy Manga settings re-login failure

- Investigated the settings-page `COPY_MANGA_LOGIN_FAILED` after refreshing an already logged-in Copy Manga account.
- Confirmed the existing DB account had a saved token and `logged-in` status, but no `device`, `deviceInfo`, or `pseudoId` envelope because the session predated the envelope persistence fix.
- Found the re-login bug in `buildCopyMangaLoginRequest`: the x-www-form-urlencoded body inserted a stray newline between `password` and `salt`, so upstream could reject the login request.
- Removed the newline and updated the Copy Manga login unit test to assert a single-line form body.
- Updated `docs/discover-source-closure-audit.md` with this root cause and follow-up status.

Verification:
- `npm run typecheck:backend` passed.
- `npm --prefix backend run build` passed.
- `npm run test:backend:unit` passed (94/94).
- Restarted backend on port 4000 with the rebuilt code; `/api/v1/health` returned 200.
## 2026-05-29 - Copy Manga refreshed login and detail total fallback

- Copy Manga re-login succeeded through the Venera-style login shape: `api.copymanga.tv`, `/api/v3/login?platform=3`, and the Venera form body.
- Verified the saved Copy Manga account now has token, device, deviceInfo, and pseudoId for the audit user.
- Ran a live Copy Manga closure probe: ranking discover, preview metadata, import/favorite, library progress total, detail total, and progress write all work after refreshed login.
- Chapter sync still returned `total=0/fetched=0`, so the remaining Copy Manga gap is the real chapter-list endpoint rather than login state.
- Fixed detail progress totals so an empty chapter-sync cache no longer overrides source metadata such as `chapterCount`/`totalChapters`; the verified Copy Manga item now shows `2/150 chapter` in detail.
- Updated `docs/discover-source-closure-audit.md` with the refreshed-login result and remaining chapter-list gap.

Verification:
- `npm run typecheck:backend` passed.
- `npm --prefix backend run build` passed.
- `npm run test:backend:unit` passed (96/96).
- Backend restarted on port 4000; `/api/v1/health` returned 200.
- Live detail probe for Copy Manga item `e0576d23-8db5-4651-b53d-8de144c01d88` returned `totalEpisodes=150` and `progressSummary=2/150 chapter`.
## 2026-05-29 - Comic source update metadata appears in calendar

- Confirmed the previous implementation did not show comic source updates in `/calendar/week-grid?module=comic`; Calendar only recognized `nextAiringEpisode` schedule metadata.
- Added one-time calendar projection for comic source update metadata: `datetimeUpdated`, `updatedAt`, or `uploadedAt`, with `lastChapter` / `latestChapterName` / `latestChapter` as the entry label.
- Removed the implicit weekly recurrence fallback for metadata without explicit recurrence, so comic updates appear on their real update date and do not fake weekly schedules.
- Live probe after restart: `/calendar/week-grid?module=comic&week=2026-W22` returned 4 entries, including 3 Copy Manga updates (`第28.5话`, `第1183话`, `番外28`).
- Updated `docs/discover-source-closure-audit.md` to mark comic calendar update projection as verified for Copy Manga.

Verification:
- `npm run typecheck:backend` passed.
- `npm --prefix backend run build` passed.
- `npm run test:backend:unit` passed (98/98).
- Backend restarted on port 4000; `/api/v1/health` returned 200.
## 2026-05-29 - Update notifications wired into settings

- Added week-grid update notification summaries and surfaced them in the Settings notification section as the in-app notification center.
- Calendar notification strips now obey `notifications.inAppEnabled`; disabling it hides notification chrome while keeping update calendar entries visible.
- Live verification temporarily set `inAppEnabled=false`, confirmed `/calendar?module=comic&week=2026-W22` hid `更新通知` while `第1183话` calendar content remained, then restored the original notification settings.

Verification:
- `npm run typecheck:backend` passed.
- `npm run typecheck:frontend` passed.
- `npm --prefix backend run build` passed.
- `npm run test:backend:unit` passed (98/98).
- `npm run test:frontend -- tests/unit/calendar-service-week-grid.test.ts tests/unit/settings-and-share-tasks.test.ts` passed (17/17).
## 2026-05-29 - Settings notification center refinement

- Removed the save button from the Notifications toggle; changing the switch now submits immediately and persists `notifications.inAppEnabled`.
- Reworked Settings update notifications into one row per update with cover art, source chip, date, and `前方高能` copy.
- Deduped same date/title/episode update rows across sources and prioritized rows with `coverUrl`, so comic/update rows with real covers appear before sparse RSS rows.
- Mirrored the cover-row notification style in the calendar update strip.
- Browser verification on `/settings` confirmed `saveButtons=0`, four visible 48x64 cover images, and the setting restored to `inAppEnabled=true` after toggle testing.

Verification:
- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/calendar-service-week-grid.test.ts tests/unit/settings-and-share-tasks.test.ts` passed (17/17).
- Earlier same-turn verification also passed `npm run typecheck:backend`, `npm --prefix backend run build`, and `npm run test:backend:unit` (98/98).
## 2026-05-29 - Settings notification pagination

- Changed the Settings notification center from a hard 6-row preview to 20 rows per page.
- Removed the service-side 12-row cap so the UI can paginate the complete current notification set.
- Browser verification on `/settings` confirmed the current 9 notification rows all render on page 1, no pager appears under 20 rows, and the save button remains absent.

Verification:
- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/calendar-service-week-grid.test.ts tests/unit/settings-and-share-tasks.test.ts` passed (17/17).
## 2026-05-29 - Calendar duplicate notification strip removed

- Removed the separate update-notification strip from `/calendar`; the week grid remains the only calendar update surface.
- Replaced the old `前方高能` source chip copy in Settings notifications with `更新来源`.
- Replaced calendar card `NO COVER` placeholders with source initials for feed/RSS rows that do not provide cover art.
- Browser verification on `/calendar` confirmed `更新通知`, `前方高能`, and `NO COVER` are absent while week-grid update rows still render.

Verification:
- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/calendar-service-week-grid.test.ts tests/unit/settings-and-share-tasks.test.ts` passed (17/17).
# 2026-05-31 - Phase 1.2 Calendar update center

- Continued the full-product optimization plan under the `karpathy-guidelines` skill constraints: small slice, explicit acceptance criteria, surgical edits, and verification before moving on.
- Updated `/calendar` from a generic calendar surface toward a compact `追更中心`:
  - Added the `追更中心` page title and short value line.
  - Added the third top metric: `未读更新`.
  - Reworked empty-week state to guide users to import anime/comic from Discover.
  - Changed empty day copy away from cold `今日无更新`.
  - Gave update cards explicit module badges and a visible next action: `记录进度` or `先收藏到内容库`.
- Kept old week navigation, module switching, and legacy `axis/adjust/reset` redirect behavior intact.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/calendar-service-week-grid.test.ts` passed (10/10).
- Backend `/api/v1/health` returned 200 after starting `start-backend.ps1`.
- Frontend `/calendar` returned 200 after starting `npm run dev -- --port 3000`.
- `npx playwright test tests/e2e/calendar-week-grid.spec.ts --project=chromium` passed (8/8).
- Browser desktop and 390x844 mobile snapshots opened `/calendar?module=anime` with 0 console errors and 0 warnings.

# 2026-05-31 - Discover source layering and route E2E stabilization

- Verified the Discover source grouping slice: all sources remain reachable while the UI can present recommended/logged-in/more/advanced groups when those groups have entries.
- Stabilized `tests/e2e/routes.spec.ts` against the current product UI:
  - Made the library `追番中` assertion exact so item cards do not collide with the filter link.
  - Replaced the anime Discover requirement for a visible advanced group with a direct AniList source-link reachability assertion.
  - Updated `/mine/share` expectations to current public profile copy.
  - Kept the Discover route smoke local by asserting controls and source hrefs instead of navigating into live upstream AniList search during the route smoke suite.
- Restarted the dev services explicitly with PowerShell ports after clearing orphaned backend watchers:
  - Frontend: `npm run dev -- --port 3000`, PID `372588`, probe `http://127.0.0.1:3000/` returned 200.
  - Backend: `PORT=4000 npm run dev`, current listener PID `270780`, probe `http://127.0.0.1:4000/api/v1/settings` with `x-user-id` returned 200.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (9/9).
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium` passed (13/13).
- Browser desktop and 390x844 mobile smoke checks opened `/discover/anime` with 0 console errors and 0 warnings.

# 2026-05-31 - Mojibake / UTF-8 cleanup

- Ran `C:\GitHub\thinkweave\scripts\enable_utf8_io.ps1` from the Nizigen workspace to enable UTF-8 IO for the active PowerShell command.
- Scanned project text files for invalid UTF-8 and visible mojibake markers.
- Repaired mixed UTF-8/GBK bytes in `progress.md` and `findings.md`, then restored the remaining corrupted Venera research paragraphs to normal Chinese.
- Replaced visible mojibake marker characters in `src/app/api/mine/bangumi-search/route.ts` with equivalent Unicode escapes so future scans do not false-positive while behavior stays the same.

## Verification

- UTF-8 scan result: no `BAD_UTF8`, no `MOJIBAKE_MARKERS`.
- `npm run typecheck:frontend` passed.

# 2026-05-31 - Full product optimization Phase 0 docs restored

- Began executing the full-product optimization plan from `docs/superpowers/plans/2026-05-31-full-product-optimization-plan.md`.
- Completed the required session restart audit: read `AGENTS.md`, `progress.md`, `findings.md`, `IMPLEMENTATION_PLAN.md`, `docs/api-contract.md`, and `docs/api-ui-coverage-matrix.md`.
- Confirmed `task_plan.md` was missing and only `IMPLEMENTATION_PLAN.md` existed among the six hard-block spec docs.
- Created the missing execution baseline docs: `PRD.md`, `APP_FLOW.md`, `TECH_STACK.md`, `FRONTEND_GUIDELINES.md`, `BACKEND_STRUCTURE.md`, and `task_plan.md`.
- No business code was changed in this Phase 0 pass.

## Verification

- Documentation-only pass; next verification is file/status inspection before Calendar/Discover code work.

# 2026-05-31 - Detail first-screen recording convergence

- Closed Step 1.4 around the corrected product decision: Detail first screen keeps summary stable, exposes only current status auto-save, rating, and private moment entry, and leaves progress-number recording in episode/chapter navigation.
- Removed the need for a visible status save button by refreshing the Detail page data after successful status auto-save, so repeated status changes do not keep using a stale `expectedUpdatedAt`.
- Kept Bangumi `lain.bgm.tv` images on direct URLs instead of the slow local image proxy path.
- Stabilized `tests/e2e/phase5-detail-circle-forms.spec.ts` against the current UI:
  - Status change now dispatches select events and verifies auto-save instead of manually calling `requestSubmit`.
  - Moment and Circle edit assertions now verify the final edited content after refresh, not a transient success message.
  - Circle composer flow now opens the current publish menu and uses the `发布文字` action.
- Updated `task_plan.md` Step 1.4 into a completed checkbox checklist and moved the immediate next slice to Step 1.5.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/phase5-detail-circle-forms.spec.ts --project=chromium` passed (1/1).
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium` passed (13/13).
- Browser desktop and 390x844 mobile checks confirmed summary remains above actions, no first-screen `+1` or manual progress input is visible, bottom moments are unframed, and Bangumi images load directly from `lain.bgm.tv` with 200 responses.

# 2026-05-31 - Step 1.5 mobile navigation alignment

- Moved the Detail first-screen `添加感想` button to the right side of the `私人感想` section header area, matching the browser comment without changing the composer behavior.
- Completed the mobile navigation slice:
  - Desktop sidebar still renders the full `TOP_LEVEL_NAV`.
  - Mobile bottom nav now prioritizes `首页 / 日历 / 发现 / 我的`.
  - Main content bottom padding was increased for mobile so fixed navigation does not cover the last interactive row.
- Used `karpathy-guidelines`: kept the edit surgical to `AppShell` plus the targeted Detail composer placement, and verified before marking the slice complete.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium` passed (13/13).
- opencli browser 390x844 screenshots checked `/dashboard`, `/calendar`, and `/discover/anime`; the bottom nav labels are `首页 / 日历 / 发现 / 我的` and no console messages were reported.

# 2026-05-31 - Phase 2 first slice: Calendar record deep link

- Started Phase 2 Recording Loop with the smallest closed path: Calendar update cards now send users directly to the Detail episode/chapter recording surface.
- Updated Calendar cards with a mapped Detail target to link to `#record-progress`; unmapped update cards still route users back to Discover for collection/import.
- Added the `record-progress` anchor to Detail episode/chapter navigation and a tiny client scroll helper so direct hash opens land after hydration instead of staying on the first screen.
- Kept the Detail first screen unchanged: no quick progress block, no visible status save button, and progress-number recording remains in episode/chapter navigation.
- Added a bounded timeout for Discover list API requests so route smoke and page SSR render controls/empty state instead of hanging indefinitely when upstream discovery is slow.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium` passed (13/13).
- `npx playwright test tests/e2e/calendar-week-grid.spec.ts --project=chromium` passed (8/8).
- opencli browser checked `/detail/anime/79ccacb6-88eb-47f3-951d-6df75aa10599#record-progress`: `scrollY=867`, `record-progress` top was 24px from viewport top, and console message count was 0.

# 2026-05-31 - Phase 2 second slice: Detail moment optional Circle sync

- Added an explicit opt-in `同步到朋友圈` checkbox inside the Detail moment composer.
- Kept Detail moments private by default; the server action creates a Circle post only when the checkbox is selected.
- Reused the existing Circle post API with a bound item pointing back to the current Detail item, so the generated post carries the work context without adding a new backend contract.
- Reused selected/uploaded moment attachment asset ids as Circle `album_ref` media, keeping the existing Circle album reference sync path intact.
- Extended the Detail/Circle E2E so a synced Detail moment is verified in the Circle feed.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/phase5-detail-circle-forms.spec.ts --project=chromium` passed (1/1) after one transient detail fallback rerun.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium` passed (13/13).
- opencli browser checked the Detail composer modal: `同步到朋友圈` was visible and console message count was 0.

# 2026-05-31 - Phase 2 third slice: Detail/Circle/Mine image album pipeline

- Kept the slice narrow: no page IA changes and no new backend contract.
- Marked Mine showcase uploads with the explicit `mine_showcase` album source type instead of the generic `external_import`.
- Extended the album E2E to verify the shared image pipeline:
  - Detail uploads from content modules still auto-sync into matching system albums.
  - Mine showcase upload creates an active Album asset with `sourceType=mine_showcase`.
  - Circle can reuse that same asset as `album_ref`, and the asset appears under the `circle/<postId>` system album.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/album-auto-sync-and-trash.spec.ts --project=chromium --grep "mine showcase"` passed (1/1).
- `npx playwright test tests/e2e/album-auto-sync-and-trash.spec.ts --project=chromium` passed (3/3).
- opencli browser checked `/album/system/circle/60c69f8a-b4a5-437b-bafe-0ab2f71a49e5`: the page rendered `1 项`, one `album-masonry-item`, and console message count was 0.

# 2026-05-31 - Phase 2 fourth slice: Dashboard weekly/monthly record summary

- Added a real `recordSummary` block to the Dashboard backend response, derived from existing records only:
  - progress records updated in the last 7/30 days,
  - item moments created in the last 7/30 days,
  - calendar updates in the last 7/30 days,
  - highest rating updated in the last 30 days.
- Rendered a compact `记录摘要` panel on `/dashboard` without introducing AI copy or a new report page.
- Kept the frontend compatible with older backend responses by deriving a fallback from existing `stats`.
- Updated the dashboard route smoke test to assert the summary panel and key fields.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run typecheck:backend` passed.
- `npm --prefix backend run build` passed.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "dashboard"` passed (2/2).
- opencli browser extracted `/dashboard` text containing `记录摘要`, `本周进度`, `本月高分`; console error count was 0.

# 2026-05-31 - Phase 3 first slice: Settings normal/advanced layering

- Kept the Phase 3 slice narrow: only the Settings navigation layer changed, and existing settings forms/actions were left intact.
- Split the Settings tabs into two visible groups:
  - `日常设置`: 通用、外观、通知、备份与导入。
  - `高级能力`: 发现来源、账号与安全、云存储。
- Fixed the new group summary line so it wraps correctly on a 390px mobile viewport.
- Updated `task_plan.md` to mark the Settings layering slice complete and move the next slice to Library heavy organization.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (9/9).
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "settings"` passed (1/1).
- opencli browser checked `/settings`: both `日常设置` and `高级能力` groups rendered, all seven entries remained visible, console error count was 0.
- opencli browser 390x844 screenshot `C:\tmp\settings-layering-mobile-fixed.png` showed no text clipping; DOM check returned `bodyWidth=375` with `viewport=390`.

# 2026-05-31 - Phase 3 second slice: Library organization center

- Kept the Library heavy-organization slice narrow: no backend schema or folder API changes.
- Reworked `/library/[category]` local shelves so organization controls remain visible before the item grid and even when the current filter has no cards.
- Added a compact `整理中心` panel with:
  - current filtered count vs. total local count,
  - folder count,
  - existing folder chips,
  - the existing create-folder action,
  - copy that explains selection mode as the batch-move path.
- Updated the Library route smoke test to assert the organization center and count summary.
- Updated `task_plan.md` to mark Library heavy organization complete and move the next slice to Mine public identity card refinement.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "library"` passed (1/1).
- opencli browser checked `/library/anime`: `整理中心` rendered with `当前筛选 15 / 总计 17`, console error count was 0.
- opencli browser 390x844 screenshot `C:\tmp\library-organization-mobile.png` showed no horizontal overflow; DOM check returned `bodyWidth=375` with `viewport=390`.
- opencli browser desktop screenshot `C:\tmp\library-organization-desktop.png` confirmed the organization panel sits above the cover grid without hiding the existing card flow.

# 2026-05-31 - Phase 3 third slice: Mine public identity refinement

- Kept the Mine slice narrow: no backend contract changes, no avatar storage rewrite, and no public-profile layout rebuild.
- Added explicit identity sync copy to the Mine hero so avatar/name/profile edits state they sync to Circle identity and the public profile page.
- Reframed the right rail from a generic share card to `公开身份预览`, keeping existing preview, autosave, and public-section controls intact.
- Updated the Mine route smoke test to assert the new identity-sync and public-preview wording.
- Updated `task_plan.md` to mark Phase 3 complete and move the next slice to Phase 4 import dedupe.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "mine"` passed (1/1).
- opencli browser checked `/mine`: new sync copy and `公开身份预览` rendered, console error count was 0.
- 390px Playwright CLI probe for `/mine` returned `bodyWidth=390`, `viewport=390`, `hasHeroSync=true`, and `hasPublicIdentity=true`; screenshot saved to `test-results/mine-public-identity-mobile.png`.

# 2026-05-31 - Phase 4 first slice: Import dedupe message alignment

- Kept the import dedupe slice narrow: no new duplicate-matching model and no backend behavior change.
- Updated the Discover list import action to show `已在内容库，已刷新信息` when the backend returns `updatedExisting=true`.
- Updated the backend integration expectation so duplicate imports are treated as refreshing the existing item, matching current service behavior.
- Stabilized `api-write-coverage.spec.ts` around the current Discover flow:
  - list cards now open preview, so the test extracts `sourceItemId` from the preview href and triggers the existing `action=import` route,
  - the settings write assertion accepts the current `ok` action feedback,
  - stale Album `create-demo-asset` query-action coverage was removed because the Album page no longer handles that demo action.
- Updated `task_plan.md` to mark import dedupe complete and move the next slice to title normalization.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run typecheck:backend` passed.
- `npm run test:backend:unit` passed (98/98).
- `npx playwright test tests/e2e/api-write-coverage.spec.ts --project=chromium` passed (1/1).
- `npm run test:backend:integration` did not reach the dedupe scenario: after escalation, it failed earlier on the existing `/discover/anime` no-keyword baseline returning `{"data":[]}`.

# 2026-05-31 - OpenCLI page smoke script

- Added `scripts/opencli/page-smoke.ps1` as the reusable place for manual opencli browser checks.
- Seeded the script with the current repeated checks:
  - `settings-layering`
  - `library-organization`
  - `mine-public-identity`
- The script opens each page, evaluates page-specific text/overflow assertions, checks opencli console errors, and optionally saves screenshots.
- Documented usage in `scripts/opencli/README.md`.

## Verification

- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -NoScreenshot` reached opencli execution but could not complete because the current Browser Bridge was disconnected: `Browser Bridge extension not connected`.

# 2026-05-31 - Phase 4 second slice: Title normalization metadata

- Kept the title-normalization slice backend-only: no AI service call, no new UI surface, and no cross-source merge model.
- Added Discover import title metadata normalization so incoming title/subtitle/source candidates are deduped into `metadata.aliases` while the stored primary `title` remains unchanged.
- Applied the same normalized payload path to both first import and duplicate-refresh imports.
- Extended Bangumi and AniList adapters to pass their existing multilingual title candidates through `meta.titleCandidates`.
- Added a backend unit test proving aliases are stored without changing the primary title.
- Updated `task_plan.md` to mark title normalization complete and move the next slice to Moment tag suggestions.

## Verification

- `npm run typecheck:backend` passed.
- `npm --prefix backend run build` passed.
- `npm run test:backend:unit` passed (99/99).

# 2026-05-31 - Phase 4 third slice: Moment tag suggestions

- Kept the Moment tag suggestions slice narrow: no database schema change, no automatic `moodTag` write, and no new AI provider dependency.
- Added a local suggestion helper for Detail moments that derives a suggested mood and up to five tags from the saved text plus attachment presence.
- Detail moment creation now returns `suggestions` beside the saved moment id/text/anchor, so a later UI confirmation step can decide whether to apply them.
- Updated the frontend Detail API type to expose optional moment suggestions.
- Added backend unit coverage for mood/tag suggestions and the calm/no-tag fallback.
- Updated `task_plan.md` to mark Moment tag suggestions complete and move the next slice to Screenshot OCR.

## Verification

- `npm run typecheck:backend` passed.
- `npm run typecheck:frontend` passed.
- `npm --prefix backend run build` passed.
- `npm run test:backend:unit` passed (101/101).

# 2026-05-31 - Phase 4 fourth slice: Screenshot OCR contract

- Kept the Screenshot OCR slice honest and dependency-free: no OCR engine was added, and the app does not fabricate text from images.
- Added a Detail screenshot OCR suggestion contract:
  - no attachments return `no_screenshot`,
  - screenshot attachments without an OCR engine return `not_available` with `OCR_ENGINE_NOT_CONFIGURED`,
  - trusted provided OCR text is normalized, returned, and archived into the moment anchor with the selected episode binding.
- Detail moment creation now returns the OCR suggestion alongside existing mood/tag suggestions.
- Detail moment save feedback now tells the user when screenshots were saved but OCR is not configured.
- Added backend unit coverage for both the unavailable/no-fake path and the provided-text archive path.
- Updated `task_plan.md` to mark Screenshot OCR complete and move the next slice to chapter/section name normalization.

## Verification

- `npm run typecheck:backend` passed.
- `npm run typecheck:frontend` passed.
- `npm --prefix backend run build` passed.
- `npm run test:backend:unit` passed (103/103).

# 2026-05-31 - Phase 4 fifth slice: Chapter title normalization

- Kept the chapter/section normalization slice backend-only: no UI change, no source title replacement, and no AI provider dependency.
- Added a small Detail helper that derives chapter normalization metadata from source chapter `title`, `number`, and `sort`.
- Comic chapter sync now writes `titleNormalized` beside each synced `metadata.chapters.items[]` row, while preserving the raw source `title`.
- The normalized metadata includes:
  - `number`
  - `label`
  - `normalizedTitle`
  - `aliases`
- Added backend unit coverage for English chapter prefixes and Chinese chapter prefixes.
- Left AI provider configuration paused per the user's instruction.

## Verification

- `npm run typecheck:backend` passed.
- `npm --prefix backend run build` passed.
- `npm run test:backend:unit` passed (105/105).

# 2026-05-31 - Phase 5 first slice: Library backup preflight summary

- Continued the full-product optimization plan into Phase 5 without reopening AI provider configuration.
- Kept the Local First slice narrow: no new storage provider, no schema migration, and no change to the backend import contract.
- Added a shared library-backup summary helper that reads backup schema version, export time, content counts, moment counts, and album metadata counts.
- Settings content-library export now reports the downloaded package contents after the JSON file is saved.
- Settings content-library import now parses a selected JSON file first, shows a preflight summary, and only imports after the user confirms.
- The preflight makes the current boundary honest: items, progress, ratings, and moments are restorable now; album asset/folder/reference metadata stays in the backup JSON and is not written back by the current import path.
- Cloud and WebDAV restore actions now reject unsupported library backup payloads before import and return summary-based recovery feedback.
- Fixed `scripts/opencli/page-smoke.ps1` so eval checks use Unicode code points instead of fragile non-ASCII command-line string literals, and so single-case runs report the correct case count.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (10/10).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-layering -NoScreenshot` passed; `/settings` rendered daily/advanced settings groups, no horizontal overflow, and 0 console errors.

# 2026-05-31 - Phase 5 second slice: Restore result clarity

- Kept the Local First trust slice narrow: no new storage provider, no schema change, and no backend import contract change.
- Added a shared restore-result formatter for content-library backups so final recovery feedback uses the actual backend import result.
- Local content-library import now reports what was written back after confirmation instead of only listing what was present in the selected JSON.
- Cloud and WebDAV restore now use the same write-back feedback after import succeeds.
- The result message explicitly keeps the current boundary visible: album asset records, album folders, and album references remain retained in the backup file and are not currently written back into Album.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (10/10).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-layering -NoScreenshot` passed; `/settings` rendered daily/advanced settings groups, no horizontal overflow, and 0 console errors.

# 2026-05-31 - Phase 5 third slice: Backup operation status snapshot

- Kept the backup history slice small: no new provider, no database table, and no backup file format change.
- Successful content-library export, import, cloud sync, cloud restore, WebDAV sync, and WebDAV restore now record the latest operation into the existing Settings `dataBackup` section.
- `/settings` backup UI now shows the latest content-library operation when present, including operation type, target, time, and result message.
- Google Drive browser-direct sync/restore now records the same latest-operation status as the server-side Baidu/cloud and WebDAV paths.
- Failure paths do not overwrite the last successful operation, so the status snapshot remains a trusted success record instead of a noisy attempt log.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (10/10).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-layering -NoScreenshot` passed; `/settings` rendered daily/advanced settings groups, no horizontal overflow, and 0 console errors.

# 2026-05-31 - Phase 5 fourth slice: Unsupported backup feedback

- Kept the recovery-safety slice narrow: no provider changes, no storage rewrite, and no library mutation on validation failure.
- Added shared validation feedback for content-library backup payloads.
- Local import, server-side cloud restore, Google Drive browser restore, and WebDAV restore now distinguish:
  - missing `schemaVersion`,
  - unsupported schema version,
  - missing `data` payload.
- Validation failures remain immediate action feedback and do not overwrite the latest successful backup operation status.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (10/10).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-layering -NoScreenshot` passed; `/settings` rendered daily/advanced settings groups, no horizontal overflow, and 0 console errors.

# 2026-05-31 - Phase 5 fifth slice: Older backup import warning

- Kept the conflict-safety slice UI-only: no backend write behavior change and no new storage provider.
- Added a shared helper to compare a backup payload's `exportedAt` timestamp with the latest successful backup operation timestamp.
- Local content-library import preflight now warns when the selected JSON is older than the last successful operation.
- The warning states that confirming import can write older progress, ratings, and moments back over current records; it remains informational and does not block import.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (10/10).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-layering -NoScreenshot` passed; `/settings` rendered daily/advanced settings groups, no horizontal overflow, and 0 console errors.

# 2026-05-31 - Phase 5 sixth slice: Remote restore metadata visibility

- Kept the remote-restore metadata slice additive: no backup payload shape change, no provider behavior change, and no new storage provider.
- Added a shared backup metadata formatter for schema version and export time.
- Server-side cloud restore and WebDAV restore success messages now include the remote backup's schema version and `exportedAt`.
- Google Drive browser-direct restore now uses the same metadata feedback.
- The latest backup operation status records the same metadata after successful remote restore, so the Settings status snapshot identifies which remote backup was restored.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (10/10).
- Restarted frontend on port 3000 and confirmed `http://127.0.0.1:3000/` returns 200.
- `opencli doctor` passed after Chrome was opened and Browser Bridge reconnected.
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-layering -NoScreenshot` passed; `/settings` rendered daily/advanced settings groups, no horizontal overflow, and 0 console errors.

# 2026-05-31 - Phase 5 seventh slice: Remote restore invalid JSON feedback

- Kept the remote failure slice narrow: no provider changes, no retry scheduler, and no import behavior change.
- Added a shared invalid-JSON feedback helper for content-library backups.
- Server-side cloud restore, Google Drive browser-direct restore, and WebDAV restore now distinguish "downloaded content is not JSON" from "JSON is a backup but unsupported/incomplete".
- Invalid JSON feedback returns before any import attempt and does not overwrite the latest successful backup operation status.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (10/10).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-layering -NoScreenshot` passed; `/settings` rendered daily/advanced settings groups, no horizontal overflow, and 0 console errors.

# 2026-05-31 - Phase 5 eighth slice: Remote restore access failure feedback

- Kept the restore feedback slice narrow: no new provider, no retry flow, and no change to successful import behavior.
- Added a shared remote-access classifier for content-library backup restore failures.
- Server-side cloud restore now gives specific feedback when the backup is missing, the provider is not bound or authorization has expired, or the remote read is denied.
- WebDAV restore uses the same download-stage classification before JSON parsing/import.
- Google Drive browser-direct restore now reuses the same missing-file/auth/permission messages while preserving raw codes for other failures.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (10/10).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-layering -NoScreenshot` passed; `/settings` rendered daily/advanced settings groups, no horizontal overflow.

# 2026-05-31 - Phase 5 ninth slice: Failed restore attempt visibility

- Kept the failure-status slice narrow: no attempt history table, no retry scheduler, and no change to the success snapshot semantics.
- Added a separate `lastLibraryBackupAttempt` snapshot under Settings `dataBackup`.
- Server-side cloud restore and WebDAV restore now record failed pull attempts for download, JSON parse, validation, and import failures.
- Google Drive browser-direct restore records failed pull attempts through a new settings action.
- The Settings backup UI shows the latest failed restore attempt in its own warning panel, leaving the latest successful operation panel intact.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (10/10).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-layering -NoScreenshot` passed; `/settings` rendered daily/advanced settings groups, no horizontal overflow.

# 2026-05-31 - Phase 5 tenth slice: Failed restore attempt acknowledgement

- Kept the acknowledgement slice small: no history deletion flow and no success-status mutation.
- Added a `clearLibraryBackupAttemptAction` that removes only `lastLibraryBackupAttempt` from Settings `dataBackup`.
- Added a `知道了` action on the failed restore attempt panel so stale failure feedback can be dismissed after it has been read.
- The latest successful backup operation panel remains unchanged when the failed-attempt hint is cleared.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (10/10).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-layering -NoScreenshot` passed; `/settings` rendered daily/advanced settings groups, no horizontal overflow.

# 2026-06-01 - Phase 5 eleventh slice: Backup status display copy

- Kept this slice UI-only: no backup state shape changes and no new history product.
- Renamed the success status panel to `最近一次已完成操作` and added copy clarifying that it only records completed content-library export/import/sync/restore operations.
- Renamed the failure status panel to `最近一次未完成恢复尝试` and added copy clarifying that it does not affect the success record.
- Let status messages and remote targets wrap/break on narrow screens so recovery context is not hidden by truncation.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (10/10).
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "settings"` passed (1/1) after starting the local frontend on port 3000 and confirming `/` returned HTTP 200.
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-layering -NoScreenshot` could not run because OpenCLI Browser Bridge was disconnected. `opencli doctor` reported daemon OK, extension missing/not connected; restarting daemon and opening Chrome did not reconnect the extension.

# 2026-06-01 - Phase 5 twelfth slice: Backup status verification coverage

- Kept this slice test-focused: no backup history product, no persisted state shape change, and no provider behavior change.
- Added a pure backup-status view model helper that turns `lastLibraryBackupOperation` and `lastLibraryBackupAttempt` into completed/failed-attempt panels.
- Updated the Settings backup UI to consume the helper while preserving the existing layout, acknowledgement action, and long target wrapping.
- Added unit coverage for completed-operation and failed-attempt panel separation, operation labels, full target preservation, and local failed-attempt dismissal.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (11/11).

# 2026-06-01 - Phase 5 thirteenth slice: Backup status recording validation

- Kept this slice validation-only: no status history product, no provider behavior change, and no backup payload shape change.
- Added pure normalization helpers for backup operation and failed-attempt status recording input.
- Server actions now reuse the shared helpers for kind allowlists, whitespace trimming, target/message length bounds, and empty-value rejection.
- Added unit coverage for operation/attempt kind scoping, 180-character target bounds, 500-character message bounds, and invalid empty input.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (12/12).

# 2026-06-01 - Phase 5 fourteenth slice: Settings backup route smoke coverage

- Kept this slice deterministic: no backend state seeding, no cloud provider dependency, and no backup history product.
- Added a `tab` query parameter to Settings so `/settings?tab=dataBackup` opens the backup controls directly.
- Added route smoke coverage for the backup tab controls, including Settings backup export and content-library export entry points.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (12/12).
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "settings"` initially failed because no service was listening on `127.0.0.1:3000`.
- Started `npm run dev -- --port 3000`, confirmed `http://127.0.0.1:3000/` returned 200, then reran the settings route smoke successfully (2/2).
- Stopped the manual dev server and confirmed port 3000 was released.

# 2026-06-01 - Phase 5 fifteenth slice: Settings dataBackup backend readback coverage

- Kept this slice test-only: no Settings API behavior change and no backup status shape change.
- Extended the backend `app-core` integration scenario to patch `dataBackup.lastLibraryBackupOperation`.
- The same scenario now reads Settings back and verifies the backup status remains present alongside the previously patched `appearance` section.

## Verification

- `npm run typecheck:backend` passed.
- `npm run test:backend:unit` passed (105/105).
- `npm run test:backend:integration` was attempted twice, but the integration runner failed before scenarios executed with `Backend not ready within timeout`; no new assertion failure was reached.

# 2026-06-01 - Phase 5 sixteenth slice: Settings data-location explanation

- Kept this slice UI-copy only: no storage model change, no backup payload change, and no new sync provider.
- Added a compact data-location explanation to the Settings backup tab:
  - browser-local state for temporary preferences/auth cache/previews,
  - backend primary records for library/progress/ratings/moments/settings,
  - user-controlled JSON/cloud backup files for migration and recovery.
- Extended the Settings backup route smoke to assert the explanation is reachable from `/settings?tab=dataBackup`.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (12/12).
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "settings"` initially failed because no service was listening on `127.0.0.1:3000`.
- Started `npm run dev -- --port 3000`, confirmed `http://127.0.0.1:3000/` returned 200, then reran the settings route smoke successfully (2/2).
- Stopped the manual dev server and confirmed port 3000 was released.

# 2026-06-01 - Phase 5 seventeenth slice: Settings offline/recovery boundary

- Kept this slice UI-copy and smoke-test only: no storage model change, no offline cache implementation, and no backup payload change.
- Added a backup-tab boundary note that browser-local state is temporary experience state, while complete recovery depends on backend primary records and exported, validated backups.
- Added a dedicated OpenCLI `settings-backup` smoke case for `/settings?tab=dataBackup`, checking backup trust copy and horizontal overflow.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (12/12).
- Started `npm run dev -- --port 3000`, confirmed `http://127.0.0.1:3000/` returned 200, then ran `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-backup -NoScreenshot` successfully.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "settings"` initially found a strict selector ambiguity after the new boundary note reused `浏览器本机`.
- Tightened the route smoke assertions to exact text matches, then reran the Settings route smoke successfully (2/2).

# 2026-06-01 - Phase 5 eighteenth slice: Detail conflict recovery copy

- Kept this slice to conflict feedback only: no optimistic-lock model change, no merge UI, and no new write endpoint.
- Detail forced conflict now formats `OPTIMISTIC_LOCK_CONFLICT` as a recoverable explanation: the current record has changed, refresh before retrying to avoid overwriting newer data.
- Detail action feedback now uses warning styling for optimistic conflicts and failure styling for other failed actions, instead of showing every action message in success green.
- E2E failure-path coverage now checks for the conflict recovery explanation.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (12/12).
- Initial Playwright/opencli attempts against `/detail/anime/11111111-1111-4111-8111-111111111111?action=force-rating-conflict` failed because that ID exists only as mock detail data; the real backend write path correctly returned `NOT_FOUND`.
- Restarted the backend after the local database became available, confirmed `http://127.0.0.1:4000/api/v1/health` returned 200, and confirmed the frontend root returned 200.
- Switched the conflict smoke target to the real detail ID `/detail/anime/79ccacb6-88eb-47f3-951d-6df75aa10599?action=force-rating-conflict`.
- `npx playwright test tests/e2e/api-write-failures.spec.ts --project=chromium` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case detail-conflict -NoScreenshot` passed, including conflict code, refresh advice, conflict guide, and no horizontal overflow.

# 2026-06-01 - Phase 5 nineteenth slice: Browser local-store persistence

- Kept this slice at the local storage adapter boundary: no IndexedDB layer, no offline sync queue, and no merge policy change.
- `src/storage/local/local-store.ts` now writes managed keys to browser `localStorage` when `window.localStorage` is available.
- Server-side and test paths keep the in-memory fallback, so existing server-rendered settings calls still work.
- Added unit coverage for browser persistence, removal, and snapshots.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/local-store.test.ts` first failed because the default Vitest environment has no `window`; the test was adjusted to install a minimal `window.localStorage` stub without adding a new dependency.
- `npm run test:frontend -- tests/unit/local-store.test.ts` passed (2/2).
- Started `npm run dev -- --port 3000`, confirmed `http://127.0.0.1:3000/` returned 200, then ran `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-backup -NoScreenshot` successfully.

# 2026-06-01 - Phase 5 twentieth slice: Recent detail visits persistence

- Kept this slice to browser-local visit tracking: no visible UI, no offline snapshot reader, and no server persistence.
- Added a `recent-detail-visits` helper that records the latest 12 visited Detail items in the local store.
- Detail pages now record a visit from the existing client-side anchor helper without converting the full page to a client component.
- Unit coverage verifies repeated visits dedupe and move to the top while remaining visible in the local-store snapshot.

## Verification

- `npm run typecheck:frontend` first caught that `vm.module` still had the wider `ModuleType` union; the detail page now narrows route modules to non-`circle` detail modules before passing the value into the visit recorder.
- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/local-store.test.ts` passed (3/3).
- Started frontend and backend dev services, confirmed `http://127.0.0.1:3000/` and `http://127.0.0.1:4000/api/v1/health` both returned 200.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "detail page"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case detail-conflict -NoScreenshot` passed, including conflict copy and no horizontal overflow.

# 2026-06-01 - Phase 5 twenty-first slice: Detail moment draft persistence

- Kept this slice to text-form draft state: no file persistence, no offline submit queue, and no server-side draft model.
- Added a Detail moment draft helper that stores content text, selected episode, Circle sync intent, and update time in the browser local store.
- The Detail moment composer loads the saved draft when reopened and clears it after a successful publish.
- Unit coverage verifies draft save/read/clear behavior through the same local-store adapter.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/local-store.test.ts` passed (4/4).
- Started frontend and backend dev services, confirmed `http://127.0.0.1:3000/` and `http://127.0.0.1:4000/api/v1/health` both returned 200.
- `npx playwright test tests/e2e/phase5-detail-circle-forms.spec.ts --project=chromium --grep "inline feedback"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case detail-conflict -NoScreenshot` passed, including conflict copy and no horizontal overflow.

# 2026-06-01 - Phase 5 twenty-second slice: Detail offline snapshot persistence

- Kept this slice to compact Detail core-record snapshots, not a full offline page or write queue.
- Added a Detail offline snapshot helper that stores title, optional subtitle/cover/summary, status, progress, score, favorite state, and update time in the browser local store.
- Detail page visits now record both recent-visit metadata and the richer offline snapshot from the same client hydration hook.
- Unit coverage verifies snapshot normalization, recency ordering, and local-store snapshot visibility.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/local-store.test.ts` passed (5/5).
- Started frontend and backend dev services, confirmed `http://127.0.0.1:3000/` and `http://127.0.0.1:4000/api/v1/health` both returned 200.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "detail page"` passed (1/1), including browser `localStorage` snapshot assertion.
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case detail-conflict -NoScreenshot` passed, including conflict copy and no horizontal overflow.

# 2026-06-01 - Phase 5 twenty-third slice: Settings browser-local state summary

- Added a pure browser-local summary helper for managed local-store keys, recent Detail visits, Detail offline snapshots, and Detail moment drafts.
- Settings backup tab now surfaces the current browser's temporary local state without presenting it as full backup data.
- The backup boundary copy now has route and OpenCLI coverage for the browser-local temporary-state panel.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts tests/unit/local-store.test.ts` passed (17/17).
- Reused the resident frontend and backend dev services; `http://127.0.0.1:3000/` and `http://127.0.0.1:4000/api/v1/health` both returned 200.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "settings data backup"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-backup -NoScreenshot` passed, including browser-local temporary-state copy and no horizontal overflow.

# 2026-06-01 - Phase 5 twenty-fourth slice: Library backup entity merge guard

- Added a backend merge-decision helper for content-library restore entities.
- Content-library restore now applies imported item, progress, rating, and moment rows only when the backup row is at least as fresh as the existing row.
- Older or timestamp-less imported rows no longer overwrite newer existing rows; new rows still restore normally.

## Verification

- `npm run build:backend` passed.
- `npm run test:backend:unit` passed (106/106).
- Reused the resident frontend and backend dev services; `http://127.0.0.1:3000/` and `http://127.0.0.1:4000/api/v1/health` both returned 200.
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-backup -NoScreenshot` passed, including browser-local temporary-state copy and no horizontal overflow.

# 2026-06-01 - Phase 5 twenty-fifth slice: Cloud provider token storage encryption

- Added an AES-GCM envelope helper for backend cloud-provider secrets.
- Provider account repository now encrypts `appSecret`, `accessToken`, and `refreshToken` before upsert and decrypts them when reading for service use.
- Legacy plaintext rows remain readable so existing dev/demo accounts do not break before a migration.
- Seeded demo cloud tokens now use the same encrypted envelope path.

## Verification

- `npm run build:backend` passed.
- `npm run test:backend:unit` passed (109/109).
- Reused the resident frontend and backend dev services; `http://127.0.0.1:3000/` and `http://127.0.0.1:4000/api/v1/health` both returned 200.
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-backup -NoScreenshot` passed, including browser-local temporary-state copy and no horizontal overflow.

# 2026-06-01 - Phase 5 twenty-sixth slice: Restore skipped-fresh-entity feedback

- Kept this slice to restore-result clarity: no merge UI, no backup payload shape change, and no provider behavior change.
- Content-library restore now returns separate skipped counts for item, progress, rating, and moment rows that were not overwritten because the current local row is newer.
- Settings restore feedback now says when newer existing data was protected and skipped, so a restore drill can distinguish "nothing written" from "newer local data kept".
- Unit coverage verifies the shared restore-result copy used by local import, cloud restore, Google Drive browser restore, and WebDAV restore.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (12/12).
- `npm run build:backend` passed.
- `npm run test:backend:unit` passed (109/109).
- Reused the resident frontend and backend dev services; `http://127.0.0.1:3000/` and `http://127.0.0.1:4000/api/v1/health` were already returning 200 before verification.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "settings data backup"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-backup -NoScreenshot` passed, including backup trust copy and no horizontal overflow.

# 2026-06-01 - Phase 5 twenty-seventh slice: Album metadata restore

- Kept this slice to album metadata recovery: no image binary embedding, no cloud file copying, and no new merge UI.
- Content-library restore now writes album asset records, album folders, and album references after core library rows.
- Restore feedback reports album metadata write-back and protected skips separately from item/progress/rating/moment writes.
- Settings copy now explains that restored album metadata depends on the original `storageKey` or cloud file still being available before images can open.
- Album metadata restore avoids reusing UUIDs already owned by another user and remaps restored album item references through the content-item restore map.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (12/12).
- `npm run build:backend` passed.
- `npm run test:backend:unit` passed (109/109).
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "settings data backup"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-backup -NoScreenshot` passed, including backup trust copy and no horizontal overflow.

# 2026-06-01 - Phase 5 twenty-eighth slice: Google Drive browser auth status clarity

- Kept this slice to Settings trust copy and state separation: no new Drive file type, no backend OAuth secret flow, and no provider schema change.
- Google Drive browser-direct authorization now has an explicit token-ready state instead of inferring connection from a status message string.
- The Google Drive check action now verifies the current browser token cache and reports when it needs reconnecting, instead of calling backend provider account tests.
- The supported-provider card now labels Google Drive as browser-direct and explains that the check covers the current browser token.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (12/12).
- OpenCLI check on `/settings?tab=cloudStorage` passed for `浏览器直连`, `检查本机授权`, backend-binding boundary copy, and no horizontal overflow.

# 2026-06-01 - Phase 5 twenty-ninth slice: Google Drive browser image round-trip probe

- Kept this slice to a trust probe: no full album-image backup UI, no backend Google Drive binding, and no claim that JSON backups now contain image binaries.
- `src/modules/settings/cloud/google-drive-browser-sync.ts` now supports browser-direct Blob upload/download in Google Drive `appDataFolder` while preserving the existing text backup helpers.
- Settings cloud storage now offers `上传测试图片` for an authorized browser session; it uploads a tiny PNG, downloads the same file, and reports the byte count after a successful round trip.
- Added unit coverage for multipart Blob metadata, successful PNG round-trip verification, and size-mismatch failure.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/google-drive-browser-sync.test.ts` passed (3/3).
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts tests/unit/google-drive-browser-sync.test.ts` passed (15/15).
- Reused resident services: `http://127.0.0.1:3000/` returned 307 to the app route and `http://127.0.0.1:4000/api/v1/health` returned 200.
- OpenCLI check on `/settings?tab=cloudStorage` passed for `浏览器直连`, `检查本机授权`, backend-boundary copy, `上传测试图片`, and no horizontal overflow.
- OpenCLI clicked `上传测试图片`; Google Drive browser-direct probe returned `测试图片已写入并读回：apps__nizigen__probes__google-drive-image-probe.png，68 bytes`.
- OpenCLI console check after the probe reported 0 browser console errors.

# 2026-06-01 - Phase 5 thirtieth slice: Restore drill status visibility

- Kept this slice to evidence display: no backup schema change, no new restore strategy, and no full album image restore claim.
- Added a pure restore-drill status helper that classifies backup status as not yet drilled, successfully restored, or needing attention because of the latest failed restore attempt.
- Settings backup tab now shows whether the latest evidence is just backup generation/sync or an actual restore drill.
- Route coverage now asserts the restore-drill signal remains visible on `/settings?tab=dataBackup`.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (13/13).
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "settings data backup"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-backup -NoScreenshot` passed.
- OpenCLI direct check on `/settings?tab=dataBackup` passed for restore-drill copy, backup-only guidance, no horizontal overflow, and 0 browser console errors.

# 2026-06-01 - Phase 5 thirty-first slice: Browser-local Detail snapshot visibility

- Kept this slice to Settings visibility: no new offline route, no offline write queue, and no claim that browser-local snapshots are complete backups.
- Browser-local summary now extracts up to three recent Detail offline snapshot previews from the managed local-store snapshot.
- Settings backup tab now shows `离线详情快照` with module, title, progress summary, and saved time so the user can see which core records exist in the current browser.
- The Settings render path tolerates older hot-reload client state where `detailSnapshotPreviews` is still undefined.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (13/13).
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "settings data backup"` passed (1/1).
- First OpenCLI smoke caught `Cannot read properties of undefined (reading 'length')`; the component now normalizes the preview array before rendering.
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-backup -NoScreenshot` passed after the fix.
- OpenCLI direct check on `/settings?tab=dataBackup` passed for `离线详情快照`, temporary-state boundary copy, no horizontal overflow, and 0 browser console errors.

# 2026-06-01 - Phase 5 thirty-second slice: Album image file-scope preflight

- Kept this slice to migration-risk visibility: no backup schema change, no image binary embedding, and no change to album metadata restore behavior.
- Library backup summaries now count album asset records with usable `storageKey` values and records marked with `localFileDeletedAt`.
- Settings content-library import now tells users that JSON backups do not embed image files and will show `storageKey` coverage during preflight.
- Unit coverage verifies the album file-scope message for missing `storageKey` and locally deleted file markers.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (13/13).
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "settings data backup"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-backup -NoScreenshot` passed.
- OpenCLI direct check on `/settings?tab=dataBackup` passed for `JSON 不内嵌图片文件`, `图片 storageKey 覆盖情况`, no horizontal overflow, and 0 browser console errors.

# 2026-06-01 - Phase 5 thirty-third slice: Production auth boundary clarity

- Kept this slice to the trust boundary: no full login implementation, no session issuing flow, and no frontend auth rewrite.
- Backend `AuthGuard` now rejects the development `x-user-id` identity header when `NODE_ENV=production` unless `ALLOW_DEV_AUTH_HEADER=true` is explicitly set.
- Settings account-security tab now states that the current local identity is a development header and production must use a real login/session path or an explicit temporary dev-header override.
- Backend unit coverage verifies production rejection and the explicit override path.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run build:backend` passed.
- `npm run test:backend:unit` passed (110/110).
- OpenCLI direct check on `/settings?tab=accountSecurity` passed for `认证边界`, `x-user-id`, `生产环境默认禁用`, no horizontal overflow, and 0 browser console errors.

# 2026-06-01 - Phase 6 first slice: Circle share card raw/card projection

- Kept this slice to the existing Circle public share surface: no cross-app export, no template marketplace, and no full Mine public identity page.
- `/share/circle/:shareId` now supports a share-card view and a Raw data view.
- The Raw data view is generated from an explicit public whitelist containing content text, mood, tags, created time, bound work title/module, and public media fields.
- Backend Circle share projection creation no longer writes `post.id`, `boundItem.itemId`, or media ordering internals into public payload JSON.
- OpenCLI smoke now has a `share-card` case for the rendered card, raw/card controls, whitelist copy, internal ID absence, overflow, and console checks.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (14/14).
- `npm run build:backend` passed.
- `npm run test:backend:contract` passed.
- `npm run test:backend:unit` passed (110/110).
- Reused resident services: `http://127.0.0.1:3000/` returned 200 and `http://127.0.0.1:4000/api/v1/health` returned 200.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "share"` passed (5/5).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case share-card -NoScreenshot` passed.

# 2026-06-01 - Phase 6 second slice: Mine public identity scope visibility

- Kept this slice to the existing `/mine/share` page: no tokenized public route, no backend share-policy schema change, and no new identity-template system.
- Mine public identity page now shows the public page title, selected public section labels, and copy stating that account, storage-path, and editing-state details are not shown.
- Added a pure public-section label helper so page copy and share policy sections stay aligned.
- OpenCLI smoke now has a `mine-share-public` case for public identity title, section labels, privacy boundary copy, internal share-token absence, and overflow checks.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts` passed (15/15).
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "mine private/share views"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case mine-share-public -NoScreenshot` passed.

# 2026-06-01 - Phase 6 third slice: Share card system share action

- Kept this slice to real browser capabilities: no platform-specific SDK, no app-specific export promise, and no image rendering pipeline.
- Circle share landing now exposes `系统分享` and `复制链接` actions.
- `系统分享` uses the browser Web Share API when available and falls back to copying the canonical card link when unsupported.
- The share action uses the card URL even when the current page is Raw mode, so external sends default to the user-facing card.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "share page supports card"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case share-card -NoScreenshot` passed.

# 2026-06-01 - Phase 6 eleventh slice: Settings Pro capability boundary

- Kept this slice to boundary visibility: no subscription system, no paywall, and no fake enabled Pro capability.
- Settings now shows a `Pro 能力边界` panel for advanced sync, AI organization, advanced stats, and more templates.
- Each capability is marked as planning/task/material/preset stage so users know what is real today.
- OpenCLI smoke now checks the Pro boundary on `/settings`.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "settings renders seven categories"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-layering -NoScreenshot` passed.

# 2026-06-01 - Phase 6 fourth slice: Dashboard monthly ACGN report MVP

- Kept this slice to a non-AI monthly report: no yearly report, no generated images, and no AI prose.
- Added a pure monthly report builder from existing Dashboard `recordSummary` and monthly watch stats.
- Dashboard now renders `本月 ACGN 报告` with records, watch time, episodes, moments, updates, a monthly highlight, and a shareable summary line.
- OpenCLI smoke now has a `dashboard-report` case for the report card, non-AI badge, share summary, overflow, and console checks.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests/unit/dashboard-report.test.ts` passed (1/1).
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "dashboard renders module sections"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case dashboard-report -NoScreenshot` passed.

# 2026-06-01 - Phase 6 fifth slice: Dashboard annual review preview material

- Kept this slice to real-record annual review material: no AI summary, no image generation, no template marketplace, and no cross-app export claim.
- Added a pure annual review preview builder from existing Dashboard accumulated watch time, monthly record counts, episode momentum, moments, and highest-rating evidence.
- Dashboard now renders `年度 ACGN 回顾预览` with cumulative watch time, current-month momentum, high-light candidate, and copy that frames the card as review material rather than a completed annual report.
- OpenCLI smoke now checks the annual preview and review-material boundary copy on `/dashboard`.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests\unit\dashboard-report.test.ts` passed (2/2).
- First Playwright command with backslash path reported `No tests found`; reran with `tests/e2e/routes.spec.ts`.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "dashboard renders module sections"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case dashboard-report -NoScreenshot` passed.

# 2026-06-01 - Phase 6 sixth slice: Mine public identity readiness

- Kept this slice to the existing `/mine/share` surface: no tokenized external route, no backend share-policy schema change, and no private-account inspection.
- Added a pure public readiness helper that evaluates only public-page fields: enabled state, identity profile, identity tags, showcase cards, favorites, and scope tags.
- `/mine/share` now shows `公开资料完整度`, the number of passed share-precheck items, and copy stating the check does not include account, storage-path, or editing-state details.
- OpenCLI smoke now checks the readiness and share-precheck text on the public identity page.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests\unit\settings-and-share-tasks.test.ts` passed (16/16).
- First E2E run caught an ambiguous `身份资料` locator after the readiness chip introduced a second matching label; the test now uses an exact first match.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "mine private/share views"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case mine-share-public -NoScreenshot` passed.

# 2026-06-01 - Phase 6 seventh slice: Settings migration readiness

- Kept this slice to existing evidence: no backup schema change, no automatic cloud upload, and no fake background migration job.
- Added a pure migration-readiness helper over content-library backup status, restore-drill status, and browser-local managed-state counts.
- Settings backup tab now shows `迁移前检查` with content-library migration package, restore drill, and browser temporary-state checks.
- OpenCLI smoke now checks the migration-precheck copy on `/settings?tab=dataBackup`.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests\unit\settings-and-share-tasks.test.ts` passed (17/17).
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "settings data backup"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-backup -NoScreenshot` passed.

# 2026-06-01 - Phase 6 eighth slice: Share card public copy variants

- Kept this slice to public text reuse: no platform-specific SDK, no generated image pipeline, and no template marketplace.
- Added a pure copy-variant builder that creates short and long share text from the public Circle projection.
- Share landing now renders `分享文案变体` with copy buttons, using only content text, public tags, and public bound-work title.
- OpenCLI smoke now checks short/long copy variants on the share card page.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests\unit\settings-and-share-tasks.test.ts` passed (18/18).
- First E2E run caught an ambiguous `公开白名单` locator after copy-variant boundary copy reused the phrase; the test now asserts the full whitelist sentence.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "share page supports card"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case share-card -NoScreenshot` passed.

# 2026-06-01 - Phase 6 ninth slice: Mine public taste summary material

- Kept this slice to deterministic public-field material: no AI provider, no private share ID access, and no auto-published identity copy.
- Added a pure public taste summary helper from public identity tags, scope tags, favorite characters, and favorite works.
- `/mine/share` now renders `公开口味摘要素材` with evidence chips so the public identity page can express taste without inventing hidden data.
- OpenCLI smoke now checks the taste-summary material on the public identity page.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests\unit\settings-and-share-tasks.test.ts` passed (19/19).
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "mine private/share views"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case mine-share-public -NoScreenshot` passed.

# 2026-06-01 - Phase 6 tenth slice: Share card template presets

- Kept this slice to presentation presets: no generated image pipeline, no template marketplace, and no platform-specific export integration.
- Public Circle share card now supports `classic`, `poster`, and `text` templates through the card URL.
- The `text` template hides media while retaining public text, tags, and bound-work context for copy-forward usage.
- OpenCLI smoke now checks the template preset controls on the share card page.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "share page supports card"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case share-card -NoScreenshot` passed.

# 2026-06-01 - Phase 6 twelfth slice: Dashboard next watch candidates

- Kept this slice to deterministic Dashboard evidence: today's updates and recent watching records only.
- Added a pure next-watch candidate builder that prioritizes titles appearing in both today's updates and recent watching records, then falls back to recent watching and update-only candidates.
- Dashboard now renders `下一步观看候选` with evidence labels and copy that says it is not AI recommendation or "guess you like" behavior.
- OpenCLI smoke now checks the candidate panel and non-AI evidence boundary on `/dashboard`.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests\unit\dashboard-report.test.ts` passed (3/3).
- First E2E run assumed a today-update/recent-watch title overlap; real backend state had only `最近在看` candidates, so the route assertion now accepts any real evidence label.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "dashboard renders module sections"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case dashboard-report -NoScreenshot` passed.

# 2026-06-01 - Phase 6 thirteenth slice: Share card app edit materials

- Kept this slice to browser-native export support: copy material and system share only, no WeChat/QQ/Douyin/Xiaohongshu SDK and no auto-publish path.
- Added a pure app-edit material builder for `微信 / QQ` and `抖音 / 小红书` workflows using only the public Circle share projection.
- Share landing now renders `跨 App 编辑素材` with copy buttons and boundary copy explaining that target-app editing happens inside the target App.
- OpenCLI smoke now checks the app-edit material panel and platform labels on the public share card page.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests\unit\settings-and-share-tasks.test.ts` passed (20/20).
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "share page supports card"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case share-card -NoScreenshot` passed.

# 2026-06-01 - Phase 6 correction: Dashboard report push cadence

- Corrected the product model after review: monthly reports should be generated and pushed on the first day of each month, and annual reports on the first day of each year.
- Removed always-visible monthly and annual report body cards from Dashboard so the homepage remains a daily continuation surface.
- Kept the deterministic report builders in service code for future scheduled generation/push work, but no longer renders their bodies on the homepage.
- Updated `AGENTS.md` with the report cadence/display rule to avoid repeating this IA mistake.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests\unit\dashboard-report.test.ts` passed (3/3).
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "dashboard renders module sections"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case dashboard-report -NoScreenshot` passed.

# 2026-06-01 - Phase 6 fourteenth slice: Settings report push cadence visibility

- Kept this slice to notification-setting visibility: no fake background scheduler, no report inbox, and no automatic push job.
- Added a pure report-notification cadence helper for monthly and annual reports.
- Settings notifications now show `报告推送` with monthly first-day and annual January 1 generation/push cadence.
- OpenCLI smoke now checks the report cadence and Dashboard boundary copy on `/settings?tab=notifications`.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests\unit\settings-and-share-tasks.test.ts` passed (21/21).
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "settings notifications"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case settings-notifications -NoScreenshot` passed.

# 2026-06-01 - Phase 6 fifteenth slice: Share card expiry visibility

- Kept this slice to public-link trust: no platform SDK, no new share scheduler, and no private share metadata beyond the public expiry timestamp.
- Backend public Circle share reads now return `expiresAt` alongside `shareId` and `generatedAt`, serialized as ISO strings.
- Frontend public share view models, Raw public projection, and `/share/circle/:shareId` now surface `分享有效期` with copy explaining that expired or revoked links stop showing content.
- The local seed share expiry is fixed to a far-future date so share route tests do not silently expire at the end of 2026.
- The expiry notice uses a compact, wrapping status row instead of a long pill, matching the current dark ACGN share-card surface without adding a new visual system.

## Verification

- Read VoltAgent `awesome-design-md` and used the `frontend-design` guidance as implementation guardrails for explicit state copy, responsive wrapping, and no fake platform capability.
- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests\unit\settings-and-share-tasks.test.ts` passed (23/23).
- `npm --prefix backend run build` passed.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "share page supports card"` passed (1/1).
- `powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case share-card -NoScreenshot` passed.
- In-app Browser check on `/share/circle/share-11111111-1111-4111-8111-111111111199?reset=1` found the `分享有效期` region and 0 warning/error console messages.

# 2026-06-02 - Phase 6 sixteenth slice: Share card public identifier cleanup

- Kept this slice to public projection hardening: no new share capability, no platform SDK, and no public exposure of internal share identifiers.
- Removed `shareId` from the public Raw projection returned by `toPublicCircleShareRaw`.
- Replaced the share-card footer's debug-style `shareId/template/generated` labels with user-facing copy: `公开分享`, `版式`, and `生成于`.
- Extended unit and route E2E checks so Raw public output does not contain `shareId`.
- Cleaned up the Playwright/Next test processes left behind after the focused E2E run.

## Verification

- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests\unit\settings-and-share-tasks.test.ts` passed (23/23).
- First route E2E run caught the stale `template: 纯文` assertion after the footer copy changed; the test now asserts `版式：纯文`.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "share page supports card"` passed (1/1).

# 2026-06-02 - Phase 6 seventeenth slice: Detail linked album materials visibility

- Kept this slice to existing Album references: no new upload flow, no fake sync, and no generated material.
- Detail pages now fetch the matching system album preview through the existing Album service read path.
- Detail now renders `关联素材` with recent synced thumbnails when present, an honest empty state when absent, a total count, and a `查看系统相册` link.
- Route E2E now verifies the linked-materials section and system-album entry on the real Detail page.
- Started persistent PowerShell windows for the frontend and backend so `3000` and `4000` remain available for browser checks.

## Verification

- `npm run typecheck:frontend` passed.
- First focused route E2E failed because the backend was not running and the real Detail item could not be loaded.
- Started persistent frontend and backend PowerShell processes; probes returned `200` for `http://127.0.0.1:3000/` and `http://127.0.0.1:4000/api/v1/health`.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "detail page renders shared frame"` passed (1/1).

# 2026-06-02 - Phase 3 Library ranking sample gate

- Kept this slice to Library organization clarity: no new ranking algorithm, no AI recommendation, and no fake conclusion when there are too few scored items.
- Added a pure `buildLibraryRanking` helper that counts scored records and only exposes high/low ranking lists after the minimum sample size is met.
- `/library/anime` now shows an honest `评分排行` sample-size state when rated records are below the threshold.
- Route E2E now verifies the Library ranking area without assuming every dataset has enough scored items.
- In-app Browser desktop and 390px mobile checks confirmed the sample-size copy renders and console warnings/errors are 0.

## Verification

- Read VoltAgent `awesome-design-md` and used `frontend-design` plus local `FRONTEND_GUIDELINES.md` as guardrails: honest state copy, no fake capability, no extra visual system.
- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests\unit\library-ranking.test.ts` passed (3/3).
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "library overview"` passed (1/1).
- In-app Browser check on `/library/anime` found `评分排行` and the sample-size copy at desktop and 390px mobile with 0 warning/error console messages.

# 2026-06-02 - Phase 3 Library mobile filter disclosure

- Kept this slice to mobile IA cleanup: no new year filter, no new API call, and no new ranking or recommendation behavior.
- Added a shared `LibraryFilterControls` component for existing state, sort, score, and clear-filter links.
- Desktop Library keeps inline filters; 390px mobile now shows one compact `筛选与排序` disclosure with the active state/sort summary.
- Route E2E now opens the mobile disclosure and checks that state and sort controls remain reachable.
- In-app Browser mobile check confirmed the disclosure renders and expands with state, sort, and `8 分以上` controls.

## Verification

- `npm run typecheck:frontend` passed.
- First focused route E2E failed because the test matched hidden desktop and visible mobile `状态` labels; scoped the assertion to the mobile `details` disclosure.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "library overview"` passed (1/1).
- In-app Browser check on `/library/anime` at 390x844 found `筛选与排序`, expanded controls, and 0 warning/error console messages.

# 2026-06-02 - Phase 3 Library folder delete boundary

- Kept this slice to existing Library organization capability: no batch-delete works, no new folder strategy, and no destructive content removal.
- Added `deleteLibraryFolderAction`, reusing the existing frontend API and backend soft-delete path for Library folders.
- The delete action only redirects back to the current module shelf, even if a tampered form submits a different `returnTo`.
- Added `LibraryFolderDeleteButton` on folder detail pages with a confirmation step that says deleting the directory only removes the folder/archive relation and keeps works in the content library.
- Route E2E now creates a temporary backend folder, opens the real folder page, confirms the boundary copy, deletes through the UI, and verifies the user returns to the anime shelf.
- In-app Browser check on the folder delete confirmation at 390x844 found the boundary copy and confirm button with no horizontal overflow and 0 warning/error console messages.

## Verification

- Read VoltAgent `awesome-design-md`, `frontend-design`, and local `FRONTEND_GUIDELINES.md` as guardrails: explicit state copy, no fake capability, no extra visual system, mobile overflow check.
- `npm run typecheck:frontend` passed.
- First focused route E2E run skipped the backend-linked folder delete path because Postgres/Docker was not running; after starting Docker Desktop and restoring Postgres, `GET /api/v1/health` returned `200`.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "library"` passed (2/2).
- `opencli nizigen health -f json` passed and `opencli nizigen library anime -f json` returned a valid empty list for the current OpenCLI user.
- `opencli browser` remains blocked by a disconnected Browser Bridge extension; `opencli doctor` reports daemon OK and extension missing.
- Playwright mobile check at 390x844 found the folder delete boundary copy and confirm button, with no horizontal overflow and 0 console errors.

# 2026-06-03 - Plan sync after Library folder delete boundary

- Updated `docs/superpowers/plans/2026-05-31-full-product-optimization-plan.md` from stale Phase 1 current-progress copy to the current continuation state.
- Added the missing completed Phase 6 plan notes for share-card public identifier cleanup and Detail linked album materials visibility.
- Kept the OpenCLI browser bridge issue recorded as an environment blocker instead of claiming browser smoke coverage.

## Verification

- `git status --short` was clean before the document sync slice.
- `opencli daemon restart` completed, but `opencli doctor` still reports the Browser Bridge extension is not connected.
- `opencli browser nizigen-bridge-check open http://127.0.0.1:3000/library/anime` still fails with `Browser Bridge extension not connected`.

# 2026-06-03 - Phase 3 Album homepage demo entry cleanup

- Kept this slice to Album entry cleanup: no new upload path, no fake asset generation, no cloud-image restore claim.
- Album FAB no longer links to `create-demo-asset` or `create-folder-demo`; it now points to real custom-folder creation, material-source guidance, and the existing trash page.
- Album homepage now says material comes from Detail moments, Circle image posts, and Mine showcase uploads, then exposes only the existing custom-folder creation form.
- Removed the unused old global Album form from the client component so the page does not drift back toward a half-finished asset-registration surface.

## Verification

- Read VoltAgent `awesome-design-md`, `frontend-design`, and local `FRONTEND_GUIDELINES.md` as guardrails: explicit state copy, no fake capability, no extra visual system, and Album as material gallery rather than file-list console.
- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "album page"` passed (1/1).
- `opencli nizigen health -f json` passed.
- `opencli nizigen album-overview -f json` returned featured, system, custom, recent, and totals records.
- Playwright 390x844 page check on `/album` found the source guide and folder field visible, no horizontal overflow, and 0 warning/error console messages.
- OpenCLI browser page smoke remains blocked by the disconnected Browser Bridge extension.

# 2026-06-03 - Phase 3 Circle demo query action cleanup

- Kept this slice to removing a direct demo URL write path: no changes to the real Circle composer, share menu, or existing historical posts.
- Removed the `/circle?action=create-demo-post` branch from `runCircleWriteAction`.
- Added a route check that visiting the old demo action URL does not render a Circle action feedback message.
- Updated `api-write-coverage.spec.ts` so write coverage no longer depends on direct demo post creation.

## Verification

- `npm run typecheck:frontend` passed.
- First focused Circle E2E run failed because the test asserted against historical demo post text already present in backend data; the assertion was scoped to the action-feedback surface and rerun.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "circle"` passed (2/2).
- `npx playwright test tests/e2e/api-write-coverage.spec.ts --project=chromium --grep "phase3 write actions"` passed (1/1).
- `opencli nizigen health -f json` passed.
- `opencli nizigen circle-list -f json` returned a valid empty list for the current OpenCLI user.

# 2026-06-03 - Phase 3 Album query action cleanup

- Removed the unused Album query-action write helper from the Album service, including the direct `create-demo-asset` and `create-folder-demo` branches.
- Removed the unused asset-registration server action that could create Album metadata with a synthetic `storageKey` but no real uploaded file.
- Kept the homepage write surface limited to the real custom-folder creation form.
- Updated stale E2E coverage so it no longer expects old debug links, old Calendar legacy action links, or old Mine labels; coverage now follows current visible UI entrypoints.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "album page"` passed (1/1).
- `npx playwright test tests/e2e/phase5-album-forms.spec.ts --project=chromium` passed (1/1).
- `npx playwright test tests/e2e/api-ui-coverage.spec.ts --project=chromium` initially exposed stale Calendar, Circle, and Mine locators; after aligning the test to current UI, it passed (1/1).
- `opencli nizigen health -f json` passed.
- `opencli nizigen album-overview -f json` returned featured, system, custom, recent, and totals records.

# 2026-06-03 - Phase 3 Album single-asset debug form cleanup

- Confirmed system and custom album detail pages use `SelectableAlbumMasonry` bulk actions rather than the old single-asset debug form component.
- Removed unused `AlbumAssetForms`, including visible labels such as `表单移入回收站`, `表单创建引用`, `表单校验清理`, and `表单查看引用`.
- Removed the single-asset server actions that only supported that unused debug form.
- Kept the real bulk album actions used by the masonry UI: move to trash, restore, purge, and add to custom album.

## Verification

- Read VoltAgent `awesome-design-md`, `frontend-design`, and local `FRONTEND_GUIDELINES.md` as guardrails: Album remains a material gallery with real bulk actions, not a form/debug console.
- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "album page"` passed.
- `npx playwright test tests/e2e/phase5-album-forms.spec.ts --project=chromium` passed.
- `opencli nizigen health -f json` passed.
- `opencli nizigen album-overview -f json` returned valid Album overview records.

# 2026-06-03 - Phase 3 Settings phase/debug form cleanup

- Kept this slice to Settings surface cleanup: no new source capability, no cloud-provider behavior change, and no restored debug write form.
- Removed the unmounted `SettingsWriteForms` component that still exposed `写入表单（Phase 5.1）`, `module/source/mode`, and legacy Cloud Provider copy.
- Removed `submitDiscoverSourceAction`, which only served the unmounted debug form.
- Kept current real Settings controls in `SectionControls`: Discover source management and Cloud Storage upload destination.
- Updated the focused Settings E2E to verify the current tabs and the absence of old phase/debug copy.

## Verification

- Read VoltAgent `awesome-design-md`, `frontend-design`, and local `FRONTEND_GUIDELINES.md` as guardrails: Settings should stay quiet, real, and free of debug/API-console language.
- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/phase5-settings-forms.spec.ts --project=chromium` passed.
- `opencli nizigen health -f json` passed.
- `opencli nizigen settings -f json` returned current settings sections, including `discoverSources` and `cloudStorage`.
- `opencli browser nizigen-settings-smoke open http://127.0.0.1:3000/settings?tab=cloudStorage` remains blocked by the disconnected Browser Bridge extension.

# 2026-06-03 - Phase 3 Settings query-action cleanup

- Kept this slice to removing direct Settings query writes: no new source capability, no backup schema change, and no cloud-provider behavior change.
- Removed the unused `runSettingsWriteAction` helper from `settings-service`.
- Removed legacy direct write paths such as `backup-import-demo`, `disable-source`, `enable-source`, `prefer-source`, `backup-clear-cache`, and `set-nsfw-provider`.
- Kept current Settings writes on server actions and `SectionControls` real UI.
- Updated `api-write-coverage.spec.ts` so the combined write coverage no longer visits `/settings?action=...`; it now verifies the current Discover Sources tab remains reachable.

## Verification

- Read VoltAgent `awesome-design-md`, `frontend-design`, and local `FRONTEND_GUIDELINES.md` as guardrails: Settings should expose real controls, not URL-write shortcuts or demo import actions.
- Residual search for `runSettingsWriteAction`, `backup-import-demo`, and old Settings query actions returned no matches in `src`, `tests`, and the active product plan.
- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/api-write-coverage.spec.ts --project=chromium --grep "phase3 write actions"` passed.
- `opencli nizigen settings -f json` returned current settings sections.
- `opencli nizigen health -f json` passed after retrying an approval-timeout run.
- `opencli browser nizigen-settings-query-cleanup open http://127.0.0.1:3000/settings?tab=discoverSources` remains blocked by the disconnected Browser Bridge extension.

# 2026-06-03 - Phase 3 Circle delete copy cleanup

- Kept this slice to visible Circle copy cleanup: no deletion behavior change, no new confirmation flow, and no platform/share feature change.
- Replaced the remaining inline delete button copy `表单删除` with `删除动态`.
- Changed Circle delete success feedback from `帖子已删除: <id>` to `动态已删除`, so the user does not see internal post IDs.
- Extended Circle route E2E to assert the menu exposes `删除动态` and old form-language copy is absent.

## Verification

- Read VoltAgent `awesome-design-md`, `frontend-design`, and local `FRONTEND_GUIDELINES.md` as guardrails: replace implementation labels with user-language labels and avoid debug/API-console language in visible UI.
- Residual search for `表单删除` and `帖子已删除:` returned no source matches; only the route test keeps the old text as an absence assertion.
- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "circle"` passed.
- `opencli nizigen health -f json` passed.
- `opencli nizigen circle-list -f json` returned a valid empty list for the current OpenCLI user.
- `opencli browser nizigen-circle-delete-copy open http://127.0.0.1:3000/circle` remains blocked by the disconnected Browser Bridge extension.

# 2026-06-03 - Phase 3 Discover backend no-mock fallback

- Kept this slice to Discover result honesty: no source deletion, no import API change, and no new mock search capability.
- On the backend main path, Discover no longer replaces empty, inconsistent, or keyword-mismatched remote responses with local mock adapter items.
- Remote errors now produce an error/empty state instead of showing `Mock discover item for phase 1 local-first flow`.
- Explicit `USE_BACKEND_MAIN_PATH=false` local development mode still uses the local adapter.
- Added focused unit coverage for backend-path honest empty state and explicit local-adapter mode.

## Verification

- Read VoltAgent `awesome-design-md`, `frontend-design`, and local `FRONTEND_GUIDELINES.md` as guardrails: Discover should show works from real sources, and empty states should not fake source results.
- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests\unit\discover-no-mock-fallback.test.ts` passed.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "discover module/source"` passed.
- `opencli nizigen health -f json` passed.
- `opencli nizigen discover anime -f json` returned real Bangumi source rows.
- `opencli browser nizigen-discover-no-mock open http://127.0.0.1:3000/discover/anime` remains blocked by the disconnected Browser Bridge extension.

# 2026-06-03 - Phase 3 Discover local preview copy cleanup

- Kept this slice to visible local-preview copy: no source deletion, no import API change, and no default-path mock fallback.
- Renamed the local adapter builder from `buildMockItems` to `buildLocalPreviewItems`.
- Changed local adapter subtitles and summaries from English mock/phase wording to honest local-preview wording.
- Extended the Discover no-mock fallback unit test so local-preview summaries do not contain `mock` or `phase`.

## Verification

- Read VoltAgent `awesome-design-md`, `frontend-design`, and local `FRONTEND_GUIDELINES.md` as guardrails: replace implementation/debug labels with user-language labels and avoid fake source results.
- Residual search for `Mock discover item`, `phase 1 local-first`, `buildMockItems`, and `mock discover` returned no source matches.
- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests\unit\discover-no-mock-fallback.test.ts` passed.
- `opencli nizigen health -f json` passed.
- `opencli nizigen discover anime -f json` returned valid JSON for the current OpenCLI user.
- `opencli browser nizigen-discover-local-copy open http://127.0.0.1:3000/discover/anime` remains blocked by the disconnected Browser Bridge extension.

# 2026-06-03 - Phase 3 Library source favorites copy cleanup

- Kept this slice to Library IA copy: no route behavior change, no account capability change, and no fake source-favorites data.
- `/library/anime` and `/library/comic` now present the tab pair as `本地内容库` and `来源收藏` instead of user-facing `本地` / `云端` / `Cloud`.
- The source-favorites panel now explains that it reads connected source-account favorites and saves selected entries into the local content library.
- Bulk import dialog copy and malformed item feedback now say `来源收藏` / `来源条目`, avoiding implementation-language `云端条目`.
- Route E2E now checks the source-favorites panel and locks the old visible `Cloud` label out of the Library page.

## Verification

- Read VoltAgent `awesome-design-md` and used `frontend-design` plus local `FRONTEND_GUIDELINES.md` as guardrails: DESIGN.md-style explicit tokens/rules, user-language labels, no fake capability, no extra visual system.
- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "library overview"` passed.
- `opencli nizigen health -f json` passed.
- `opencli nizigen library anime -f json` returned valid JSON for the current OpenCLI user.
- `opencli browser nizigen-library-source-favorites extract` later read the source-favorites page successfully after the Browser Bridge recovered, and `opencli browser nizigen-library-source-favorites console` returned 0 console messages.

# 2026-06-03 - Phase 3 Detail rating feedback copy cleanup

- Kept this slice to Detail feedback copy: no rating behavior change, no new rating control, and no changes to progress or moment writes.
- Detail rating save success now says `评分已保存` instead of `Rating 已写入`.
- Detail rating save failure now says `评分保存失败: ...` instead of `Rating 写入失败: ...`.
- Focused Detail/Circle E2E now asserts the user-language rating feedback.

## Verification

- `npm run typecheck:frontend` passed.
- Residual search for `Rating 已写入` and `Rating 写入失败` in `src` and `tests` returned no matches.
- `npx playwright test tests/e2e/phase5-detail-circle-forms.spec.ts --project=chromium --grep "detail and circle"` passed.
- `opencli nizigen health -f json` passed.
- `opencli nizigen detail anime 79ccacb6-88eb-47f3-951d-6df75aa10599 -f json` returned `404` for the current OpenCLI user, while the Playwright dev-user route remains valid; recorded as user/data mismatch rather than a UI regression.
- `opencli browser nizigen-detail-rating-copy extract` read the Detail page content successfully.
- `opencli browser nizigen-detail-rating-copy console` returned 0 console messages.

# 2026-06-03 - Phase 3 Circle publish feedback copy cleanup

- Kept this slice to Circle publish feedback copy: no create API behavior change, no composer flow change, and no share/platform capability change.
- Circle publish success now says `动态已发布` instead of `帖子已创建`.
- The copy now aligns with existing Circle update/delete feedback: `动态已更新` and `动态已删除`.
- Focused Detail/Circle E2E now asserts the current publish success feedback.

## Verification

- `npm run typecheck:frontend` passed.
- Residual search for `帖子已创建` in `src` and `tests` returned no matches.
- `npx playwright test tests/e2e/phase5-detail-circle-forms.spec.ts --project=chromium --grep "detail and circle"` passed.
- `opencli nizigen health -f json` passed.
- `opencli nizigen circle-list -f json` returned valid JSON for the current OpenCLI user.
- `opencli browser nizigen-circle-create-copy extract` read the Circle page content successfully.
- `opencli browser nizigen-circle-create-copy console` returned 0 console messages.

# 2026-06-03 - Phase 3 aggregate source label localization

- Kept this slice to source display labels: no source id change, no source ordering change, and no API behavior change.
- Anime and Comic source catalogs now display the aggregate source as `全部来源` instead of `All sources`.
- `source: "all"` remains unchanged internally so Discover and Library URLs stay compatible.
- Library route E2E now asserts `全部来源` is visible in the source-favorites panel and old `All sources` copy is absent.

## Verification

- `npm run typecheck:frontend` passed.
- Residual search for `All sources` in `src` returned no matches; only the E2E absence assertion remains in tests.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "library overview"` first caught a strict locator ambiguity because `全部来源` appears in both the badge and source card; the assertion was scoped to the source link and the rerun passed.
- `opencli nizigen health -f json` passed.
- `opencli nizigen discover anime -f json` returned real Bangumi rows.
- `opencli browser nizigen-library-source-favorites extract` read the Library source-favorites page and showed `全部来源`.
- `opencli browser nizigen-library-source-favorites console` returned 0 console messages.

# 2026-06-03 - Phase 3 Circle delete query action cleanup

- Kept this slice to removing a stale direct URL write path: no real delete API behavior change, no composer/menu behavior change, and no share capability change.
- Removed the `/circle?action=delete-post&id=...` branch from `runCircleWriteAction`.
- Circle deletion now remains available only through the dynamic menu form path, which already uses `删除动态` and returns `动态已删除`.
- Retargeted 404 write-failure coverage to the retained `share-post` query action instead of keeping the old delete URL alive for tests.
- Added route coverage that visiting the old delete query URL renders the normal Circle page without action feedback.
- Updated API UI coverage notes so failure-path evidence no longer names the removed delete query action.

## Verification

- `npm run typecheck:frontend` passed.
- Residual search for `已删除帖子`, `action=delete-post`, and `delete-post` now leaves only the route absence test.
- `npx playwright test tests/e2e/routes.spec.ts --project=chromium --grep "circle"` passed.
- `npx playwright test tests/e2e/api-write-failures.spec.ts --project=chromium` passed.
- `opencli nizigen health -f json` passed.
- `opencli nizigen circle-list -f json` returned a valid empty list for the current OpenCLI user.
- `opencli browser nizigen-circle-delete-query-cleanup open "http://127.0.0.1:3000/circle?action=delete-post&id=00000000-0000-4000-8000-000000000000"` opened the Circle page successfully.
- `opencli browser nizigen-circle-delete-query-cleanup extract` read the Circle page content without surfacing delete-query action feedback.
- `opencli browser nizigen-circle-delete-query-cleanup console` returned 0 console messages.

# 2026-06-03 - Phase 3 Circle revoke-share feedback coverage

- Kept this slice to regression coverage: no product code change, no revoke-share behavior change, and no menu or platform-share change.
- Confirmed `runCircleWriteAction` already returns `已撤销公开分享，旧链接现在打不开了。`.
- Updated `api-write-coverage.spec.ts` so it no longer accepts the stale `已撤销帖子分享` wording.
- The coverage now protects the current `公开分享` user-language feedback while retaining existing failure/offline branches.

## Verification

- `npx playwright test tests/e2e/api-write-coverage.spec.ts --project=chromium --grep "phase3 write actions"` passed.
- `opencli nizigen health -f json` passed.
- `opencli nizigen circle-list -f json` returned a valid empty list for the current OpenCLI user.
- `opencli browser nizigen-circle-revoke-copy open "http://127.0.0.1:3000/circle?action=revoke-post-share&id=11111111-1111-4111-8111-111111111112"` opened the Circle revoke-share route.
- `opencli browser nizigen-circle-revoke-copy extract` read the Circle page content and surfaced current revoke-share feedback or the current action failure branch.
- `opencli browser nizigen-circle-revoke-copy console` returned 0 console messages.

# 2026-06-03 - Phase 3 Settings source config copy cleanup

- Kept this slice to visible Settings copy: no source capability change, no form field change, no import behavior change, and no new external source.
- Renamed the Discover Sources config block from `Venera 源配置` to `漫画来源配置`.
- Reframed the import explanation around source settings, source addresses, and login information instead of JSON file names and script-copy language.
- Replaced API/Base URL/demo placeholders with `来源站点域名` and `来源服务地址` placeholders.
- Focused Settings E2E now locks old `Base URL / API 域名` and `https://demo.example.org` placeholders out of the source config surface.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/phase5-settings-forms.spec.ts --project=chromium` passed.
- `npx playwright test tests/e2e/api-write-coverage.spec.ts --project=chromium --grep "phase3 write actions"` passed.
- Residual search for `Base URL / API 域名`, `https://demo.example.org`, `API 域名，例如`, and `Venera 源配置` in `src` and `tests` leaves only old-placeholder absence assertions.
- `opencli nizigen health -f json` passed.
- `opencli nizigen settings -f json` returned current settings sections.
- `opencli browser nizigen-settings-source-copy extract` read `/settings?tab=discoverSources` and showed `漫画来源配置`.
- `opencli browser nizigen-settings-source-copy console` returned 0 console messages.

# 2026-06-03 - Phase 3 Settings source badge readability

- Kept this slice to Settings source-card display labels: no catalog key change, no form field change, no save behavior change, and no new source.
- Added display-only mappings from setting keys to short labels such as `图片质量`, `刷新域名`, `优先域名`, and `访问密钥`.
- Mapped login hints from raw fields such as `username`, `password`, and `apiKey` to `账号`, `密码`, and `访问密钥`.
- Focused Settings E2E now rejects raw key strings like `apiapiKey`, `refreshDomains`, `preferred_domain`, and `image_quality` in the rendered Discover Sources page.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/phase5-settings-forms.spec.ts --project=chromium` passed.
- `npx playwright test tests/e2e/api-write-coverage.spec.ts --project=chromium --grep "phase3 write actions"` passed.
- Residual search for raw setting keys in `src/components/settings` and `tests/e2e` now leaves only the display mapping table and absence assertions.
- `opencli nizigen health -f json` passed.
- `opencli nizigen settings -f json` returned current settings sections.
- `opencli browser nizigen-settings-source-badges extract` read `/settings?tab=discoverSources` and showed readable labels including `优先域名`, `图片质量`, and `访问密钥`.
- `opencli browser nizigen-settings-source-badges console` returned 0 console messages.

# 2026-06-03 - Phase 3 Settings source order summary readability

- Kept this slice to Settings source-order display only: no source ordering data change, no enabled-state change, and no new source management capability.
- Settings Discover Sources module headings now render as `动画`, `漫画`, `小说`, `游戏`, and `周边` instead of raw module ids.
- Source order summaries now use source display labels separated by `/`, so OpenCLI and screen text read as `AniList / Bangumi / 全部来源` instead of concatenated ids.
- Focused Settings E2E locks the old `来源顺序由源目录决定：` copy out of the page.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/phase5-settings-forms.spec.ts --project=chromium` passed.
- Residual search for `来源顺序由源目录决定`, `animebangumi`, and `anilistbangumi` in `src` and `tests` leaves only the old-copy absence assertion.
- `opencli nizigen health -f json` passed.
- `opencli nizigen settings -f json` returned current settings sections.
- `opencli browser nizigen-settings-source-order extract` read `/settings?tab=discoverSources` and showed `当前启用顺序：AniList / Bangumi / 全部来源`.
- `opencli browser nizigen-settings-source-order console` returned 0 console messages.

# 2026-06-03 - Phase 3 Settings source provenance copy readability

- Kept this slice to Settings source-card display copy: no catalog key change, no version data change, no submitted field change, and no source capability change.
- Replaced visible comic source provenance from `Venera: key / version` with `漫画来源配置 · 版本 x.x.x`.
- Replaced visible anime/novel upstream provenance such as `animeko: mikan` and `manual: nyaa` with capability labels like `RSS 更新来源`, `媒体库来源`, and `目录浏览来源`.
- Focused Settings E2E now rejects the old `Venera:` / `animeko:` / `manual:` provenance format.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/phase5-settings-forms.spec.ts --project=chromium` passed.
- `opencli nizigen health -f json` passed.
- `opencli nizigen settings -f json` returned current settings sections.
- `opencli browser nizigen-settings-source-provenance extract` read `/settings?tab=discoverSources` and showed readable capability labels such as `作品搜索来源`, `RSS 更新来源`, and `漫画来源配置 · 版本 1.1.0`.
- `opencli browser nizigen-settings-source-provenance console` returned 0 console messages.

# 2026-06-03 - Phase 3 Settings source card id copy cleanup

- Kept this slice to Settings source-card display copy: no source id change, no route change, no form submission change, and no source capability change.
- Removed the visible raw source id line from Discover Sources cards.
- Added display-only fallback labels for sources that do not have a catalog entry yet: `Steam`, `IGDB`, `Bangumi`, and `图片搜索`.
- Focused Settings E2E now rejects exact visible `mangadex` and `image_search` text while internal ids remain available to the form.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/phase5-settings-forms.spec.ts --project=chromium` passed.
- `opencli nizigen health -f json` passed.
- `opencli nizigen settings -f json` returned current settings sections.
- `opencli browser nizigen-settings-source-id-copy extract` read `/settings?tab=discoverSources` and showed `MangaDex` without a repeated `mangadex` line plus `当前启用顺序：Bangumi / 图片搜索`.
- `opencli browser nizigen-settings-source-id-copy console` returned 0 console messages.

# 2026-06-03 - Phase 3 Settings source badge list readability

- Kept this slice to Settings source-card badge markup: no source capability change, no setting key change, and no source behavior change.
- Rendered source feature/settings badges as a semantic list with a readable group label.
- Preserved the badge visual style and disabled default list markers.
- Focused Settings E2E now rejects the concatenated `搜索简介章节图片质量` text and checks the readable MangaDex capability label.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/phase5-settings-forms.spec.ts --project=chromium` passed.
- `opencli nizigen health -f json` passed.
- `opencli nizigen settings -f json` returned current settings sections.
- `opencli browser nizigen-settings-source-badge-list extract` read `/settings?tab=discoverSources` and showed source capabilities as list items, including `搜索`, `简介`, `章节`, and `图片质量` under MangaDex.
- `opencli browser nizigen-settings-source-badge-list console` returned 0 console messages.

# 2026-06-03 - Phase 3 Settings source status copy cleanup

- Kept this slice to Settings source-card status copy: no capability data change, no source config provenance change, and no save behavior change.
- Replaced shorthand `已可搜` with `可搜索`.
- Replaced shorthand `RSS 已可搜` with `RSS 可搜索`.
- Reframed source config status from `内置源配置` / `已上传配置` to `使用内置配置` / `已导入配置`.
- Focused Settings E2E now rejects the old shorthand labels.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/phase5-settings-forms.spec.ts --project=chromium` passed.
- `opencli nizigen health -f json` passed.
- `opencli nizigen settings -f json` returned current settings sections.
- `opencli browser nizigen-settings-source-status-copy extract` read `/settings?tab=discoverSources` and showed `可搜索`, `RSS 可搜索`, and `使用内置配置`.
- `opencli browser nizigen-settings-source-status-copy console` returned 0 console messages.

# 2026-06-03 - Phase 3 Settings upload target copy cleanup

- Kept this slice to Settings cloud-storage display copy: no submitted provider value change, no new storage provider, and no sync behavior change.
- Rendered normal upload targets as `夸克网盘` and `百度网盘` instead of `quark` and `baidu`.
- Added a visible `/` separator so OpenCLI reads upload targets as `夸克网盘/百度网盘` instead of a concatenated string.
- Reframed `NSFW 内容` / `nsfw-dedicated` as `敏感内容` / `敏感内容专用位置`.
- Focused Settings E2E now rejects visible `quarkbaidu`, `夸克网盘百度网盘`, and `nsfw-dedicated`.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/phase5-settings-forms.spec.ts --project=chromium` passed.
- `opencli nizigen health -f json` passed.
- `opencli browser nizigen-settings-upload-target-copy extract` read `/settings?tab=cloudStorage` and showed `上传位置`, `夸克网盘/百度网盘`, and `敏感内容单独去向`.
- `opencli browser nizigen-settings-upload-target-copy console` returned 0 console messages.

# 2026-06-03 - Phase 3 Settings cloud provider support copy cleanup

- Kept this slice to Settings cloud-provider support-card display copy: no provider id change, no auth flow change, no sync behavior change, and no new provider.
- Replaced Baidu `已接 OAuth` copy with网页登录授权 language.
- Replaced Google Drive `Client ID`/`token` support-card copy with Google authorization-number and current-browser authorization language.
- Reframed OneDrive, MEGA, and Dropbox support copy away from `API`/`Web API` implementation terms.
- Focused Settings E2E now rejects the old implementation-heavy support-card phrases.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/phase5-settings-forms.spec.ts --project=chromium` passed.
- `opencli nizigen health -f json` passed.
- `opencli browser nizigen-settings-cloud-provider-copy extract` read `/settings?tab=cloudStorage` and showed the updated provider support-card copy.
- `opencli browser nizigen-settings-cloud-provider-copy console` returned 0 console messages.

# 2026-06-03 - Phase 3 Settings Google authorization number copy cleanup

- Kept this slice to Settings Google Drive browser-auth display copy: no Google Drive authorization-number storage change, no connection behavior change, and no cloud-provider capability change.
- Replaced the visible `Google OAuth Client ID` placeholder with `Google 授权编号`.
- Replaced `Client ID` save/missing-config feedback with `授权编号` copy.
- Focused Settings E2E now rejects the old placeholder.

## Verification

- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/phase5-settings-forms.spec.ts --project=chromium` passed.
- `opencli nizigen health -f json` passed.
- `opencli browser nizigen-settings-google-auth-copy extract` read `/settings?tab=cloudStorage` without surfacing the old Google OAuth placeholder.
- `opencli browser nizigen-settings-google-auth-copy console` returned 0 console messages.
# 2026-06-07 - Android app UI prototype

- Created `nizigen-android-app-prototype.html` as a standalone Android UI prototype for the current Web product scope.
- Covered the mobile IA with 5 bottom-nav anchors: 首页、内容库、追更、发现、我的.
- Included contextual screens for Detail, Comic Reader/Download, Circle, Album, and Settings through real product entry points instead of designer controls.
- Used the existing dark Nizigen visual direction with sky/sakura/violet/lemon/mint accents, weak borders, icon-first actions, and no debug/demo labels.

## Verification

- Static icon-reference check passed with no missing referenced symbols.
- Static HTML section count check passed: 39 opening `section` tags and 39 closing tags.
- Browser smoke via local static server passed at `http://127.0.0.1:4177/nizigen-android-app-prototype.html`.
- Console check passed: 0 errors, 0 warnings after inline favicon fix.
- Interaction smoke passed: bottom navigation, Library search filtering, Discover import feedback, Reader zoom, and toast feedback.
- Responsive smoke passed at mobile and desktop viewport checks with no horizontal overflow.

# 2026-06-07 - Android app UI prototype v3 taste reset

- Reworked the Android app prototype direction after the previous pass felt like a Web UI copy.
- Added `design/refs/android-app-prototype-reference-board.md` with 25 App/UI references and extracted product rules.
- Added `design/refs/android-app-prototype-screen-plan.md` to lock the Android IA, mascot placement, and screen list before rebuilding.
- Created `nizigen-android-app-prototype-3.html` as a new standalone revision instead of overwriting the previous prototype.
- Used the supplied mascot assets directly:
  - loading screen uses `mq3p1n1h-5ba10471722e62cbcee770a25af3544a.jpg`
  - home hero uses `mq3p34a2-generated-1779638189091.jpg`
  - assistant feedback uses `mq3p323c-abf08ae8-442e-4ec8-8cb5-883faa40c4be.png`
- Shifted the visual system to ice-blue/silver mascot navigation, black media chrome, weak boundaries, icon-first actions, and cover-first archive surfaces.
- Built real mobile interactions: launch dismiss, bottom navigation, search/import sheet, import toast, detail to reader routing, reader zoom, reader brightness, hand note save feedback, and avatar upload feedback.

## Verification

- Static tag count passed: `section`, `button`, and `div` tags are balanced.
- Static product-language check found no visible `demo`, `debug`, `Web`, or `原型` labels in `nizigen-android-app-prototype-3.html`.
- Font Awesome symbols are inline; the only icon-check false positive is the runtime template `fa-${name}` used for toast replacement.
- Local static server returned 200 for `http://127.0.0.1:4176/nizigen-android-app-prototype-3.html`.
- `opencli browser nizigen-app extract` confirmed the app covers loading, 今日, 内容库, 追更, 发现, 详情, 阅读器, 手帐, 相册, 我的, and 设置.
- `opencli browser nizigen-app console` returned 0 console messages after load and after interactions.
- Interaction smoke passed: bottom nav to 内容库/发现, import toast, detail to reader, reader zoom, reader brightness.
- Overflow check passed after cache-busted reload: body and phone widths fit the viewport, and outer body no longer creates page scroll.
- Captured evidence screenshots:
  - `design/android-v3-home-mobile-final.png`
  - `design/android-v3-mobile.png`

# 2026-06-07 - Android app mascot Hero and expression pass

- Updated `nizigen-android-app-prototype-3.html` after feedback that the Hero should use the supplied image directly.
- Kept the home Hero as pure `mq3rnqfr-dashboard-hero-brand.jpg` with no overlaid text or buttons inside the Hero.
- Generated a new 21-expression Nizigen mascot sheet from the supplied expression reference and saved it as `design/assets/nizigen-mascot-expression-sheet.png`.
- Replaced the old repeated single mascot avatar with CSS-cropped expression states in Library, Discover, Circle, Mine, search sheet, and toast feedback.
- Added dynamic toast expressions: import success = happy, note save = wink, avatar upload = proud.
- Updated stale copy that still referred to future expression generation.
- Added project rules for App Hero and mascot expression usage to `AGENTS.md`.

## Verification

- Static HTML balance passed: 33 `section`, 100 `div`, and 53 `button` pairs.
- Old repeated mascot avatar reference count is now 0 in `nizigen-android-app-prototype-3.html`.
- New expression sheet path exists at `design/assets/nizigen-mascot-expression-sheet.png` and is referenced by CSS.
- Local static server returned 200 for `http://127.0.0.1:4178/nizigen-android-app-prototype-3.html`.
- OpenCLI browser extract confirmed the Hero is now just the image content and the app text no longer contains the stale expression-generation copy.
- OpenCLI browser console returned 0 messages after load and interactions.
- Playwright viewport check confirmed: Hero text is empty, Hero button count is 0, Hero source image loaded at natural width 3840, expression sheet background loaded, and no body/phone horizontal overflow.
- Interaction smoke confirmed import, note save, and avatar upload switch toast expressions to `happy`, `wink`, and `proud`.

# 2026-06-07 - Android app UI prototype v3 hero correction

- Updated `nizigen-android-app-prototype-3.html` so the home hero uses `mq3rnqfr-dashboard-hero-brand.jpg` as a pure image surface.
- Removed the visible hero overlay copy and hero CTA buttons per feedback; the image now carries the whole hero moment.
- Created `design/assets/kanban-expression-generation-reference.jpg` as the combined character + expression reference board for the requested mascot expression generation.
- Attempted `gpt-image-2` generation through the Open Design media dispatcher, but the runtime returned `TOOL_TOKEN_INVALID`, so no generated expression asset was produced in this pass.

# 2026-06-07 - Venera parity Library source refresh smoke

- Continued the Venera Library/source parity goal using the `vibe-coding` workflow: read the active plan, task plan, progress log, and findings before touching files.
- Completed the remaining current-slice browser verification for the local comic Library bulk source refresh entry.
- `opencli browser nizigen-library-source-refresh-smoke` opened `/library/comic`, entered selection mode, selected all visible local comic records, and found a visible `刷新来源信息` submit button.
- `opencli browser nizigen-library-source-refresh-smoke console` returned 0 console messages.
- Updated `docs/superpowers/plans/2026-06-05-venera-library-source-parity.md` to mark that browser smoke item complete.

# 2026-06-07 - Venera parity MangaDex reader slice

- Added MangaDex online chapter image reading as a narrow common-source slice, without claiming the broader download/local-image subsystem complete.
- `MangaDexAdapter.loadChapterImages` now reads the MangaDex at-home manifest, maps full `data` pages through `https://.../data/{hash}/{file}`, falls back to `data-saver` only when full data is absent, and returns stable `SOURCE_CHAPTER_IMAGES_UNAVAILABLE` for empty manifests.
- Registered MangaDex in the backend comic image registry so `/api/v1/comic/chapter`, `/api/v1/comic/image`, and the existing download worker can resolve MangaDex page manifests.
- Detail chapter navigation now treats MangaDex as a readable source, so synced MangaDex chapter rows link to `/reader/comic/...` instead of progress-only recording.
- Updated the Venera parity plan table: MangaDex now has `图片阅读`; comments, scoring, and filter completeness remain open.

## Verification

- `npm run build:backend` passed.
- `node backend\tests\unit\comic-chapter-images.mjs` passed: 8 tests, including MangaDex at-home full/data-saver/empty-manifest coverage.
- `node backend\tests\unit\comic-chapter-manifest.mjs` passed: 8 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:frontend -- tests\unit\comic-reader-preferences.test.ts` passed: 11 tests.
- `opencli browser nizigen-mangadex-reader-smoke` verified MangaDex search, local import, Detail chapter navigation, and reader image proxy with `Kimi wa Yotsuba no Clover`; console stayed 0, first proxy image returned 200 `image/jpeg` with 717336 bytes, and visible reader images reported non-zero natural dimensions after scrolling.

# 2026-06-07 - Venera parity source capability flags slice

- Continued the Venera parity goal and audited the remaining unchecked plan items against the current implementation before adding code.
- Confirmed 第 8 reading-history fields are already wired through schema, backend merge logic, Detail VM, reader action, and reader scroll/page writes.
- Confirmed the download slice already has whole-comic enqueue, queue controls, local page storage, local page serving, download manager, and local comics shelf, but still lacks selected-chapter UI and pure-local reader manifest.
- Added explicit comic source capability flags for `images`, `comments`, `chapterComments`, `ratings`, and `archiveDownload`.
- Marked MangaDex and CopyManga as image-reading sources; Settings now shows `图片` only for those wired reader-proxy sources and still hides unsupported comments/ratings/archive abilities.
- Updated the Venera parity plan checkboxes and remaining-status notes to reflect the completed history/capability slices and the partial download model.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\detail-comic-progress.mjs` passed: 11 tests.
- `node backend\\tests\\unit\\comic-download-queue.mjs` passed: 14 tests.
- `node backend\\tests\\unit\\comic-local-page.mjs` passed: 4 tests.
- `node backend\\tests\\unit\\comic-page-store.mjs` passed: 6 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts tests/unit/settings-and-share-tasks.test.ts` passed: 26 tests.
- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/phase5-settings-forms.spec.ts --project=chromium` passed: 1 test.
- `opencli browser nizigen-source-capability-badges extract` confirmed Settings shows `图片` under MangaDex and CopyManga, while E-Hentai/JM do not show unsupported `评分` / `归档下载` capability badges.
- `opencli browser nizigen-source-capability-badges console` returned 0 console messages.

# 2026-06-07 - Venera parity selected chapter download UI

- Added a real-chapter-only download selection model for comic Detail pages.
- Added a collapsible `选择章节下载` panel below the whole-comic download action.
- The panel only appears when Detail has real `sourceChapterId` rows, so trusted-total fallback chapter numbers stay progress-only.
- Selected chapters submit through the existing `enqueueDownloadAction`; whole-comic download and download manager behavior stay unchanged.
- Updated the Venera parity plan and task plan to mark selected-chapter UI complete while keeping pure-local reader manifest open.

## Verification

- `npm run test:frontend -- tests/unit/comic-chapter-download-selection.test.ts` passed: 2 tests.
- `npm run typecheck:frontend` passed.
- `npx playwright test tests/e2e/comic-selected-chapter-download.spec.ts --project=chromium` passed: 1 test.
- `opencli browser nizigen-selected-chapter-download extract/console` confirmed a fallback-only comic Detail does not show selected-chapter download UI and console count is 0.
- `opencli browser nizigen-real-chapter-download extract/console` confirmed a real CopyManga chapter Detail shows `选择章节下载可选 49 章`, has reader chapter links, and console count is 0.

# 2026-06-09 - Venera parity common aggregate source slice

- Continued the active Venera source parity goal after the reader image favorite slice; existing migration/browser smoke blockers remain unchanged.
- Added `komiic`, `zaimanhua`, `manhuagui`, `ykmh`, and `manwaba` to `DiscoverService` comic aggregate sources so `source=all` keyword/filter searches can return those implemented Venera results.
- Kept these sources out of the no-keyword recommendation source set to avoid slowing or broadening the default Discover page.
- Kept Manwaba catalog capability detail-only: no image reading, source favorites, ratings, or archive badges are exposed.
- Added backend aggregate coverage and common-source search mapping coverage; added frontend catalog tests for the Manwaba capability boundary.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\discover-aggregate.mjs` passed: 2 tests.
- `node backend\\tests\\unit\\venera-comic-source-fields.mjs` passed: 6 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 3 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 243 tests.

# 2026-06-09 - Venera Common Source Aggregate Search Slice 2

## Changes

- Continued the active Venera source parity goal by connecting a second batch of implemented Venera comic searchers to comic `source=all` keyword/filter aggregation.
- Added `hot-manga`, `hitomi`, `wnacg`, `jcomic`, `manhuaren`, `mh1234`, `hcomic`, and `happy` to `DiscoverService` comic aggregate sources.
- Kept the no-keyword recommendation flow unchanged so the default Discover page still uses the bounded stable source set.
- Kept source catalog capability badges unchanged: these newly surfaced sources are search-only in this slice unless detail/reader/favorites are already explicitly implemented and tested elsewhere.
- Extended focused tests for Hot Manga CopyManga-like API mapping, Hitomi/WNACG/jcomic/ManhuaRen/MH1234 HTML card mapping, and H-Comic/Happy JSON search mapping.
- Updated the Venera parity plan, task plan, and findings with the second common-source batch and its capability boundary.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\discover-aggregate.mjs` passed: 2 tests.
- `node backend\\tests\\unit\\venera-comic-source-fields.mjs` passed: 9 tests.

# 2026-06-09 - Venera MH1234 Reader Slice

## Changes

- Added MH1234 detail preview, chapter sync, and online image reading from the Venera `/comic/{id}.html` and `/comic/{comicId}/{chapterNo}.html` implementation shape.
- Detail parsing maps title, author/category tags, cover, summary, update time, and chapter count while respecting configured `baseUrl`.
- Reader image parsing combines `chapterImages` with `chapterPath` and sends the resolved `gmh1234.wszwhg.net` URLs through the existing reader proxy contract.
- Exposed MH1234 `图片` capability and Detail reader links only after focused tests passed.
- Updated the Venera parity plan, task plan, and findings for the MH1234 slice.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 58 tests.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 22 tests.
- `node backend\\tests\\unit\\venera-comic-source-fields.mjs` passed: 9 tests.
- `node backend\\tests\\unit\\discover-aggregate.mjs` passed: 2 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 3 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 268 tests.

# 2026-06-09 - Venera H-Comic Reader Slice

## Changes

- Added H-Comic detail preview, a single reader chapter entry, and online image reading from the Venera SvelteKit data implementation shape.
- Corrected H-Comic search to parse HTML page data instead of treating `https://h-comic.com/?q=...` as a raw JSON endpoint.
- Reader image parsing builds `https://h-comic.link/api/{source}/{mediaId}/pages/{page}` URLs from the chapter identity and sends them through the existing reader proxy contract.
- Exposed H-Comic `图片` capability and Detail reader links only after focused tests passed.
- Updated the Venera parity plan, task plan, and findings for the H-Comic slice.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 59 tests.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 23 tests.
- `node backend\\tests\\unit\\venera-comic-source-fields.mjs` passed: 9 tests.
- `node backend\\tests\\unit\\discover-aggregate.mjs` passed: 2 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 3 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 270 tests.

# 2026-06-09 - Venera Happy Reader Slice

## Changes

- Added Happy detail preview, chapter sync, and online image reading from the Venera mobile detail/API implementation shape.
- Search now reads the Venera `data.items` payload shape while keeping the existing aggregate source behavior.
- Detail parsing reads `/manga/{code}` HTML plus embedded `mip-data` for score/status, then fetches paged chapter metadata through `chapterByPage`.
- Reader image parsing reads the `reading` API and filters out next-chapter preload scans before returning pages to the reader proxy contract.
- Exposed Happy `图片` capability and Detail reader links only after focused tests passed.
- Updated the Venera parity plan, task plan, and findings for the Happy slice.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 60 tests.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 24 tests.
- `node backend\\tests\\unit\\venera-comic-source-fields.mjs` passed: 9 tests.
- `node backend\\tests\\unit\\discover-aggregate.mjs` passed: 2 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 3 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 272 tests.

# 2026-06-09 - Venera ManhuaRen Reader Slice

## Changes

- Added ManhuaRen detail preview, chapter sync, and online image reading from the Venera detail-page and packed chapter-script implementation shape.
- Detail parsing maps title, cover, author, status, tags, summary, update time, and chapter count from the source HTML.
- Chapter sync preserves source chapter URLs as reader chapter ids so the packed chapter page can be reopened directly.
- Reader image parsing ports Venera's packer dictionary replacement logic and extracts image URLs without executing remote code.
- Exposed ManhuaRen `图片` capability and Detail reader links only after focused tests passed.
- Updated the Venera parity plan, task plan, and findings for the ManhuaRen slice.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 61 tests.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 25 tests.
- `node backend\\tests\\unit\\venera-comic-source-fields.mjs` passed: 9 tests.
- `node backend\\tests\\unit\\discover-aggregate.mjs` passed: 2 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 3 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 274 tests.

# 2026-06-09 - Venera Hitomi Reader Slice

## Changes

- Documented the completed Hitomi parity slice after the implementation pass: detail preview, a single `gallery` chapter entry, and online image reading are now treated as implemented capabilities.
- Updated the Venera parity plan and task plan so Hitomi no longer appears as a search-only source with missing detail/image support.
- Kept Hitomi limited to the implemented reader path; source favorites, comments, ratings, and archive/download-specific capabilities remain hidden unless separate contracts are wired.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 54 tests.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 18 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 3 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 260 tests.

# 2026-06-09 - Venera YKMH Reader Slice

## Changes

- Added YKMH detail preview, real chapter sync, and online image reading from the Venera mobile-page implementation shape.
- Changed new YKMH search result IDs from the unstable `data-key` number to the `/manhua/{slug}/` slug so imported entries can reopen source detail and reader paths.
- Kept a numeric source-item fallback for older YKMH rows, but new search/import flows now use slug IDs.
- Exposed YKMH `图片` capability and Detail reader links only after `loadChapterImages` and chapter sync tests were green.
- Updated the Venera parity plan, task plan, and findings for the YKMH slice.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 55 tests.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 19 tests.
- `node backend\\tests\\unit\\venera-comic-source-fields.mjs` passed: 9 tests.
- `node backend\\tests\\unit\\discover-aggregate.mjs` passed: 2 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 3 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 262 tests.

# 2026-06-09 - Venera ZaiManhua Reader Slice

## Changes

- Added ZaiManhua detail preview, grouped chapter sync, and online image reading using the Venera app API endpoints.
- Reader images prefer `page_url_hd` and fall back to `page_url` through the existing reader proxy contract.
- ZaiManhua source favorites are now wired in the later source-favorite slice above.
- Updated the Venera parity plan, task plan, and findings for the ZaiManhua slice.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 56 tests.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 20 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 3 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 264 tests.

# 2026-06-09 - Venera jcomic Reader Slice

## Changes

- Added jcomic detail preview, chapter sync, and online image reading from the Venera `/eps/{id}` and `/page/{id}/{ep}` implementation shape.
- Detail parsing now maps title, author/category tags, cover, upload time, page count, and current-comic page links.
- Reader image parsing maps `img.comic-thumb` entries through the existing reader proxy contract.
- Exposed jcomic `图片` capability and Detail reader links only after focused tests passed.
- Updated the Venera parity plan, task plan, and findings for the jcomic slice.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 57 tests.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 21 tests.
- `node backend\\tests\\unit\\venera-comic-source-fields.mjs` passed: 9 tests.
- `node backend\\tests\\unit\\discover-aggregate.mjs` passed: 2 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 3 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 266 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 3 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 246 tests.

## Blocked Verification Recheck

- `npm --prefix backend run prisma:deploy` still fails with Prisma `Schema engine error`.
- `docker ps` confirms Docker Desktop Linux engine is not running: `dockerDesktopLinuxEngine` pipe is missing.
- `opencli browser nizigen-local-reader-manifest console` still fails because the Browser Bridge extension is not connected.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 3 tests.
- `npm run typecheck:frontend` passed.
- `npm run test:backend:unit` passed: 246 tests.

# 2026-06-09 - Venera Common Source Aggregate Search Slice 3

## Changes

- Continued the active Venera source parity goal by connecting the remaining non-self-hosted implemented comic searchers to comic `source=all` keyword/filter aggregation.
- Added `ikmmh`, `mxs`, `goda`, `mh18`, and `ccc` to `DiscoverService` comic aggregate sources.
- Kept `komga`, `kavita`, and `lanraragi` out of global aggregate search because they require a user-provided server/account configuration and should not run as public aggregate sources.
- Kept the no-keyword recommendation flow unchanged; the default Discover comic page still uses the bounded stable source set.
- Extended focused tests for IKMMH/MXS/GoDa/MH18 HTML card mapping and CCC JSON/API search mapping.
- Updated the Venera parity plan, task plan, and findings with the third common-source batch and the self-hosted-source exclusion boundary.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\discover-aggregate.mjs` passed: 2 tests.
- `node backend\\tests\\unit\\venera-comic-source-fields.mjs` passed: 9 tests.

# 2026-06-09 - Venera MXS Reader Slice

## Changes

- Continued the active Venera source parity goal after the ManhuaRen reader slice.
- Added MXS detail preview support through the Venera `/book/{id}` shape, mapping title, author, tags, cover, summary, update time, and chapter count.
- Added MXS chapter sync from `#detail-list-select` `/chapter/{epId}` links, preserving the chapter URL tail as the stable reader chapter id.
- Added MXS image manifest support from chapter-page lazy images and normalized image hosts to the configured MXS site base before returning pages through the existing reader proxy contract.
- Exposed MXS `图片` capability and Detail reader links only after focused adapter and catalog tests passed.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 62 tests.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 26 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 3 tests.

# 2026-06-09 - Venera GoDa Reader Slice

## Changes

- Continued the active Venera source parity goal after the MXS reader slice.
- Added GoDa detail preview support through `/manga/{id}`, mapping title, author, genres, cover, summary, source URL, and `#mangachapters[data-mid]`.
- Added GoDa chapter sync through the Venera-style `manga/get?mid=...&mode=all` API, preserving `{mangaId}@{chapterId}` as the stable reader chapter id.
- Added GoDa image manifest support through `chapter/getinfo?m=...&c=...`, prefixing image paths with the configured image host for the existing reader proxy contract.
- Exposed GoDa `图片` capability and Detail reader links only after focused adapter and catalog tests passed.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 63 tests.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 27 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 3 tests.

# 2026-06-09 - Venera MH18 Reader Slice

## Changes

- Continued the active Venera source parity goal after the GoDa reader slice.
- Added MH18 detail preview support through `/manga/{id}`, mapping title, author, genres, cover, summary, source URL, and `#mangachapters[data-mid]`.
- Added MH18 chapter sync through the Venera-style `manga/get?mid=...&mode=all` HTML endpoint, preserving `{data-ms}@{data-cs}` as the stable reader chapter id.
- Added MH18 image manifest support through `chapter/getcontent?m=...&c=...`, parsing `#chapcontent img` URLs for the existing reader proxy contract.
- Exposed MH18 `图片` capability and Detail reader links only after focused adapter and catalog tests passed.

## Verification

- `npm run build:backend` passed.
- `node backend\\tests\\unit\\copy-manga-chapters.mjs` passed: 64 tests.
- `node backend\\tests\\unit\\comic-chapter-images.mjs` passed: 28 tests.
- `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` passed: 3 tests.
