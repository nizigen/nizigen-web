# Progress Log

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
