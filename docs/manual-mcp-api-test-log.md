# Manual MCP API Test Log

Last updated: 2026-05-10
Method: Playwright MCP, real page clicks only.

## Legend
- `DONE`: verified via page click and visible feedback.
- `TODO`: not verified yet in this manual MCP pass.

## API Checklist

### Settings / Health
- [x] `GET /api/v1/health` - DONE
- [x] `GET /api/v1/health/metrics` - DONE
- [x] `PATCH /api/v1/settings/section` - DONE (DB JSON confirmed)

### Circle / Share
- [x] `POST /api/v1/circle/posts` - DONE
- [x] `POST /api/v1/circle/posts/:id/share` - DONE
- [x] `POST /api/v1/share/circle/post/:postId/revoke` - DONE
- [x] `DELETE /api/v1/circle/posts/:id` - DONE (DB state confirmed)
- [x] `GET /api/v1/share/circle/:shareId` - DONE

### Album
- [x] `POST /api/v1/album/assets/folders` - DONE
- [x] `POST /api/v1/album/assets/:id/references` - DONE
- [x] `POST /api/v1/album/assets/:id/verify-cleanup` - DONE
- [x] `GET /api/v1/album/assets/:id/references` - DONE
- [x] `GET /api/v1/album/assets` - DONE
- [x] `POST /api/v1/album/assets` - DONE (DB row confirmed)
- [x] `POST /api/v1/album/assets/:id/trash` - DONE (DB state confirmed)
- [x] `POST /api/v1/album/assets/:id/restore` - DONE (DB state confirmed)
- [x] `DELETE /api/v1/album/assets/:id/purge` - DONE (DB row removal confirmed)

### Detail
- [x] `GET /api/v1/detail/:module/:id` - DONE
- [x] `PATCH /api/v1/detail/:module/:id/progress` - DONE (entry click + feedback)
- [x] `PATCH /api/v1/detail/:module/:id/rating` - DONE (entry click + feedback)
- [x] `POST /api/v1/detail/:module/:id/moments` - DONE (entry click + feedback)

### Discover / Library / Dashboard / Calendar / Mine
- [x] `GET /api/v1/dashboard` - DONE
- [x] `GET /api/v1/library/:module` - DONE
- [x] `GET /api/v1/discover/:module` - DONE
- [x] `POST /api/v1/discover/import` - DONE (DB row confirmed)
- [x] `GET /api/v1/calendar` - DONE
- [x] `POST /api/v1/calendar/future/:eventId/adjust` - DONE (DB change confirmed)
- [x] `POST /api/v1/calendar/future/:eventId/reset` - DONE (DB change confirmed)
- [x] `GET /api/v1/mine/profile` - DONE
- [x] `PATCH /api/v1/mine/profile` - DONE
- [x] `PATCH /api/v1/mine/share-policy` - DONE
- [x] `PATCH /api/v1/mine/favorites` - DONE
- [x] `PATCH /api/v1/mine/scope` - DONE
- [x] `GET /api/v1/mine/share` - DONE

## Evidence Notes
- 2026-05-10:
  - Settings: disable source click succeeded with visible message.
  - Circle: create/share/revoke clicks succeeded with visible messages.
  - Album: create folder/ref/verify/refs clicks succeeded with visible messages.
  - Detail: clicked progress/rating/moment/conflict entries on `/detail/anime/11111111-1111-4111-8111-111111111111`; conflict path showed `保存失败: NOT_FOUND` (failure surfaced correctly).
  - Mine: clicked preview share page and submitted Profile/Share Policy/Favorites/Scope forms; all showed success messages.
  - Calendar: inserted real UUID events into `calendar_events`, clicked `adjust/reset` on `11111111-1111-4111-8111-111111113101`; DB query confirmed `occur_at`/`is_user_adjusted` updates.
  - Discover import: clicked first `导入` on `/discover/anime?source=anilist&q=鬼人`; DB query confirmed new row in `discover_import_records` with `source_item_id=anilist-anime-鬼人-1`.
  - Album asset lifecycle: click-created asset row confirmed in `album_assets`; clicked trash/restore/purge for `809f3e5e-1fea-4442-820b-a37c0cea8256`, DB showed deleted flag on/off and final row count = 0.
  - Share public GET: created share from real post, fetched `/share/circle/0b4b2b62-327e-4d45-bdb7-60f6149c70c1` successfully.
  - Circle delete: clicked `delete(api)` for `946bcfdd-9f07-4f6d-80e7-d9ec8c9fda9e`; DB confirmed `deleted_at` set (soft delete).
  - GET stack: visited `/dashboard`, `/library/anime`, `/discover/anime`, `/album` with real rendered data.
  - Settings section patch: clicked `置顶 anilist` on settings page; DB `settings_profiles.discover_sources_json.anime.priority` became `["anilist","bangumi"]`.
  - Bangumi real source: visited `/discover/anime?source=bangumi&q=鬼人`, rendered real Bangumi subjects (e.g. `鬼人幻灯抄`, sourceItemId `bangumi-404753`) with non-stub metadata and covers.

## 2026-05-10 - Playwright MCP 手工点击回归（小块 11：Bangumi comic/novel/goods 导入入库）

- 测试方式：
  - 真实页面点击 `导入`（非直调 API），每次点击后立即查询 PostgreSQL `discover_import_records`。
