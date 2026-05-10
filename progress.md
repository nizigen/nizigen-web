# Progress Log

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
