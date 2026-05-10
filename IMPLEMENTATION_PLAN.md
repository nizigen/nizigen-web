# 前端全量接入后端 API 实施计划

## 1. 目标与范围

### 目标
- 前端所有核心页面改为真实调用 `backend /api/v1/*`。
- 后端已有 API 必须在前端存在对应入口（页面入口或操作入口）。
- E2E 可验证每个 API 至少有一条成功路径被覆盖。

### 非目标
- 不新增业务域模型。
- 不改 UI 视觉风格（仅做接线与必要交互补齐）。
- 不做与本次接线无关的大规模重构。

## 2. 当前基线（已确认）
- 后端 API 前缀：`/api/v1`
- 前端页面可访问，但当前主路径基本未发起后端请求（以 mock/in-memory 为主）。
- 已发现后端问题：`calendar adjust/reset` 在不存在 `eventId` 时返回 `500`（应调整为 `404` 语义）。
- 本地数据库采用 Docker PostgreSQL，避免与宿主机 `5432` 冲突，使用 `55432` 端口。

## 3. 分阶段计划

### Phase 0: 接入前修正与契约冻结
目标
- 稳定后端行为，冻结接口契约。

执行
- 修复 `POST /api/v1/calendar/future/:eventId/adjust`、`POST /api/v1/calendar/future/:eventId/reset` 的错误语义（不存在资源返回 `404`）。
- 输出接口契约文档（字段、状态码、错误码）。

验收
- 后端集成测试通过。
- 契约文档可作为前端类型与测试依据。

---

### Phase 1: 前端 API 基础设施
目标
- 建立统一调用层，替换散落式数据来源。

执行
- 新建 `src/lib/api-client.ts`：
  - `baseURL` 配置
  - `x-user-id` 注入（开发态）
  - 超时、错误归一化、traceId 透传
- 新建模块化 API 文件：
  - `src/modules/*/api/*.api.ts`（dashboard/library/discover/detail/calendar/circle/album/mine/settings/share/health）
- 建立统一返回类型：`ApiSuccess<T>`, `ApiError`。

验收
- 所有页面层不再直接读取 mock 数据，统一经 service -> api-client。

---

### Phase 2: 读接口全量接入（GET）
目标
- 所有 GET API 在前端可被触发且页面可渲染数据。

执行顺序
1. `dashboard`, `library`, `discover`, `detail`
2. `calendar`, `circle`, `album`, `mine`, `settings`
3. `share public`, `health/metrics`（系统状态）

验收
- 每个 GET API 至少有一个页面入口。
- 前端抓包可见对应请求。

---

### Phase 3: 写接口全量接入（POST/PATCH/DELETE）
目标
- 所有写接口具备可操作 UI 入口与成功/失败反馈。

执行
- 为每个写 API 补齐最小交互控件（按钮/表单/确认弹层）。
- 所有写操作统一 toast/状态提示与 optimistic/rollback 策略。

验收
- 每个写 API 至少有一条 UI 成功路径和一条失败路径（如 404/409）可复现。

---

### Phase 4: 覆盖率与回归验证
目标
- 确保“所有 API 已接入”是可验证结论，而非口头声明。

执行
- 新增 `tests/e2e/api-ui-coverage.spec.ts`：
  - 对照接口矩阵逐项验证入口 + 请求 + 结果
- 新增前端单测（service 层）与必要集成测试。
- 运行：`typecheck + test + playwright`。

验收
- API 覆盖矩阵全部为“已接入”。
- 无阻断级 5xx。

---

### Phase 5: 交互与工程化收敛（下一阶段）
目标
- 将“已接入”提升为“可用、可维护、可审计”的生产可用形态。

执行
1. 交互迁移（Query Action -> 真实表单）
- 将 `detail/mine/settings/circle/album` 的关键写入口改为表单交互。
- 补齐字段校验、提交中态（loading/disabled）、成功与失败的就地反馈。

2. 结果可视化增强
- 将当前“文本提示”为主的返回结果改为结构化展示：
- `album references` 展示实际列表与数量；
- `detail` 冲突（409）提供重试/刷新引导。

3. 工程流水线拆分
- 拆分前后端检查命令（例如 frontend typecheck 与 backend typecheck 分离）。
- 在 CI 中将前端验收门槛与 backend 既有 TS 配置问题解耦。

4. 请求证据层补强
- 为 server-component 触发的 API 调用增加可追踪证据（服务端日志/中间件埋点）。
- 新增自动化断言，验证关键写请求“确实命中后端且状态码符合预期”。

验收
- 用户关键写流程可在页面内完成，不依赖 URL query action。
- 关键失败场景（404/409）有稳定可见的恢复路径提示。
- 前端流水线可独立稳定通过。
- 覆盖报告包含 UI 入口、结果反馈和服务端请求证据三层。

## 4. 全接口接入矩阵（必须全部落地）

