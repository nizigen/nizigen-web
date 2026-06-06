# 漫画在线阅读 + 下载/本地漫画 — 设计 (v1)

日期：2026-06-06
状态：APPROVED（设计已逐节获用户确认；待 spec 评审 + 用户复核后转 writing-plans）
对照对象：`venera-app/venera` 的阅读器、下载、本地漫画（`LocalComic`）能力。
关联计划：`docs/superpowers/plans/2026-06-05-venera-library-source-parity.md` 第 170/171 行 / 第 9 切片。

## 1. 目标与范围

把 venera 的"阅读器 + 下载 + 本地漫画"重生为本项目（Next.js 前端 + NestJS/Prisma 后端）的一个特性。本特性是计划里多数剩余项（158 历史模型、167 读完移动、171 单页收藏、172 能力开关）的真正前置。

按头脑风暴拆解为子系统（A 源图片加载 / B 在线阅读器 / C 下载+本地漫画+队列 / D 本地阅读 / E 单页图片收藏）。本 spec 覆盖 **A + B + C + D**，**仅 copy-manga 首版**；E 与扩源另开。

### 锁定的决策（用户逐条确认）

| 维度 | 决策 |
| --- | --- |
| 存储语义 | **A1 服务端磁盘缓存**（本地优先），数据模型镜像 album 的"本地+云"模型，**云同步就绪**但实际云上传放第 2 阶段 |
| 来源范围 | 仅 **copy-manga** 首版；A 做成可扩展的 adapter 能力，后续逐源接入 |
| 下载模型 | **venera 完整队列**：选章/整本、每章进度、暂停/恢复、取消、重排/移到队首、并发可调、持久化续传 |
| 阅读器 | **双模式**：竖向连续滚动 + 横向翻页（LTR/RTL 切换）、预加载下一页/章 |
| 删本地漫画 | **默认只删页+任务，不连带删收藏/历史**；提供显式勾选「同时移除收藏和阅读历史」 |

### 非目标（v1 明确不做）

- 实际云盘二进制上传/回源（相册式云同步）→ **第 2 阶段**另开 spec。
- copy-manga 以外的来源 → 后续逐源小切片。
- 单页图片收藏（E / 171）、高级阅读设置（双页跨页、缩放档位）、167 读完移动收藏。
- 不引入新依赖（无 Redis/BullMQ）：用 DB 当队列、进程内 worker。

## 2. 现状探勘结论（设计前提）

- 来源 adapter 契约（`DiscoverSourceAdapter`）目前有 `search/getBySourceItemId/listChapters/listFavorites/...`，**没有"加载某章节页面图片"能力** → A 是绝对前置。
- `album` 模块是**纯元数据**：`create()` 仅写 DB 记录（`hash/storageKey/cloudProvider`），**后端无二进制字节存储/serving**；`CreateAlbumAssetDto` 的 `storageKey/cloudProvider` 由客户端提供（字节客户端直传云盘）。`AlbumAsset` 含 `localFileDeletedAt` → 本地+云双层模型可镜像。
- `cloud-provider` 仅 text/JSON 上传（库备份同步），非图片 blob 层。
- `proxy-fetch.ts`（`backend/src/modules/discover/adapters/`）是带代理 + referer/UA 的取数器 → 用于拉源站页面字节。
- 章节存于 `ContentItem.metadata.chapters`（含 `chapterId`、items、total）。
- 进度存 `ProgressRecord`（current/total/unit/status/lastProgressAt），缺 page/group/readEpisode/maxPage（即计划 158）。

> 重要纠偏：设计早期曾假设"复用 album 落盘"，探勘后确认 album 是元数据-only，故本设计需**新建二进制存储 + 图片 serving 基础设施**（这是本特性的一部分）。

## 3. 架构与组件边界

每个单元单一职责、接口清晰、可独立理解/测试。

**后端**
1. **A — 源图片加载能力**（adapter 扩展）：`loadChapterImages(input) → { pages:[{index,url,headers?}] }`。copy-manga 实现。纯数据，给定源漫画+章节返回有序页面图 URL（+ referer/headers）。
2. **图片服务路由** `GET /api/v1/comic/image`：在线＝`proxy-fetch`(referer) 流式转发源图；本地＝`StreamableFile` 从磁盘缓存流式返回。owner-scoped。解决源站 referer/CORS 直链被挡。
3. **章节清单** `GET /api/v1/comic/chapter`：返回有序页列表（页数 + 各页指向 `/comic/image` 的 URL，不暴露源直链）。在线来自 A，本地来自 `ComicPageAsset`。
4. **页存储服务**（服务器磁盘）：把页字节写入 content-addressed 路径，DB 记元数据。云同步就绪（`cloudProvider?`/`localFileDeletedAt?`）。
5. **下载队列**（DB `ComicDownloadTask` + 进程内并发 worker）：状态机 + 持久化 + 重启续传。
6. **本地漫画**：由"有 `completed` 任务/已存页"派生，不另建表。

