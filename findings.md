# Findings

## 前端用户心智收口（2026-05-13）关键发现

1. 当前项目最大的问题已经不再是“前端还没接后端”，而是很多页面虽然有真实数据和真实写入，但页面语言仍在暴露实现视角、接口视角和调试台心智。
2. `dashboard` 的问题不是缺卡片，而是首页语气错了；它更应该回答“今天继续什么”，而不是表现成产品宣传页。
3. `library` / `discover` / `calendar` / `detail` 各自都有同一种问题：真实功能已经存在，但主标题、筛选项、动作文案仍然按开发者语义命名，导致用户必须先理解实现再理解功能。
4. `create` / `edit` 这类尚未落地完整能力的路径，不应该伪装成“待完成的真页面”；更好的做法是诚实地把用户导回当前真实支持的主路径。
5. `share` 页面的公开心智和后台心智必须彻底分离；哪怕数据结构里天然带 `shareId / generatedAt`，也不该把这些实现字段放在公开页面主视觉里。
6. `settings` 的结构已经比早期版本清楚很多，但只要主要分区名和反馈文案仍然是英文/后台术语，用户就会继续把它理解成控制台而不是“我的偏好中心”。
7. 这轮验证里，`typecheck + unit tests` 已经覆盖了改动安全性，但 `routes.spec.ts` 的失败根因是本地 `3000/4000` 未监听；这说明当前线程里“环境可达性”和“代码回归”必须分开记录，否则很容易误把环境问题当成 UI 回归。
8. `next build` 失败并不总是业务代码问题；在这个仓库里，根 `tsconfig.json` 如果把 `backend/**` 一起纳入，会让 Next build 被 backend 的独立 TS 路径问题拖死。对前端仓库来说，root tsconfig 必须明确收窄到前端范围。
9. 对“用户心智重构”类任务，最有价值的自动化验证不是 API 覆盖本身，而是 `routes.spec.ts + spec-audit.spec.ts` 这种直接面向页面文案、入口和主路径结构的回归组合。

## Phase 1 关键发现

1. 前端当前主流程原先几乎不请求后端 API，主要依赖 mock/in-memory 服务层。
2. 接入后端时需要统一处理：
   - `x-user-id` 请求头
   - `{ data: ... }` 响应包裹结构
   - 错误响应 `{ error: { code, message, traceId } }`
3. 已将 `USE_BACKEND_MAIN_PATH` 改为默认开启；仅在显式配置为 `false` 时关闭，避免误用 mock 为主路径。
4. 当前 `npm run typecheck` 会扫描 `backend` 并因既有配置问题失败，不适合用作本次前端 Phase 1 的单独验收门槛；建议后续拆分前后端 typecheck 命令。

## Phase 2 关键发现

1. `calendar/circle/album/mine/settings/share` 已完成 API-first 接线，但后端返回结构与前端展示模型并不完全一致，必须保留字段归一化与 seed 回退。
2. `share` 页面在 `revoke/reset` 场景需要优先本地状态，否则后端公共投影可能覆盖测试里的即时撤销预期。
3. 在默认开启后端路径的条件下，discover 关键词结果可能与旧 mock 文案不同，E2E 断言应改为语义匹配（例如匹配关键词），而不是绑定固定标题。
4. `settings` 页面已接入 `/health` 与 `/health/metrics` 并展示状态入口，可用于快速判断后端连通性。

## Phase 3 关键发现

1. 当前页面写操作采用 server component query-action 触发，实际 API 请求由 Next 服务端发起；Playwright 无法通过浏览器侧 `waitForResponse` 直接抓到这些请求。
2. 对于 `detail progress/rating` 这类带 optimistic lock 的接口，若缺少真实 `updatedAt`，可能出现 `409`，因此页面反馈必须明确展示错误码。
3. `discover` 与 `album` 的固定 seed 文案断言在后端模式下不稳定，E2E 应优先断言语义元素（关键词、结构）而不是固定标题。
4. 写入口接入后，最小可验证链路应包含“入口可点击 + 页面反馈可见 + 不破坏既有路由回归”。

