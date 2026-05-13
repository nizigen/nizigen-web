# Album System Sync Plan (Spec Gap Fix)

Date: 2026-05-11
Owner: Codex
Status: In Progress

## Goal
实现并验证：当图片来自 `detail/circle` 流程时，创建相册资产后会自动同步到对应 system album（含 anime）。

## Scope
- Backend:
  - `CreateAlbumAssetDto` 支持 `module/itemId`。
  - `AlbumService.create` 自动补 system folder + system reference（幂等）。
  - dedupe 命中旧资产时也要补引用。
- Frontend API:
  - `createAlbumAsset` payload 支持可选 `module/itemId`。
- Tests:
  - backend integration 增加 auto-sync 断言。

## Non-Goals
- 不重做整套相册 UI 视觉。
- 不改现有非 detail/circle 的上传分类策略。

## Acceptance Criteria
1. `POST /api/v1/album/assets` 传入 `sourceType=detail_capture` + `module` + `itemId` 后：
   - 返回成功 id；
   - DB 中存在 `album_references` 记录：`refType=system`、`module`/`itemId` 对应；
   - `/api/v1/album/assets/system/:module/:itemId` 能查到该资产。
2. 重复 hash（dedupe）再次上传时，不新增资产，但会补齐缺失 system reference。
3. 既有 integration 与 typecheck 通过。

## Execution Steps
1. DTO + Service + Repository 实现自动 system 引用。
2. Frontend API 类型补齐（兼容）。
3. Integration 添加断言并跑通。
4. 更新 `progress.md` / `findings.md` / `task_plan.md` 记录。