| API | 方法 | 前端入口（页面/操作） | 备注 |
|---|---|---|---|
| `/api/v1/health` | GET | `设置 -> 系统状态` | 展示后端在线状态 |
| `/api/v1/health/metrics` | GET | `设置 -> 系统状态` | 展示 counters/alerts |
| `/api/v1/dashboard` | GET | `/dashboard` 页面加载 | 替换 dashboard mock |
| `/api/v1/library/:module` | GET | `/library/[category]` | 列表、筛选后重查 |
| `/api/v1/discover/:module` | GET | `/discover/[module]` 搜索/切源 | 已有入口，改真实请求 |
| `/api/v1/discover/import` | POST | `discover` 结果卡片“导入”按钮 | 导入后刷新 library/detail |
| `/api/v1/detail/:module/:id` | GET | `/detail/[module]/[id]` | 详情主数据 |
| `/api/v1/detail/:module/:id/progress` | PATCH | 详情进度编辑区 | optimistic lock 冲突提示 |
| `/api/v1/detail/:module/:id/rating` | PATCH | 详情评分控件 | 失败回滚 |
| `/api/v1/detail/:module/:id/moments` | POST | 详情 moments 输入区 | 成功后插入列表 |
| `/api/v1/calendar` | GET | `/calendar` 轴切换/日期切换 | past/future |
| `/api/v1/calendar/future/:eventId/adjust` | POST | `future` 卡片“adjust datetime” | 需修 404 语义 |
| `/api/v1/calendar/future/:eventId/reset` | POST | `future` 卡片“reset to source time” | 需修 404 语义 |
| `/api/v1/circle/posts` | GET | `/circle` 列表加载 | 替换 mock |
| `/api/v1/circle/posts` | POST | `/circle` 发帖表单 | 创建后列表 prepend |
| `/api/v1/circle/posts/:id` | DELETE | `/circle` 帖子删除 | 二次确认 |
| `/api/v1/circle/posts/:id/share` | POST | `/circle` 帖子 share 按钮 | 返回 shareId |
| `/api/v1/share/circle/:shareId` | GET | `/share/circle/[shareId]` | 公共落地页 |
| `/api/v1/share/circle/post/:postId/revoke` | POST | `/circle` revoke 按钮 | 撤销后 public 404 |
| `/api/v1/album/assets` | GET | `/album` 页面加载 | 主资源列表 |
| `/api/v1/album/assets` | POST | `/album` 上传/录入入口 | 先最小表单接入 |
| `/api/v1/album/assets/:id/trash` | POST | `/album` 卡片 trash | 移入回收 |
| `/api/v1/album/assets/:id/restore` | POST | `/album/trash` restore | 从回收恢复 |
| `/api/v1/album/assets/:id/purge` | DELETE | `/album/trash` purge | 永久删除 |
| `/api/v1/album/assets/folders` | GET | `/album` 目录树加载 | system/custom |
| `/api/v1/album/assets/folders` | POST | `/album` 新建目录 | 新建后刷新树 |
| `/api/v1/album/assets/:id/references` | GET | 资源详情侧栏 | 引用关系展示 |
| `/api/v1/album/assets/:id/references` | POST | 资源绑定目录操作 | 冲突显示 409 |
| `/api/v1/album/assets/:id/verify-cleanup` | POST | purge 前校验按钮 | 清理 dangling refs |
| `/api/v1/mine/profile` | GET | `/mine` 页面加载 | 个人信息 |
| `/api/v1/mine/profile` | PATCH | `/mine` 编辑资料 | 保存反馈 |
| `/api/v1/mine/share-policy` | PATCH | `/mine` 分享设置 | 更新公开策略 |
| `/api/v1/mine/favorites` | PATCH | `/mine` 收藏管理 | 批量更新 |
| `/api/v1/mine/scope` | PATCH | `/mine` 可见范围设置 | 权限范围 |
| `/api/v1/mine/share` | GET | `/mine/share` 预览页 | 公共视图预览 |
| `/api/v1/settings` | GET | `/settings` 页面加载 | 7 大分区 |
| `/api/v1/settings/section` | PATCH | `/settings` 分区保存按钮 | 分区级更新 |

## 5. 测试与验收策略

### 自动化测试
- 单测：`api-client` 错误归一化、service 层数据映射。
- 集成：关键写流程（discover import -> detail -> calendar outbox）。
- E2E（Playwright）：
  - 每个 API 至少 1 条成功路径
  - 写接口至少 1 条失败路径（404/409/401/422 之一）

### 人工验收
- 前端抓包验证：核心路径出现真实 `/api/v1/*` 请求。
- 主流程走通：discover 导入 -> detail 更新 -> circle 分享 -> share 访问/撤销 -> album 操作 -> mine/settings 保存。

## 6. 风险与回滚

风险
- 后端错误语义不一致导致前端大量兜底逻辑。
- 并发更新冲突（progress/rating optimistic lock）。
- 前端一次性替换 mock 可能引入页面空态/错误态回归。

控制
- 分模块灰度：每次只切一组页面。
- feature flag：可按模块开关真实 API。
- 回滚策略：保留 mock 适配层，按模块可快速回退。

## 7. 最小里程碑（建议本周先完成）

M1（必须）
- 完成 `dashboard/library/discover/detail` 全接入 + 对应 E2E。
- 修复 calendar 404 语义问题。

M2
- 完成 `calendar/circle/share` 全接入 + E2E。

M3
- 完成 `album/mine/settings/health` 全接入 + 全量覆盖矩阵闭环。
