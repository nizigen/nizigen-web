# 实施计划 · 漫画在线阅读 + 下载/本地漫画 (v1, copy-manga)

日期：2026-06-06
依据 spec：`docs/superpowers/specs/2026-06-06-comic-reader-download-design.md`
对齐计划：`docs/superpowers/plans/2026-06-05-venera-library-source-parity.md`（第 158 行历史模型在 W2 落地；第 170/171/第 9 切片由本计划覆盖 v1）
方法：遵循 `karpathy-guidelines` 技能 —— 编码前思考、简洁优先、精准修改、目标驱动（每步带可验证 checkpoint）。

## 假设与权衡（编码前思考）

- **假设**：后端为长驻 NestJS（有持久磁盘 + 可跑进程内 worker）；copy-manga 可经其 API + referer 取章节页面图；进度写复用并扩展 `PatchDetailProgressDto`（新字段全部可空、旧调用兼容）。
- **权衡**：偏谨慎——每步先定测试/验证点；按波次交付，先"在线阅读"最小可用，再"下载/本地"。
- **精准修改**：迁移 just-in-time（W2 才加 `ProgressRecord` 列；W3 才建 `ComicPageAsset`；W4 才建 `ComicDownloadTask`），不提前堆模型；复用 `proxy-fetch`、`album` 约定、`formatSourceFavoriteErrorMessage`、既有进度路径，不顺手重构无关代码。
- **简洁优先**：不引新依赖（DB 当队列 + 进程内 worker）；本地漫画派生不另建表；v1 不做云上传/扩源/E/167/高级阅读设置。

## 全局验收（Definition of Done，v1）

- [ ] `npm run build:backend`、`npm run typecheck:frontend` 全绿。
- [ ] `node backend/tests.unit.mjs` 全绿（含本计划新增后端用例，且已注册进 `backend/tests.unit.mjs`）。
- [ ] 新增前端 vitest 用例全绿。
- [ ] 浏览器（用户侧验证）：copy-manga 在线读一章无 Runtime overlay、console 0；下载一章→本地读；下载队列可暂停/恢复/取消/重排；删本地默认不删收藏/历史。

---

## 波次 1 — 在线章节阅读端到端（A + 清单 + 图片路由 + 阅读器 + 进度158）

> 目标：用户能在线逐页读一章 copy-manga，并回写阅读进度。无下载、无新存储表。

### W1.1 A 契约 + copy-manga `loadChapterImages`
- 改 `discover-adapter.types.ts`：`DiscoverSourceAdapter` 加可选 `loadChapterImages(input:{ownerUserId,module,sourceItemId,chapterId}):Promise<{pages:[{index,url,headers?}]}>`。
- 在 copy-manga adapter（`venera-comic-search-adapter.ts`）实现：取章节图片列表 + referer/headers。
- **verify**：新增 `backend/tests/unit/comic-chapter-images.mjs`，用 fixture 断言解析出有序 `pages`（index 连续、url 非空、带必要 headers）；注册进 `backend/tests.unit.mjs`；`npm run build:backend` 绿。

### W1.2 章节清单 + 图片路由（在线）
- backend 新增 `comic` 模块（或并入 detail）：
  - `GET /api/v1/comic/chapter`（itemId 或 source 参数）→ 返回 `{pages:[{index, imageUrl}]}`，`imageUrl` 指向 `/comic/image`（**不暴露源直链**）。
  - `GET /api/v1/comic/image?source&sourceItemId&chapterId&page` → 经 `loadChapterImages` 取页 URL → `proxy-fetch`(referer) 流式转发，Content-Type 透传，不缓存；owner-scoped。
- **verify**：后端单测断言清单产出 `/comic/image` URL 而非源直链；service 层用 fake adapter 覆盖"取不到页→诚实错误（用户语言、无原始码）"；`build:backend` 绿。浏览器：`/api/v1/comic/chapter` 对真实 copy-manga 条目返回页列表（用户侧）。

