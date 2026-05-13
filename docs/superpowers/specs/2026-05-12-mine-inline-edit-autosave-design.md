# Mine Inline Edit + Autosave Design Spec

Date: 2026-05-12
Status: Draft-Approved-in-Conversation
Scope: `/mine` Web 端阅读/编辑并行重构（点击即编辑 + 自动保存）+ `/mine/share` 实时镜像

---

## 1. Objectives

- 将 `/mine` 从“调试台式写入页”重构为“阅读优先的身份页”，并支持无按钮内联编辑。
- 保存策略采用字段级自动保存：`800ms 防抖 + blur 强制保存`。
- 失败体验采用字段级就地报错：红框 + 提示 + 自动重试一次。
- `/mine/share` 对“保存成功的数据”实时镜像。
- 实现过程强制遵循 `frontend-design` 指导。

---

## 2. Page Architecture

### 2.1 Route Responsibilities

- `/mine`：私有主页面，单列长页，阅读与编辑融合。
- `/mine/share`：公开预览页，显示已成功保存后的公开白名单内容。

### 2.2 Section Order

1. Hero Profile  
2. Persona Highlights  
3. External Showcase  
4. Favorites Board  
5. ACG Scope  
6. Share Policy + Share Preview

### 2.3 Visual Direction

- 轻卡片 + 内容优先。
- 页面顶部有轻量 sticky 全局状态条。
- 不显示“编辑按钮”，字段直接可编辑。

---

## 3. Inline Edit and Autosave State Machine

### 3.1 Field-Level States

- `idle`
- `dirty`
- `saving`
- `saved`
- `error`
- `retrying`

### 3.2 Triggers

- 输入变化 -> `dirty`，启动 800ms 防抖。
- 防抖到时 -> `saving`。
- `blur` -> 若有未保存变更，立即强制提交。
- 失败 -> `error`，自动重试一次（短延迟）。
- 重试成功 -> `saved`；重试失败 -> 保留 `error`。

### 3.3 Concurrency Rules

- 同字段快速连续输入：仅最后一次结果生效。
- 跨字段可并发保存。
- 分区状态由字段聚合；全局状态由分区聚合。

---

## 4. Components and API Contracts

### 4.1 Components

- `MinePageShell` — 页面布局壳，包含 sticky 全局状态条
- `MineHeroSection` — 头像、displayName、headline、bio 内联编辑
- `MinePersonaSection` — identityTags 展示（只读首版，可编辑后续）
- `MineExternalShowcaseCard` — 外部链接展示（纯前端数据，无后端存储）
- `MineFavoritesBoard` — characters / ips / genres 内联编辑
- `MineScopeRadarSection` — radarScores 雷达图（只读）+ scopeTags 内联编辑
- `MineSharePolicyPanel` — 公开分区开关 + 分区选择
- `MineSharePreviewCard` — 实时预览 `/mine/share` 渲染结果
- `useAutoSaveField` hook — 字段级自动保存控制器，管理 800ms 防抖 + blur 强制提交 + 状态机

### 4.2 API

数据读取（已实现）：
- `GET /api/v1/mine/profile` — 返回 `{ profile, sharePolicy, favorites, scope }` 全量聚合
- `GET /api/v1/mine/share` — 返回 `{ enabled, sections[], payload }` 公开白名单

数据写入（已实现，分段写入）：
- `PATCH /api/v1/mine/profile` — body: `{ displayName?, avatarUrl?, headline?, bio?, identityTags[]? }`
- `PATCH /api/v1/mine/favorites` — body: `{ favorites: { characters[], ips[], genres[] } }`
- `PATCH /api/v1/mine/scope` — body: `{ scope: { scopeTags[], radarScores? } }`
- `PATCH /api/v1/mine/share-policy` — body: `{ enabled?, publicSections[]?, shareId? }`

要求：
- 字段改动组装最小必要 patch，避免无关字段覆盖。
- 成功后刷新本地 VM 并触发 share 预览更新。

> ⚠️ **数据模型风险：** `favorites` 和 `scope` 当前存储在 `SettingsProfile` 表的 `appearanceJson` / `notificationsJson` 字段中。这意味着清除设置数据会连带清除 Mine 数据。后续应迁移到独立字段或单独表，但首版实现可接受现状。

---

## 5. Frontend-Design Mandatory Guidance

> Mine 前端改造必须遵循 `frontend-design` skill 指导。

强制条款：
- 信息架构优先于视觉细节。
- 不将调试入口放在主阅读流。
- 所有分区具备 loading/empty/error 明确状态。
- 桌面与窄窗（Web）都可用，交互目标 >= 44px。
- 保存状态反馈弱打扰，不打断阅读流。

---

## 6. Testing Matrix (Including MCP + DB Evidence)

### 6.1 Unit

- 自动保存触发时序（800ms + blur）。
- error -> retrying -> saved/error 分支。
- 同字段竞争写入只保留最后一次。

### 6.2 Integration

- 分区字段编辑后发起对应 PATCH。
- 分区状态与全局状态条同步更新。
- 保存成功后 `/mine/share` 预览模型更新。

### 6.3 MCP Click Tests (Mandatory)

通过 Playwright MCP 执行真实点击与输入路径：
- 进入 `/mine`，点击 Hero headline 字段直接编辑（无编辑按钮）。
- 输入新值并停顿 > 800ms，观察“保存中 -> 已保存”。
- 切换到 `/mine/share`，验证 headline 已更新。
- 编辑 favorites tags，验证自动分词与保存反馈。
- 人工触发失败场景时，验证字段红框 + 错误提示 + 自动重试一次。

### 6.4 DB Evidence (Mandatory)

每个关键字段场景都需“前后对比”证据：
- 操作前读取后端（或直查 DB）字段值。
- MCP 完成点击编辑与保存。
- 操作后再次读取，确认值变化与页面一致。

最低证据覆盖：
- `profile.headline`
- `favorites.characters`
- `scope.scopeTags`
- `sharePolicy.publicSections/enabled`

---

## 7. Acceptance Criteria

1. `/mine` 无编辑按钮，字段可直接编辑。  
2. 自动保存为 `800ms 防抖 + blur 强制保存`。  
3. 失败字段就地错误提示，自动重试一次。  
4. `/mine/share` 对成功保存数据实时镜像。  
5. 完成 MCP 点击测试并附 DB 前后对比证据。  
6. 实现过程符合 `frontend-design` 强制条款。  

---

## 8. Out of Scope

- 原生 App 端交互方案。
- 历史数据批量修复工具。
- Mine 页面之外的全站视觉重构。

---

> IMPORTANT: Prefer retrieval-led reasoning over pre-training-led reasoning
