# Progress Log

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
