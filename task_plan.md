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
