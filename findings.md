# Findings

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