- 本小块已验证入口：
  - `POST /api/v1/discover/import`（module=`comic`）
    - 页面：`/discover/comic?source=bangumi&q=鬼` 点击首条 `导入`
    - DB：`source_item_id=bangumi-501811`，`created_at=2026-05-10 07:33:18.2+00`
  - `POST /api/v1/discover/import`（module=`novel`）
    - 页面：`/discover/novel?source=bangumi&q=鬼` 点击首条 `导入`
    - DB：`source_item_id=bangumi-501811`，`created_at=2026-05-10 07:34:13.664+00`
  - `POST /api/v1/discover/import`（module=`goods`）
    - 页面：`/discover/goods?source=bangumi&q=鬼` 点击首条 `导入`
    - DB：`source_item_id=bangumi-501811`，`created_at=2026-05-10 07:34:39.466+00`
- 结果：
  - 三个模块均完成真实 Bangumi 推荐页导入，且已看到数据库新增记录，非假数据路径。

## 2026-05-10 - Playwright MCP 手工点击回归（小块 12：AniList + Bangumi Discover 回归）

- 测试方式：
  - 真实页面访问与点击 `导入`，不直连 API；每次点击后立即查询 PostgreSQL `discover_import_records`。
- AniList 验证：
  - `GET /api/v1/discover/anime`：
    - 页面：`/discover/anime?source=anilist`
    - 结果：默认推荐渲染真实 AniList 条目，如 `Wistoria: Wand and Sword Season 2`、`ONE PIECE`
  - `GET /api/v1/discover/anime?q=鬼人`：
    - 页面：`/discover/anime?source=anilist&q=鬼人`
    - 结果：进入关键词结果态，显示 `Sword of the Demon Hunter: Kijin Gentosho`，结果数为 `1`
  - `POST /api/v1/discover/import`（module=`anime`, source=`anilist`）：
    - 页面：点击 `/discover/anime?source=anilist` 首条 `导入`
    - DB：`source_item_id=anilist-182300`，`created_at=2026-05-10 10:59:21.602+00`
  - `GET /api/v1/discover/comic`：
    - 页面：`/discover/comic?source=anilist`
    - 结果：默认推荐渲染真实 AniList manga 条目，如 `The Knight Only Lives Today`、`One Piece`
  - `POST /api/v1/discover/import`（module=`comic`, source=`anilist`）：
    - 页面：点击 `/discover/comic?source=anilist` 首条 `导入`
    - DB：`source_item_id=anilist-177706`，`created_at=2026-05-10 11:00:17.262+00`
- Bangumi 回归：
  - `GET /api/v1/discover/anime`：
    - 页面：`/discover/anime?source=bangumi`
    - 结果：默认推荐仍渲染真实 Bangumi 条目，如 `海豹宝宝`
  - `POST /api/v1/discover/import`（module=`anime`, source=`bangumi`）：
    - 页面：点击 `/discover/anime?source=bangumi` 首条 `导入`
    - DB：`source_item_id=bangumi-1530`，`created_at=2026-05-10 11:00:55.138+00`
  - `GET /api/v1/discover/comic`：
    - 页面：`/discover/comic?source=bangumi`
    - 结果：默认推荐仍渲染真实 Bangumi 条目，如 `ちょびっツの「ツ」の字 - Chobits Fan Book`
  - `POST /api/v1/discover/import`（module=`comic`, source=`bangumi`）：
    - 页面：点击 `/discover/comic?source=bangumi` 首条 `导入`
    - DB：`source_item_id=bangumi-11`，`created_at=2026-05-10 11:01:31.695+00`
- 结果：
  - AniList `anime/comic` 已完成“默认推荐 + 搜索态 + 导入入库”闭环；
  - Bangumi `anime/comic` 回归通过，本次 AniList 改造未破坏既有真实数据链路。

## 2026-05-10 - Playwright MCP 手工点击回归（小块 13：Bangumi comic + Steam game 入库与详情）

- Bangumi comic：
  - 打开 `/discover/comic/preview?source=bangumi&q=鬼&sourceItemId=bangumi-501811`
  - 页面可见 `返回`、`收藏`、`简介`
  - 点击 `收藏` 后页面反馈 `已加入收藏。`
  - DB：
    - `content_items.id=fce77a01-ca08-41ec-ba63-f68ddc0cb77b`
    - `title=鬼`
    - `source=bangumi`
    - `source_item_id=bangumi-501811`
    - `favorite=true`
  - 详情页 `/detail/comic/fce77a01-ca08-41ec-ba63-f68ddc0cb77b` 可正常打开，页面可见 `收藏: 是`、`来源: bangumi`、`Comic 语义`
- Steam game：
  - 首次打开 `/discover/game?source=steam` 命中过一次超时空态；刷新后恢复真实推荐列表。
  - 打开 `/discover/game/preview?source=steam&sourceItemId=steam-2483190`
  - 页面可见 `平台 Windows`、`开发 Playground Games`、`发行 Xbox Game Studios`、`简介`
  - 点击 `收藏` 后页面反馈 `已加入收藏。`
  - DB：
    - `discover_import_records.source_item_id=steam-2483190`
    - `imported_item_id=93a0d3c8-274f-4f95-8cc7-3cb042b5e7dc`
    - `content_items.title=极限竞速：地平线 6`
    - `favorite=true`
  - 详情页 `/detail/game/93a0d3c8-274f-4f95-8cc7-3cb042b5e7dc` 可正常打开，页面可见 `收藏: 是`、`来源: steam`、`Game 语义`