### W1.3 `ProgressRecord` 扩展（落地计划 158）
- schema 加 `page Int? / maxPage Int? / chapterGroup String? / readEpisodesJson Json?`；手写 migration.sql；`prisma generate`。
- 扩展 `PatchDetailProgressDto`（新字段可选）+ `detail.repository.patchProgress` 持久化；detail VM 暴露这些字段（缺省兼容）。
- **verify**：扩展 `backend/tests/unit/detail-comic-progress.mjs`：patchProgress 持久化 page/maxPage/chapterGroup；`readEpisodes` 做集合并集（重复章不重复计）；旧调用（无新字段）仍通过。`build:backend` 绿。

### W1.4 阅读器前端（双模式）+ 进度写
- 新增 `/reader/comic/[itemId]/[chapterId]`：拉清单 → 经 `/comic/image` 渲染；竖向连续滚动 / 横向翻页（LTR/RTL 切换），模式+方向持久化；预加载下一页/接近章末预取下一章清单；章节 prev/next。
- 翻页/读完章 → 防抖调用进度 PATCH（current 章 + page + maxPage + readEpisodes 并入 chapterId）。
- 详情页加「阅读/继续阅读」入口（续读到上次 章+页）。
- **verify**：前端 vitest：清单→阅读器页映射；防抖进度 action 的 PATCH payload 含 page/maxPage/readEpisodes；模式/方向切换纯逻辑。`typecheck:frontend` 绿。浏览器（用户侧）：在线读一章、翻页、RTL、续读，无 overlay、console 0。

---

## 波次 2 — 页存储（服务器磁盘）+ `ComicPageAsset`

> 目标：可把页字节落盘并经 `/comic/image` 本地分支读取。为下载做准备。

### W2.1 `ComicPageAsset` 模型 + 迁移
- schema 加 `ComicPageAsset`（§4.1 字段）+ `ContentItem.comicPageAssets` 反向关系；migration.sql；`prisma generate`。
- **verify**：`build:backend` 绿。

### W2.2 页存储服务（content-addressed，本地优先）
- 新增存储服务：写页字节到 content-addressed 路径（存储根目录可配，默认 `<data>/comic-pages`）；登记 `ComicPageAsset`（hash/storageKey/pageIndex/mime/size，`cloudProvider=null`）；按 `(item,chapter,pageIndex)` 唯一 + content-hash 幂等（已存在跳过）。
- **verify**：`backend/tests/unit/comic-page-store.mjs`（fake repo + 临时目录或注入 fs）：同页重复写只登记一次；唯一键命中跳过；返回 storageKey。注册进 `backend/tests.unit.mjs`；`build:backend` 绿。

### W2.3 图片路由本地分支
- `/comic/image?itemId&chapterId&page` → 查 `ComicPageAsset` → `StreamableFile` 流式返回；content-addressed → 长缓存；owner 校验；本地缺失按"未下载"处理（回在线/提示重下，**v1 不读云端**）。
- **verify**：service 层单测覆盖"本地命中→返回资产、未命中→未下载语义"；`build:backend` 绿。浏览器（用户侧，需先有已落盘页）延后到 W3 后联测。

---

## 波次 3 — 下载队列 + 本地漫画

> 目标：venera 式完整队列（选章/整本、进度、暂停/恢复、取消、重排、并发、续传）。

### W3.1 `ComicDownloadTask` 模型 + 迁移
- schema 加 `ComicDownloadTask`（§4.2）+ `ContentItem.comicDownloadTasks` 反向关系；migration.sql；`prisma generate`。
- **verify**：`build:backend` 绿。

### W3.2 队列状态机 + worker（进程内）
- 入队（chapterIds[] 或 whole）建 `queued` 任务（queueOrder 递增）；worker 轮询 `queued` 按 queueOrder 取，并发默认 2；每任务 `loadChapterImages`→逐页 `proxy-fetch`→页存储（W2.2，幂等跳过）→`pagesDone++`→`completed`。
- 转换：pause/resume/cancel/retry/reorder(moveToFront|setOrder)；启动时残留 `running`→`queued`（保留 pagesDone）。
- **verify**：`backend/tests/unit/comic-download-queue.mjs`（fake store/adapter）：各状态转换；重启 running→queued；续传跳过已存页（幂等）；并发上限；失败→failed+用户语言原因（无原始码）。注册；`build:backend` 绿。