**前端**
7. **阅读器页**（`/reader/comic/[itemId]/[chapterId]`）：双模式 viewer，经图片路由读，写 158 进度。
8. **下载入口 + 下载管理**：详情/本地漫画页选章/整本入队；下载管理视图显示队列（进度/暂停/恢复/取消/重排）。
9. **本地漫画书架**：已下载漫画列表 → 打开 → 阅读器（本地）。

## 4. 数据模型（Prisma）

沿用项目约定：`uuid` id、`ownerUserId`、`createdByUserId/updatedByUserId`（如适用）、时间戳、`deletedAt`、`@@map` 蛇形。

### 4.1 `ComicPageAsset`（下载的页，content-addressed，本地+云就绪）
字段：`id, ownerUserId, itemId(→ContentItem), chapterId, pageIndex, hash, storageKey, cloudProvider?(null=仅本地), mimeType, sizeBytes, localFileDeletedAt?, createdAt, updatedAt, deletedAt`
- `@@unique([ownerUserId, itemId, chapterId, pageIndex])`（幂等/续传跳过的依据）
- `@@index([ownerUserId, itemId, chapterId])`
- 关系：`item ContentItem @relation(onDelete: Cascade)`
- 来源信息（source/sourceItemId）经 `item` 派生，不冗余存储。

### 4.2 `ComicDownloadTask`（每"漫画×章节"一个任务；既是队列又是"已下载"来源）
字段：`id, ownerUserId, itemId, chapterId, chapterTitle, status, pagesTotal, pagesDone, queueOrder, error?, createdAt, updatedAt, deletedAt`
- `status: String`（`queued|running|paused|completed|failed|canceled`，沿用项目 status 用 String 的约定）
- `@@unique([ownerUserId, itemId, chapterId])`
- `@@index([ownerUserId, status, queueOrder])`
- 关系：`item ContentItem @relation(onDelete: Cascade)`
- **本地漫画派生**：`status=completed` 的任务集合 = 已下载章节；对应页在 `ComicPageAsset`。

### 4.3 `ProgressRecord` 扩展（收编计划 158）
新增可空列：`page Int?`、`maxPage Int?`、`chapterGroup String?`、`readEpisodesJson Json?`（已读章节 id 集合）。阅读器为唯一写入方，使其不再是投机存储。

### 4.4 A 契约（`DiscoverSourceAdapter` 扩展）
```ts
loadChapterImages?(input: {
  ownerUserId: string; module: ModuleType; sourceItemId: string; chapterId: string;
}): Promise<{ pages: Array<{ index: number; url: string; headers?: Record<string, string> }> }>;
```
copy-manga 实现（按其 API 取章节图片列表，附 referer/headers）。

### 4.5 迁移
- 迁移 1：新增 `comic_page_assets` 表。
- 迁移 2：新增 `comic_download_tasks` 表。
- 迁移 3：`progress_records` 加 4 列。
- `ContentItem` 加反向关系（`comicPageAssets`、`comicDownloadTasks`）。
- 手写 migration.sql（对齐既有迁移风格）+ `prisma generate`（无需 DB）；应用迁移由部署侧执行。

## 5. 下载队列机制

### 状态机
```
queued ─→ running ─→ completed
   ↑         │   ├─→ failed(error；retry→queued)
   │         │   └─→ paused(保留 pagesDone)─resume→queued
   └─ reorder/moveToFront 改 queueOrder        cancel: 活动态→canceled(保留已下页；另有 delete 清页)
```

### Worker（进程内、零新依赖）
- 轮询 `status=queued` 按 `queueOrder` 取，最多并发 N（**默认 2**，可配；章内页面顺序下载）。
- 每任务：`loadChapterImages` → 逐页 `proxy-fetch` → 存 `ComicPageAsset`（唯一键 + content-hash 去重）→ `pagesDone++` → 完成置 `completed`。

### 续传/幂等（关键）
- 章内续传 = 重跑时已存在的页（唯一键命中）直接跳过 → 暂停/恢复、崩溃恢复天然按页续传。
- 重启恢复 = 启动时把残留 `running` 重置为 `queued`，保留 `pagesDone`，重新入队。

### 礼貌/并发
- 可配并发度；复用 proxy-fetch 的 referer/UA + 轻微节流，避免打爆 copy-manga。

### API（controller）
- `POST /api/v1/comic/downloads`（itemId, chapterIds[] 或 whole）入队
- `GET /api/v1/comic/downloads`（队列 + 进度）
- `POST /api/v1/comic/downloads/:id/{pause|resume|cancel|retry}`、`POST .../:id/reorder`（moveToFront | setOrder）
- `DELETE /api/v1/comic/local/:itemId`（及 `/:itemId/:chapterId`）删页+任务；**默认不删收藏/历史**，opt-in 才连带删。