## Phase 4 关键发现

1. 在当前架构下（server component + query action），API 请求多由服务端发起，浏览器侧网络拦截并不完整，因此覆盖验证应以“入口 + 反馈 + 路由稳定性”为主证据。
2. optimistic lock 冲突（409）需要专门设计可复现场景，不能依赖随机时间戳误差。
3. 全量 API 声明“已接入”必须配套矩阵化证据（endpoint -> 入口 -> 用例 -> 状态），否则不可审计。
4. `PARTIAL` 项可通过单独的入口覆盖用例分批消化，不需要每次重写主路由回归用例。

## Phase 5.1 关键发现

1. Next.js `use server` 文件只能导出 async 函数，不能导出普通对象常量；初版表单状态常量需要放到 client 组件中。
2. `useActionState + useFormStatus` 可以在不引入额外依赖的前提下实现提交中禁用态和就地反馈，适合从 query-action 向真实表单过渡。
3. Settings 的 section-patch 是“整段覆盖”语义，表单 action 需要先读取当前 payload 再做最小合并，避免误覆盖其他字段。
4. Detail 当前仍使用“当前时间戳”作为 optimistic lock 的 expectedUpdatedAt，存在高概率冲突；后续应引入真实 `updatedAt` 字段并随详情读取返回。
5. Album 的资产级写入口较多（trash/restore/purge/ref/verify/refs），表单化后更适合继续做聚合结果视图，否则页面会出现过多离散反馈文本。

## Phase 6 AniList 关键发现

1. AniList 在本项目规格里只对应 `anime` 与 `comic` 两类 metadata source，不应扩写到 `novel/game/goods`。
2. 只在前端禁用 mock 回退是不够的；后端 `discover.service` 也会在 adapter 失败时回退到 `contentItem`，同样会制造“像是真的”假象。
3. 现有 Discover 导入覆盖曾依赖 stub 生成的固定 `sourceItemId`；一旦改成真实源，自动化必须改成“先搜索、再点击导入”的路径。
4. AniList 实际可稳定提供：
   - `anime` 搜索结果（例如 `鬼人` -> `anilist-143598`）
   - `comic` 搜索结果（例如 `鬼` -> `anilist-43204`）
   推荐态与导入入库仍需要继续做 MCP/DB 证据闭环。

## Discover 预览页 关键发现

1. `discover` 与 `library` 是两条不同用户流：前者是“浏览/筛选/预览外部源”，后者是“已入库条目管理”，不能共用同一详情界面。
2. 对 discover 来说，正确动作是“卡片 -> 独立预览页 -> 收藏（必要时先导入）”，而不是“卡片 -> 直接进入 library detail”。
3. 当前无需先扩一个新的远端详情 API；基于现有 discover 列表数据就足够搭建预览页，相关作品也可先使用同源推荐集合。
4. 预览页收藏成功后必须留在预览页内反馈状态，否则会把用户心智重新拉回 library 管理页。

## Discover 模块/分类边界 关键发现

1. `discover` 顶部模块导航只能表达 IA 模块边界，不能被替换成 `日漫/国漫/剧场/特摄` 这种内容分类，否则会把“模块”和“筛选”混成一层。
2. 正确做法是：
   - 第一层：模块导航（动画/漫画/小说/游戏/周边）
   - 第二层：来源切换（bangumi/anilist/...）
   - 第三层：来源内部筛选（tag/sort 等）
3. 按当前 Bangumi 接入链路，最稳妥可直接落地的真实筛选维度是 `tag` 与 `sort`；像“地区/频道”这类如果后端契约和来源字段没真支持，就不该先做假 UI。

## Bangumi 筛选能力 关键发现

1. Bangumi `GET /v0/subjects` 可稳定承接 browse 场景，且 `year` 是真实可用参数。
2. `platform` 字段会直接出现在 Bangumi 返回结果里，可用于后端做“形式”过滤：
   - anime 顶部样本里可见 `TV / OVA / 剧场版`
   - comic 顶部样本里可见 `漫画 / 小说`