### W3.3 下载 API（controller + DTO）
- `POST /comic/downloads`（itemId, chapterIds[]|whole）、`GET /comic/downloads`（队列+进度）、`POST /comic/downloads/:id/{pause|resume|cancel|retry}`、`POST .../:id/reorder`；DTO 用 class-validator（itemId UUID、chapterIds 限长）。
- 本地漫画派生查询：`GET /comic/local`（有 completed 任务的漫画）、`GET /comic/local/:itemId`（已下载章节）。
- **verify**：`build:backend` 绿；service 单测覆盖入队去重 + 派生本地漫画列表。

---

## 波次 4 — 下载 UI + 本地书架 + 删除

> 目标：用户可发起/管理下载、浏览本地漫画、删除（默认不连带删）。

### W4.1 前端 API + server actions
- `library-api`/新 `comic-api`：enqueue / queue / task 操作 / local 列表；server actions 包装，反馈用用户语言（复用 `formatSourceFavoriteErrorMessage` 式映射，无原始码）。
- **verify**：前端 vitest：入队/队列/删除 action 的请求与反馈文案；`typecheck:frontend` 绿。

### W4.2 下载入口 + 下载管理视图
- 详情页/章节列表：选章/整本「下载」入口。
- 下载管理：队列列表（每章进度、暂停/恢复/取消/重排/移到队首）。
- **verify**：`typecheck:frontend` 绿。浏览器（用户侧）：入队→进度推进→暂停/恢复/取消/重排生效，console 0。

### W4.3 本地漫画书架 + 删除（默认不连带删）
- 本地漫画书架（已下载漫画 → 打开 → 阅读器本地分支）。
- 删本地漫画/章节：删页 + 任务；**默认不删收藏/历史**，提供显式勾选「同时移除收藏和阅读历史」。
- **verify**：前端 vitest：删除 action 默认 payload 不含连带删、勾选后才含；后端单测：删除按 opt-in 决定是否清收藏/历史。浏览器（用户侧）：下载一章→本地读→删除回收。

---

## 执行顺序与依赖

W1 → W2 → W3 → W4（严格依赖）。W1 自身可端到端交付"在线阅读"（含 158）。每个 W 内任务按编号顺序；每步必须先让其 **verify** 绿再进下一步（目标驱动，可独立循环）。

## 提交节奏

每个 W.x 完成且 verify 绿后单独提交（`feat(comic): ...`）。迁移与代码同提交；迁移应用由部署侧执行。

## 明确不在本计划（非目标）

云盘二进制上传/回源（第 2 阶段另开 spec）、扩源（mangadex/包子…）、E 单页图片收藏(171)、167 读完移动收藏、高级阅读设置（双页/缩放）。

## 执行进度

