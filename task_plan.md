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
1. 开始 Phase 5.2：补齐结果可视化（album references 列表、detail 冲突后重试引导），减少“仅文案反馈”。
2. 开始 Phase 5.3：拆分并固化前后端独立 typecheck/test 命令，避免 backend 既有 TS 配置问题阻塞前端流水线。
3. 开始 Phase 5.4：增加服务端请求证据层（日志/埋点断言），补足 server-component 下的请求级可审计性。