3. `channel/播放电视台` 不适合当前列表页直接做筛选：
   - 这类信息主要在详细 infobox 中，不是稳定的列表级 query 能力
   - 所以当前不应先做“频道”假按钮

## Discover 预览页字段边界 关键发现

1. 参考 Bangumi 详情页时，不应该机械照搬整块 staff/infobox；对 discover preview 来说，保留“用户决策需要的字段”就够了。
2. 当前最合适的一组字段是：
   - 标题
   - 别名
   - 放送开始/出版开始
   - 形式
   - 评分
   - 标签
   - 简介
   - 排名/状态（有则显示）
3. 返回操作只保留一个即可；discover preview 不是 library detail，不需要双返回或管理型工具栏。

## Steam 接入 关键发现

1. Steam 在当前仓库里原先只有 `source=steam` 的占位名字，后端实际仍是 stub；如果不同时收紧前后端回退策略，页面会继续显示“像是真的”的本地假数据。
2. 现有 integration test 里的 `persona-${suffix}` 只适合 stub，不适合真实远端搜索；真实来源测试必须改用稳定可命中的关键词。
3. 仅接通搜索结果还不够；`game` 模块至少要把 `platforms/developers/publishers/playModes` 显示出来，否则 Steam 元数据虽然入 payload，但用户侧不可见。

## IGDB / VNDB 接入 关键发现

1. `IGDB` 与 `VNDB` 都应归入 `game` discover 链路，而不是 `novel`；这和规格里的 “VN is NOT in novel” 一致。
2. `IGDB` 不是公开免鉴权源，接入必须依赖 Twitch client-credentials；在没有 `IGDB_CLIENT_ID/IGDB_CLIENT_SECRET` 的环境里，正确行为应是 `UNCONFIGURED + 空结果`，而不是回退本地 mock。
3. `VNDB` 可直接提供真实 VN 搜索结果，适合作为 `game` 模块里的视觉小说来源；但它返回的结构更偏 VN 元数据，不像 Steam/IGDB 那样天然带完整平台/发行信息，所以当前 `platforms/publishers/playModes` 允许为空。

## VNDB 模块归属调整 关键发现

1. 虽然最初规格把 VN 放在 `game` discover 链路里，但当前产品决策优先于旧规格，因此已将 `VNDB` 实际挂载改回 `novel`。
2. 这类“规格与当前决策冲突”的场景，代码和默认配置必须一起改：
   - discover adapter 支持模块
   - 前端来源列表
   - settings 默认 priority / enabled
   - 回退策略与单测

## IGDB Windows 联调 关键发现

1. 当前这台 Windows 机器上，Twitch/IGDB 的问题不在凭证，而在 Node 网络栈：
   - `fetch` 会报 `UND_ERR_CONNECT_TIMEOUT`
   - `node:https` 也会在 token 阶段超时
   - 但 `PowerShell Invoke-RestMethod` 与 `curl.exe` 可以稳定成功
2. 因此 `IGDB` 接入不能只验证“同一台机器 curl 可用”，必须验证“后端 Node 进程内可用”；两者在这个环境里并不等价。
3. 对当前仓库，最务实的修复是让 `igdb-adapter` 在 Windows 下走 `curl.exe`，绕开 Node HTTP/TLS/代理兼容问题；其他平台仍可保留 `node:https` 兜底。
4. 修复后应以这两个信号作为完成标准：
   - `GET /api/v1/discover/game?source=igdb&q=persona` 返回真实结果
   - `GET /api/v1/settings` 中 `discoverSources.health.igdb` 刷新为 `healthy: true`

## Discover / Album 页面收敛 关键发现