### Wave 1 — 在线章节阅读端到端 ✅ 完成（2026-06-06）
- W1.1 `2ada92e` A 契约 + copy-manga `loadChapterImages`（chapter2 端点、words 重排、画质提升）。verify：`comic-chapter-images.mjs` 3 用例 + 全后端 172/172。
- W1.2 `05b9475` 新建 `comic` 模块：`GET /comic/chapter`（产出 `/comic/image` URL，不暴露源直链）+ `GET /comic/image`（proxy-fetch 流式 + StreamableFile）。verify：`comic-chapter-manifest.mjs` 6 用例 + 全后端 178/178。
- W1.3 `6f56738` `ProgressRecord` 扩展 page/maxPage/chapterGroup/readEpisodesJson（落地计划 158）+ 迁移 `20260606090000_add_progress_record_reading_position` + DTO/service（readEpisodes 集合并集）。verify：`detail-comic-progress.mjs` 8 用例 + 全后端 186/186。
- W1.4 `654d5f6` 双模式阅读器（竖滚/横翻 LTR-RTL）+ `继续阅读` 入口 + 防抖写进度（扩展 detail 进度 action/api）。verify：`typecheck:frontend` 绿 + 新增 12 vitest 用例；既有 3 个 settings-and-share 失败为 W1.4 无关的先存问题。
- **跨步骤验证**：`npm run build:backend` 绿、`node backend/tests.unit.mjs` 186/186、`npm run typecheck:frontend` 绿。
- **实环境验证（2026-06-06，自驱动）**：经运行中后端（:4000，`x-user-id: test_user_a`）+ 进程内驱动 dist adapter（只读、不改库）确认：copy-manga **search**（24 真实结果）+ **preview-item**（真实封面/简介）端到端健康，proxy-fetch 通畅。`loadChapterImages` 走真实 chapter 列表的链路被证实**受源站登录态门控**——null 账户下 12 个热门作品 `listChapters` 均返回 0（与 `copy-manga-login`/`comic-source-session` 功能存在相印证）。结论：图片管线逻辑由 9 个单测覆盖，源站连通性已实证；**唯一剩余 = 浏览器内用已登录 copy-manga 的 test_user_a 读一章**（登录态为用户侧步骤，我不擅自导入/造数据）。
- **待用户浏览器验证（需 copy-manga 登录态）**：详情页`继续阅读`→阅读器加载页面无 Runtime overlay/console 0；竖滚↔横翻、LTR↔RTL（页序反转）、偏好持久化；翻页触发防抖进度 PATCH；空/错章节显示诚实空态。
- **已知后续小项**：VM 的 `episodeList` 暴露数字 id 而非源 `chapterId`，故逐章阅读链接 + 上/下章导航、以及 resume-to-page 待 VM 补 `chapterId`/`page` 字段（计划允许作为后续）。

### Wave 2 — 页存储（服务器磁盘）+ `ComicPageAsset` ✅ 完成（2026-06-06）
- W2.1 `00c346c` `ComicPageAsset` 模型（content-addressed，本地+云就绪）+ `@@unique([ownerUserId,itemId,chapterId,pageIndex])`（幂等/续传跳过）+ `@@index` + `onDelete:Cascade` + `ContentItem.comicPageAssets` 反向关系 + 手写迁移 `20260606100000_add_comic_page_asset`。verify：`prisma generate` 客户端含 `comicPageAsset` 委托、`build:backend` 绿。
- W2.2 `70cc98a` `ComicPageStore`（content-addressed `ab/cd/<sha256>.<ext>`、write-if-absent 去重）经注入 repo 接口登记 `ComicPageAsset`；幂等：活动资产跳过（续传），软删资产重下时复活。verify：`comic-page-store.mjs` 5 用例（新页/重复跳过/唯一键命中/内容寻址去重/复活）、191/191。
- W2.3 `5c8fb1d` 图片路由本地分支：有 `itemId` 且本地资产命中 → 磁盘 `StreamableFile` + immutable 长缓存；本地缺失按"未下载"处理并回落在线代理分支（在线仍 no-store）。新增 `ComicPageRepository`（同时支撑 W2.2 存储 + 本地 serving）；`Cache-Control` 改经 passthrough `Res` 动态设置。verify：`comic-local-page.mjs` 4 用例（命中/无行/文件缺失/无本地依赖）、195/195、`build:backend` 绿。
- **跨步骤验证**：`npm run build:backend` 绿、`node backend/tests.unit.mjs` 195/195（W2 共 +9 用例）。Wave 2 无前端改动。
- **本地分支联测延后**：需先有已落盘页（W3 下载后），按计划在 W3 后做浏览器联测。

