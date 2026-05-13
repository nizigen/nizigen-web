# Task Plan - 前端全量 API 接入

## 当前目标
- 将前端主路径从 mock/in-memory 切换到 `backend /api/v1/*`。
- 确保后端已存在 API 在前端有对应入口并可自动化验证。

## 阶段状态
- [x] Phase 0 接口语义修正与契约冻结
- [x] Phase 1 API Client 基础设施
- [x] Phase 2 GET 接口全接入
- [x] Phase 3 写接口全接入
- [x] Phase 4 全量覆盖验证
- [ ] Phase 5 交互与工程化收敛
- [ ] Phase 6 AniList 真实接入（anime/comic）

## 本次计划产物
- `IMPLEMENTATION_PLAN.md`（完整实施计划）
- `task_plan.md`（执行追踪）

## 下一个执行动作
1. 继续 Phase 6：补齐 Album Real Data 剩余验证（integration 需先配置 `DATABASE_URL`）。
2. 复跑 backend integration，确认 `album overview/scope/system` 全链路可在 CI 环境稳定通过。
3. 在 GitHub 凭证恢复后执行 push，并继续 Settings/Calendar 对应 real-data 计划。

## 2026-05-11 Spec Gap 补丁（执行中）
- [x] 重写执行计划：`docs/superpowers/plans/2026-05-11-album-system-sync-plan-v2.md`
- [x] 实现 `detail/circle` 资产自动 system 引用（backend）
- [x] 前端 `createAlbumAsset` 补齐 `module/itemId` 兼容字段
- [x] 补 backend integration 断言：dedupe 后补引用 + system item 查询可见
- [x] 补 Playwright E2E：`detail_capture` 自动同步可见
- [ ] 处理与本任务无关的 integration 既有失败（`PATCH /settings/section` 404）

## 2026-05-12 计划补充（已完成）
- [x] 执行 `docs/superpowers/plans/2026-05-12-spec-gap-fixes.md`
  - [x] Album `dateRangeLabel`
  - [x] `ModuleType` 扩展 `circle` + Prisma migration
  - [x] Circle `mediaUrls` -> 结构化 `media[]`
  - [x] Circle create 写入 `circle_album_sync_requested` outbox
- [x] 执行 `docs/superpowers/plans/2026-05-12-mine-inline-edit-autosave-plan.md`
  - [x] `useAutoSaveField` + 单测
  - [x] `/mine` inline-edit 分区组件化重写
  - [x] `/mine/share` 公共预览重写
  - [x] 删除旧 `MineWriteForms` / `actions.ts`
- [x] Playwright MCP 点击 + DB 落库验证
  - [x] Mine headline autosave 落库
  - [x] Circle 结构化 media + outbox 落库
- [x] Circle 前端占位重构（参考朋友圈）
  - [x] `/circle` 去除 baseline 测试台布局，改为发布器 + 信息流卡片
  - [x] 新增 `loading/empty` 状态展示
  - [x] 保留既有真实写入入口（share/revoke/delete/form submit）并通过 Circle 相关 E2E

## 2026-05-13 前端用户心智收口（执行中）
- [x] 完成逐页心智审计并沉淀设计/spec：
  - `docs/superpowers/specs/2026-05-13-frontend-mental-model-refactor-design.md`
- [x] 产出实施计划：
  - `docs/superpowers/plans/2026-05-13-frontend-mental-model-refactor-plan.md`
- [x] 第一批共享层与主路径语义收口
  - `AppShell / PageHeader / fallback / error / not-found`
  - `/dashboard`
  - `/library`
- [x] 第二批核心路径语义收口
  - `/discover`
  - `/calendar`
  - `/detail`
  - `/create`
  - `/edit`
  - `/share/circle/[shareId]`
- [x] 第三批现有已改良页面的文案与层级收边
  - `/settings`
  - `/album`
  - `/mine/share`
  - `CircleEmptyState / Mine side cards`
- [x] 代码级验证
  - `npm run typecheck:frontend`
  - `npx vitest run tests/unit/settings-and-share-tasks.test.ts tests/unit/useAutoSaveField.test.ts`
- [x] 运行时主路由回归
  - `npx playwright test tests/e2e/routes.spec.ts --project=chromium` 通过（14/14）
  - `npx playwright test tests/e2e/spec-audit.spec.ts --project=chromium` 通过（1/1）
- [x] 工程化补充验证
  - `npm run build:frontend` 通过
  - 根 `tsconfig.json` 已收窄到前端范围，避免 Next build 被 backend TS 路径别名问题拖死