1. `discover` 列表的大屏问题不只是“卡片本身太大”，还包括网格列数偏少；只缩字体不够，必须同时把列表节奏收成 6 列，卡片才会真正显得轻。
2. `album` 当前首页的主要问题不是缺接口，而是页面语义还停留在“动作验证台”；在不改后端的前提下，先重组为“概览 + 入口 + 资产池”能明显提升可用性。
3. `album` 的 `trash/restore/purge/ref/verify/refs` 现阶段仍然很多，但它们更适合被保留在资产卡片内部，而不是散落成全页级按钮区。
4. 对这类正在 API 接线中的页面，先做“结构收敛”比继续加新功能更值钱：用户能先看懂入口和层级，后续再替换细节数据不会反复推翻布局。

## Album Google Photos 改版 关键发现

1. 相册页要接近 Google Photos，首页就不该先落在“单张素材”，而应该先落在“相册集合”；你给的两张参考图本质上就是“总览页 -> 单相册页”的双层结构。
2. 在当前 API 条件下，最合理的做法是：
   - 首页用 `folders + virtual system albums` 组织成相册卡片；
   - 子页先复用统一素材流；
   - 等后端补 `folder contents` 再把系统/自定义相册切成真实内容查询。
3. 系统相册入口不需要等后端先建库；前端可以直接显式生成 `anime/comic/novel/game/goods` 这组系统目录，先把 IA 和交互建立起来。
4. “保留 API 入口” 不等于把页面做回调试台；更好的方式是把这些入口沉到底部工具区，让它们继续可测，但不抢相册主视觉。

## Album 视觉继续收敛 关键发现

1. 真正接近 Google Photos，不只是“黑底 + 图片”，而是头部信息层级要极弱、相册卡片要以大封面为主、按钮要退居辅助位。
2. 单相册页的关键不是额外面板，而是：
   - 极大的标题
   - 一行日期范围
   - 下面直接进入图片流
3. 当前后端还没有真实 `folder contents` 读模型时，先把详情页做成统一瀑布流是合理过渡；这样后面切真实数据时不用重做布局。
4. Playwright MCP 在这个会话里多次出现快照/文本串页，说明它更适合验证“关键可见文本和点击落点”，不适合把整个视觉结果完全依赖为唯一证据。

## Album UI 重构（2026-05-11）关键发现

1. 当前相册页视觉已接近产品形态，但系统/自定义/详情的数据仍存在大量占位映射，真实后端语义不足。
2. 相册写入入口目前存在 query action 与表单 action 混用，交互模型不统一，影响可理解性和可测性。
3. 若要支持系统相册“模块级 + 条目级”真实展示，必须新增后端查询接口，而不是由前端继续假聚合。
4. 相册改造最稳路径是后端先行（真实数据契约）再做视觉重排，最后补写入闭环与证据化验收。
5. 侧边栏已提供模块上下文时，默认页顶部重复模块标题/简介会造成视觉冗余，应统一移除，仅保留侧边栏高亮与页面内必要分节标题。
6. Settings 页面同样适用“默认页去重页头”规则：当侧边栏 active 已提供上下文时，顶部重复模块名/简介应移除。
7. Settings 改造应维护独立 spec 文档，避免与总 MVP 规范混写导致执行边界不清。

## Calendar 周表改造（2026-05-11）关键发现

1. 在不改变 Calendar 双轴 IA 的前提下，将“追番周表”作为 `future` 次级视图是最稳方案。
2. 周表数据应由后端聚合输出固定 7 天结构，避免前端长期承担假聚合逻辑。
3. 周几切换本地过滤、跨周切换后端请求，可以兼顾交互速度与数据准确性。
4. `adjust/reset` 在周表内应采用轻量菜单入口，避免卡片主视觉被写操作按钮打断。

## Album Real Data 改造（2026-05-11）关键发现

1. `apiRequest` 在前端已经自动解包 `{ data: ... }`，因此 album API 层不应再定义二次 `{ data: ... }` 包装类型；否则会造成类型与运行时不一致。
2. 从“mock fallback”切向“real-data + empty state”时，服务层失败回退应该返回空集合而不是伪数据，这样页面问题会被尽早暴露并可测试。
3. `system/:module/:itemId` 里存在 `all-assets/recent-imports` 这类虚拟 itemId，需要在 service 层短路，不应强行走 references 的 `itemId` 精确过滤。
4. 回收站 purge 交互必须做二次确认；直接 destructive 按钮会导致误删风险，且很难通过 E2E 证明“有防误触机制”。
5. Windows 下 backend integration 启动脚本直接 `spawn('npm')` 不稳定，使用 `cmd /c npm run start` 更可靠；否则测试会被环境问题误判为代码失败。
6. 本轮 integration 最后阶段报错来自本地 `DATABASE_URL` 缺失，属于环境配置阻塞而非 album 逻辑回归。