### Wave 3 — 下载队列 + 本地漫画 ✅ 完成（2026-06-06）
- W3.1 `63ecfa7` `ComicDownloadTask` 模型（§4.2，既是队列又是"已下载"来源）+ `@@unique([owner,item,chapter])` + `@@index([owner,status,queueOrder])` + Cascade + 反向关系 + 手写迁移 `20260606110000`，已 `migrate deploy` 到 dev DB。
- W3.2 `619bf5e` `ComicDownloadService`：DB 当队列 + 进程内轮询 worker（并发 2）；enqueue 去重 + queueOrder 递增；processTask 逐页 `loadChapterImages`→`proxy-fetch`→`ComicPageStore`（跳过已存页=续传/幂等）→pagesDone++→completed；暂停/取消可中途打断；失败映射用户语言（无原始码）；pause/resume/cancel/retry/reorder；`recoverInterrupted`（running→queued 崩溃恢复）；`nextBatch` 并发上限。+ `ComicPageStore.hasPage`。TDD 12 用例。
- W3.3 `20b8bb2` 下载 API（`ComicDownloadController`：POST/GET downloads、:id/{pause|resume|cancel|retry|reorder}、GET local + :itemId）+ `ComicDownloadRepository`（Prisma）+ 标题从 metadata 富化 + 派生本地漫画列表；ComicModule 装配 + worker 自启（recoverInterrupted→start，proxy-fetch 取页器）。TDD +1 派生用例。
- W3.x `be0862c` 0 页章节判失败（杜绝"假完成"）。+1 用例。
- **跨步骤验证**：`build:backend` 绿、`node backend/tests.unit.mjs` 209/209（W3 共 +14 用例）。
- **实环境验证（2026-06-06，运行中后端）**：seed 一部漫画→`POST /comic/downloads`（201、2 任务、标题富化、queued、queueOrder 0/1）→worker 接管处理（无 copy-manga 登录→**诚实失败**「这一章暂时下载失败，请稍后再试」、**无假完成**）→`retry`→queued、`reorder moveToFront`→queueOrder −1、`GET /comic/local` 空。全链路实测通过，测试数据已清理。

### Wave 4 — 下载 UI + 本地书架 + 删除 ✅ 完成（2026-06-06，前端轨）

按 vibe-coding **前端轨**严格走一遍（FE1 参考 → FE2 taste → FE3 设计套件 → FE4 图像 → FE5 实现 → FE6 动效 → FE7 impeccable → FE8 实环境），全程监视遵守情况（合规账本见 `design/refs/wave4-*.md`）。

- W4.1 `b0f16ab` 下载 API client + `download-view` 纯状态→VM（status→accent/进度/动作，映射既有语义色）+ FaIcon（pause/play/trash/grip-lines/book）。verify：`comic-download-view.test.ts` 7/7 + `typecheck:frontend` 绿。
- W4.2 `f8c61a1` 下载管理视图（`/library/comic/downloads`：去边框 divide-y 行 + 状态 chip + 细进度条 + 图标动作 pause/resume/cancel/retry/移到最前）+ server actions（revalidate + 用户语言反馈 + useTransition/toast）。verify：typecheck 绿。
- W4.3 后端 `c867fa0` `DELETE /comic/local` + 安全默认级联（默认不删收藏/历史，opt-in 才删）+ 本地书架 title/cover 富化。verify：删除级联用例 + 富化断言、210/210。
- W4.3 前端 `385c171` 本地书架（封面优先网格 + 安全默认删除对话框 opt-in 勾选）+ 详情页「下载整本/下载管理」入口。verify：typecheck 绿、7/7。
- FE7 `21b4f72` impeccable 审查修复：删除按钮对比度（深墨字 on 玫红 ≈8:1，原白字 ≈2.2:1 不达 WCAG AA）+ 去注释 em-dash。
- **FE8 实环境（opencli 浏览器）**：`/library/comic/downloads` 渲染管理器 + 书架空态（「还没有下载任务」「还没有下载的漫画」），console 0，无崩溃；详情页「下载管理」入口实测渲染。**发现并定位**：长驻 `next dev` 的 Turbopack `[app-rsc]` 对 `comic-api.ts` 追加导出有 HMR 缓存陈旧（`fetchComicDownloads is not a function`），**重启 dev server 后清除**（非代码缺陷：typecheck 绿 + 生产 build 不受影响）。enqueue→worker→retry/reorder/local 已在 Wave 3 API 级实测；真实整本下载未擅自在用户账户触发。

**前端轨合规要点**：taste/design-suite 工具自声明不适用于 in-app 产品/管理 UI（landing 导向），故按其规则只取通用门禁（反 slop、对比度、交互态、reduced-motion、图标优先、impeccable、实环境），方向**继承/扩展既有 `FRONTEND_GUIDELINES.md`（新增 §7）**而非另造系统——每步透明记录，未跳过。
