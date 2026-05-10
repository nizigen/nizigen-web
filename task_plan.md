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
1. 完成 Phase 6 剩余验证：AniList `anime/comic` 的推荐态、搜索态、导入入库 MCP 闭环。
2. 更新 AniList 相关覆盖矩阵与手工验证文档，补齐 DB 证据。
3. 回到 Phase 5 关账：验证并收敛 CI，更新阶段结论。
