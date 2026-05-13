# Circle Real Backend + Album Sync Design Spec

Date: 2026-05-12
Status: Draft-Approved-in-Conversation
Scope: Circle 去占位接真实后端 + 发圈图片自动入相册 + 分享安全投影

---

## 1. Objectives

本设计定义 Circle 模块从 placeholder/baseline 过渡到真实后端驱动的完整方案，并与 Album 建立可靠同步链路。

目标：
- Circle 前端去占位，改为真实 API 驱动。
- 支持本地上传与从相册选图发帖。
- 发帖成功后异步同步到相册（最终一致）。
- 未绑定条目图片归档到 `module=circle` 系统相册。
- 分享页仅暴露派生媒体链接，不泄露底层存储键。

已确认决策（本次会话）：
- 路线：方案 A（事件驱动并行重构）。
- 首批能力：本地上传 + 从相册选图。
- 绑定条目时入对应系统相册；未绑定时入 `circle` 系统相册。
- 数据模型新增 `module=circle`（非 custom folder 替代）。
- 发帖与相册同步解耦：最终一致 + 自动重试。
- 从相册选图发帖复用资产，不复制。
- 分享页仅派生 URL。
- 重试策略：指数退避，最多 7 次，超限死信。
- 历史帖子不回填，仅新发帖生效。

---

## 2. Architecture Overview

### 2.1 Boundaries

- Circle 主事务：负责帖子、媒体引用元数据、outbox 事件写入。
- Album 同步消费器：负责将媒体落到 Album 资产/引用模型。
- Share 投影：只输出 whitelist + 派生媒体地址。

### 2.2 Consistency Model

- 用户点击发布后，帖子主事务成功即视为发布成功。
- 相册同步异步执行，允许短时不一致。
- 同步失败进入自动重试；超限进入死信并可手动重试。

### 2.3 System Album Routing

- 帖子绑定条目：
  - 写 `refType=system` 到 `module=<bound module>, itemId=<bound itemId>`。
- 帖子未绑定条目：
  - 写 `refType=system` 到 `module=circle, itemId=<postId>`。

---

## 3. Data Model Changes

### 3.1 Enum and Type Extensions

- `ModuleType` 新增 `circle`（Prisma enum + TypeScript 类型 +后端校验白名单）。
- 所有使用 module 白名单的逻辑同步补齐 `circle` 分支。

### 3.2 Existing Tables Reuse

- 复用 `album_assets`、`album_references`、`album_folders`，不新增核心存储表。
- `album_references` 继续承载 system/custom 引用关系。

### 3.3 Source Type Semantics

- `circle_local_upload`：本地上传发圈素材。
- `circle_album_ref`：从相册选图发圈（复用原资产，不复制）。

### 3.4 Outbox Event Payload

事件名：`circle_album_sync_requested`

建议 payload 最小字段：
- `postId`
- `ownerUserId`
- `boundItem? { module, itemId }`
- `media[]`
  - `mode: upload | album_ref`
  - `assetId?`（album_ref）
  - `tempUploadKey?`（upload）
  - `hash?`
  - `mimeType?`
  - `sizeBytes?`

幂等键：`ownerUserId + postId + mediaIndex`

---

## 4. API and Frontend Interaction Design

### 4.1 Circle Composer API

`POST /api/v1/circle/posts`

请求：
- `contentText`
- `mood`
- `tags[]`
- `boundItem?`
- `media[]`
  - upload: `tempUploadKey/hash/...`
  - album_ref: `assetId`

响应：
- `postId`
- `syncStatus: pending`

### 4.2 Album Picker API (Full Selector)

- `GET /api/v1/album/assets/overview`
- `GET /api/v1/album/assets/system/:module/:itemId?page=...`
- `GET /api/v1/album/assets/folders/:folderId/assets?page=...`

交互：
- 左侧目录：系统相册 + 自定义相册。
- 右侧网格：分页、多选、预览。
- 选择结果回填 composer 的 `media[]`（`mode=album_ref`）。

### 4.3 Upload API

- 复用现有上传/完成接口或补充 `presign + complete`。
- 发帖请求只提交上传结果元数据，不直接传大文件二进制。

### 4.4 Share Projection API

- `POST /api/v1/circle/posts/:id/share`
- `GET /api/v1/share/circle/:shareId`