## 6. 图片服务 + 阅读器 + 进度

### 图片路由 `/api/v1/comic/image`
- 在线：`?source&sourceItemId&chapterId&page` → A 取页 URL → proxy-fetch(referer) 流式转发，Content-Type 透传，不缓存。
- 本地：`?itemId&chapterId&page` → 查 `ComicPageAsset` → StreamableFile 从磁盘流式返回；content-addressed → 长缓存。**v1：本地页缺失或已驱逐一律按"未下载"处理（回在线或提示重新下载），不读云端**；云端回源（读 `cloudProvider`）属第 2 阶段。
- owner-scoped；本地校验资产归属；不泄露文件系统路径。

### 阅读器（前端）
- 章节清单 → 渲染页（均经 `/comic/image`）。
- 双模式：竖向连续滚动（条漫默认）/ 横向翻页（LTR/RTL 切换），模式+方向持久化。
- 预加载下一页/接近章末预取下一章清单；章节 prev/next + 章节抽屉。
- 本地/在线自动：有下载走本地，否则在线。
- 入口：详情页「阅读/继续阅读」（续读到上次 章+页）、本地漫画书架。

### 进度写入（158）
- 翻页/读完章 → 防抖 PATCH：current(章)+page+maxPage+把 chapterId 并入 readEpisodes。
- 复用并扩展 `PatchDetailProgressDto`（加可选 page/maxPage/chapterGroup/readEpisodes）+ `detail.repository.patchProgress`，保持单一进度写入路径。

## 7. 错误处理（遵循 AGENTS.md：不伪造、不露原始来源错误码）
- 取图失败：每页小重试 N → 仍失败任务 `failed` + 用户语言原因（复用 `formatSourceFavoriteErrorMessage` 式映射），已下页保留可续传；在线单页失败显示重试占位，无 Runtime overlay。
- 来源登录过期（copy-manga token）：提示「需要重新登录这个来源账号」，不伪装。
- 存储写失败/磁盘满：任务 `failed` + 明确原因。
- 图片路由缺页 → 404（触发回在线/重试），不泄露路径。
- 空态诚实：无章节/无页 → 真实空态，不用 mock。

## 8. 测试策略
- 后端单测（TDD，fake repo/adapter，`dist` `.mjs` 风格）：
  - A：copy-manga `loadChapterImages` 解析页列表（fixture）。
  - 队列状态机：enqueue/pause/resume/cancel/reorder/retry 转换；重启 running→queued；续传跳过已存页（幂等）。
  - 页存储：按 (item,chapter,pageIndex)+hash 去重；`localFileDeletedAt` 处理。
  - 进度(158)：`patchProgress` 持久化 page/maxPage/readEpisodes；readEpisodes 集合并集；detail VM round-trip。
  - 章节清单产出 `/comic/image` URL 而非源直链。
- 前端单测（vitest）：阅读器防抖进度写 payload；清单→阅读器映射；下载入队/队列 action 用户语言反馈（无原始码）。
- 集成/浏览器（用户验证，需 DB/浏览器）：真实字节流、阅读器视觉（双模式/RTL）、copy-manga 端到端下载。按前例标注为用户侧验证项。

## 9. 分期与建造顺序

**v1（本 spec），建议实现波次：**
1. A 源图片加载（copy-manga）+ 章节清单 + 图片路由（在线）。可先让"在线阅读"端到端跑通。
2. 页存储服务 + `ComicPageAsset` + 迁移。
3. 下载队列（`ComicDownloadTask` + worker + 状态机 + 续传）+ 下载 API。
4. 阅读器前端（双模式）+ 本地读 + 写 158 进度（含 `ProgressRecord` 扩展迁移）。
5. 下载 UI/管理 + 本地漫画书架 + 删除（默认不连带删）。

**后续阶段（各自另开 spec）：**
- 第 2 阶段：相册式云同步（逐 provider 二进制上传 + 本地驱逐/云回源 + 跨设备）。
- 扩源：mangadex / 包子 / …（逐源实现 `loadChapterImages`）。
- E 单页图片收藏（171）；167 读完移动收藏（届时被阅读器触发 + display_order 解锁）；高级阅读设置。

## 10. 风险与开放点
- **存储增长**：服务器磁盘随下载增长，需 v1 至少有"删本地漫画/章节"回收；配额/驱逐策略随第 2 阶段云同步细化。
- **源站反爬/限速**：copy-manga 可能对批量取图限速；worker 节流 + 失败重试 + 续传缓解。
- **serverless 不适用**：本设计假设**长驻** NestJS（有磁盘 + 进程内 worker）。若改 serverless 部署，队列/存储需改造（届时第 2 阶段云同步反而更契合）。
- **进度路径复用**：扩展 `PatchDetailProgressDto` 须保持旧字段兼容（page 等均可空）。
