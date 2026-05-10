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

## 本次计划产物
- `IMPLEMENTATION_PLAN.md`（完整实施计划）
- `task_plan.md`（执行追踪）

## 下一个执行动作
1. 验证并收敛 CI：确保新增前后端独立 workflow 在远端稳定运行。
2. 完成 Phase 5 关账：更新覆盖矩阵与阶段结论，标记 Phase 5 完成。
3. 视需要增加 `server action` 级别审计日志断言，进一步强化“服务端请求证据”。