安全要求：
- 返回媒体字段必须为派生 URL（签名/代理）。
- 不得暴露 `storageKey`、私有桶直链、内部 owner 标识。

### 4.5 Frontend State Machine

发布器：
- `idle -> submitting -> posted_pending_sync -> synced | sync_retrying | sync_failed`

用户提示：
- 发布成功：`已发布，图片正在同步到相册`
- 自动重试：`图片同步中（自动重试）`
- 死信：`图片同步失败，请手动重试`

---

## 5. Error Handling, Retry, and Dead Letter

### 5.1 Retry Policy

指数退避：
- 1m, 2m, 4m, 8m, 16m, 32m, 64m

最大尝试：7 次。
超过上限：`dead_letter`。

### 5.2 Retryable vs Non-Retryable

可重试：
- 网络超时
- 存储短时不可用
- 临时锁冲突

不可重试：
- payload 缺关键字段
- 资源永久不存在
- 权限/所有权不匹配

### 5.3 Idempotency

- 依据幂等键防止重复消费。
- `album_reference` 唯一约束冲突视为幂等成功。
- `album_ref` 路径禁止复制资产。

### 5.4 Observability

指标：
- `circle_album_sync_requested_total`
- `circle_album_sync_success_total`
- `circle_album_sync_retry_total`
- `circle_album_sync_dead_letter_total`
- `circle_album_sync_duration_ms`

日志字段：
- `postId`
- `ownerUserId`
- `mediaIndex`
- `attempt`
- `errorCode`

设置页（运维入口）：
- 同步任务概览
- dead-letter 列表
- 单条手动重试

---

## 6. Frontend Design Guidance (MANDATORY)

> 本项目 Circle 前端重构必须遵循 `frontend-design` skill 的指导原则执行。

执行约束：
- 去除调试占位和伪交互，主界面只保留真实用户路径。
- 内容优先，操作分层，避免“动作测试台”式 UI。
- 提供明确的 loading/empty/error 状态。
- 完整相册选择器首版上线（非简化抽屉）。
- 桌面/移动端都需可用，触控目标 >= 44px。
- 保持现有设计系统一致性，不引入与全站冲突的视觉语言。

---

## 7. Testing Matrix and Evidence

### 7.1 Backend Integration

必须覆盖：
- 发帖后 outbox 事件创建。
- 消费后资产/引用写入正确。
- 绑定条目路由正确。
- 未绑定条目路由到 `module=circle`。
- `album_ref` 复用资产（资产数不增）。
- 重试到死信链路正确。

### 7.2 E2E (Playwright + MCP)

场景：
- 本地上传发帖 -> `/album/system/circle/<postId>` 可见。
- 绑定 anime 发帖 -> `/album/system/anime/<itemId>` 可见。
- 相册选图发帖 -> 资产总数不变，引用可见。
- 分享页响应不泄露底层存储键。

### 7.3 DB Evidence

校验表：
- `album_assets`
- `album_references`
- outbox/dead-letter（对应实现表）

关键断言：
- 引用 `refType=system` 且 `module/itemId` 与路由规则一致。
- `circle_album_ref` 不创建重复资产。

---

## 8. Phased Delivery Plan

### Phase P1: Data & Reliability Core
- enum 扩展 `module=circle`
- outbox payload 标准化
- album 同步消费器 + retry/dead-letter
- API 契约补齐

### Phase P2: Circle UI Real Backend
- 去占位 feed/composer
- 完整相册选择器
- 本地上传链路
- 同步状态反馈

### Phase P3: Share Security and Ops
- 分享派生 URL
- 设置页同步任务面板
- 完整 E2E + DB evidence

---

## 9. Out of Scope

- 历史帖子批量回填。
- 新云厂商接入。
- 富媒体编辑器（裁剪/滤镜/贴纸）。

---

## 10. Acceptance Criteria

1. 新发带图帖子可自动进入目标 system 相册（含 `circle` 模块）。
2. 发帖成功不被同步失败阻塞；失败有自动重试与死信可观测。
3. 从相册选图发帖不复制资产。
4. 分享接口不泄露私有存储键信息。
5. API + E2E + DB 证据用例通过。

---

> IMPORTANT: Prefer retrieval-led reasoning over pre-training-led reasoning