## Album 图片可见性修复（2026-05-11）关键发现

1. 后端返回的 `thumbnailUrl=/api/v1/storage/...` 如果前端没有同路径路由，会直接在 `3000` 上 404，导致“所有图片都看不到”。
2. 对开发环境最稳妥的补救是前端提供同路径 route handler，把 `storageKey` 映射到本地目录读取，并在缺图时返回占位图而不是 404。
3. 自定义相册页必须按 `folderId` 做后端 scoped 查询；用“active 全量列表”代替会产生明显的数据串页（看到别的相册的图）。

## Album system auto-sync（2026-05-11）关键发现

1. 仅有 `sourceType=detail_capture` 不足以自动归档到系统相册；必须同时提供明确的 `module + itemId` 才能建立可追踪的 system reference。
2. dedupe 场景下不能只返回“已有资产 id”就结束，否则旧资产会长期缺失 system reference；应在 dedupe 命中后继续执行“补引用”逻辑。
3. Playwright 中直接 `request.post('/api/v1/...')` 默认走前端 baseURL；对后端写接口校验应显式使用 `BACKEND_BASE_URL`，避免误判 404。

## Spec Gap + Mine Autosave（2026-05-12）关键发现

1. Mine 从 server action 表单切到“浏览器直连 backend PATCH”后，若未显式开启 CORS，会在浏览器端表现为 `net::ERR_FAILED`，并在 UI 上出现 `UNKNOWN_ERROR`；这不是业务逻辑错误，而是跨域链路中断。
2. `ModuleType` 扩展 `circle` 会触发前端大量 `Record<ModuleType, ...>` 类型连锁；最稳方案是：
   - 对真正支持 discover 的路径收窄为 `DiscoverModule`（anime/comic/novel/game/goods）；
   - 对通用映射补齐 `circle` 默认键，避免“隐式遗漏”。
3. Circle 结构化 media 改造后，`outbox payload` 不能继续沿用 `mediaUrls`；必须保留 `mode/assetId/tempUploadKey/...`，否则异步消费端无法精确区分 `upload` 与 `album_ref`。
4. Prisma migration 在 Windows 下用 PowerShell 写文件时，BOM 很容易导致 `P3006`（`syntax error at or near "﻿"`）；迁移 SQL 必须使用 UTF-8 无 BOM。
5. 本地 backend integration 现存 `PATCH /settings/section` 404 仍是独立历史问题，不属于本次 spec-gap/mine autosave 改动引入。
## Circle 交互与媒体链路（2026-05-12）关键发现

1. Circle 的“更多操作”如果做成卡片内部的普通绝对定位下拉层，在长信息流里会被后续卡片遮挡；更稳的做法是直接升格为 action sheet / modal layer。
2. `album_ref` 媒体不能把 `assetUrl` 存成抽象的 `reference/:assetId` 占位路径，否则前端没有真实文件解析能力时就会直接 404；写入时就应该落成真实可读的缩略图路径。
3. 就算后端修好了新写入路径，历史 Circle 帖子里已经写坏的 `album_ref` 地址也仍会继续坏；因此读取层必须带一层“按 assetId 反查 storageKey”的兼容修复。
4. Mine 当前后端实际支持 `displayName/avatarUrl/identityTags` 写入，但前端之前只暴露了 `displayName/headline/bio`；这会导致 Circle 即使想做身份同步，也拿不到真实头像和标签编辑入口。

## Mine 页面心智重构（2026-05-12）关键发现

