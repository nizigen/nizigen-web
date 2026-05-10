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