1. `/mine` 最大的问题不是“样式旧”，而是信息层级错误：身份、偏好、范围、展示控制被平铺成了组件列表，用户看不出主次。
2. 英文标题如 `Persona Highlights` / `Favorites` / `Scope` / `Share Policy` 会立刻把页面拉回“开发中后台页”的感觉，即使功能是真的。
3. `External Showcase` 在当前后端能力下没有稳定编辑契约，不适合作为主页主区块；更合理的做法是降级为只读补充说明。
4. 对这个项目来说，`mine` 不是孤立资料页，而是 Circle 等页面的身份上游；因此页面文案必须明确“这里修改会同步到其他页面”。

## Mine 头像与布局修正（2026-05-12）关键发现

1. 头像作为 Circle 与公开资料的共同身份源，交互必须是“上传照片文件”，而不是要求用户手填 `avatarUrl`；URL 输入是实现视角，不是用户视角。
2. 在当前后端只接受字符串 `avatarUrl` 的情况下，前端最稳妥的过渡方案是：浏览器端先压缩图片，再以 data URL 写回现有字段；这样不需要额外引入新上传 API，也能把用户交互先做对。
3. `/mine` 与 `/circle` 同属侧边栏后的主内容页，布局策略应一致；如果 `/mine` 仍被限制在中间窄列，会直接让页面退化成“表单页”而不是“主页”。
4. `Mine` 更合理的版式是：主列承载身份/偏好主体内容，右侧承载公开预览与同步控制；这比把所有卡片串成一条长单列更符合用户理解顺序。
## Detail Phase3 Handoff（2026-05-17）关键发现

1. 交接文档状态可能过期，必须先以代码实况校验；本次发现 characters 管线已上线但文档仍写“未开始”。
2. Phase3 最稳执行顺序是 3.2 -> 3.3 -> 3.4，再补 3.1 尾项，这样能最快给用户看到价值并降低迁移风险。
3. Detail enrichment 的契约应继续保持 opportunistic：远端失败降级为空，而不是抛错阻断页面。
4. 对这类多子任务 handoff，验收清单比任务描述更关键，否则容易做完功能但无法证明完成度。

## Calendar 周表落地（2026-05-17）关键发现

1. 5/11 那份 `calendar-week-grid` spec 状态写的是 "Draft-Approved-in-Conversation"，但代码侧实际从未落地——文档状态不等于实现状态，重启工作前必须以代码为准而不是文档为准。
2. "心智模型" 比 "视觉重做" 更决定信息架构。本次最大的转向不是引入海报、而是废除 `past/future` 双轴；`past/future` 是开发视角，用户实际心智是 "本周追更"。
3. 把写操作（改时间 / 恢复）藏进 kebab popover 而不是直接铺在卡上，能让以浏览为主的页面回到浏览姿态；用 GET query (`?adjust=id`) 触发写更是反 REST 的，迁到 POST 是顺手清理。
4. 后端用的不是 Jest/Vitest，是 `node tests.{unit,integration,contract}.mjs` 自家 mjs runner——遇到 NestJS 项目不要默认假设它跟标准 NestJS 模板一样。
5. ISO 周字符串 `YYYY-Www` 作为绝对周键比 `prev|current|next` 相对枚举更稳：浏览器后退能逐步退、可直接收藏一周链接、跨 timezone 无歧义。
6. Episode 字段（`episodeNumber` / `episodeLabel`）暂时从 `payloadJson` JSON 列里取，避免 Prisma schema 迁移；这套路在字段刚出生、用法不稳的时候比加列更便宜。
7. Phase A→B 之间存在 "broken window"：后端路由改了名、前端旧文件还在调旧路径，typecheck 不会报但运行会 404。这是有意的 — checkpoint 让用户看见的"中间态"，不要试图同时改前后端来消除它，反而会引入隐蔽的 race。
8. e2e 改 IA 时 "selector 含义改变" 比 "selector 失效" 更危险：`getByRole("link", { name: "上周" })` 在多个组件都有相似 accessible name 时会匹配错对象；用 `data-testid` 是最稳的妥协。
