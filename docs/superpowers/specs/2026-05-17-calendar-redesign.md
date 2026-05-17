# Nizigen Calendar Redesign Spec (2026-05-17)

Date: 2026-05-17
Status: Implemented (2026-05-17)
Supersedes: docs/superpowers/specs/2026-05-11-calendar-week-grid-design.md
Scope: 重做 `/calendar`，落地 5/11 spec 的"追番周表"心智 + 修正 IA / 写操作 / 时间锚点三处用户心智断点

**Implementation commits (main branch):**
- Phase A backend: `5db5696` (iso-week util) → `9447d28` (DTO) → `b8bad3b` (service+repo) → `8722f4b` (GET week-grid) → `b4d34b6` (rename adjust/reset) → `631e63d` (remove legacy GET / + integration sync)
- Phase B frontend: `bf7a5a8` (zod types) → `071179b` (API client) → `986dc78` (service) → `37e1f41` (cards+kebab) → `bb30f00` (grid/stack/nav/tab/empty) → `8a6e129` (page rewrite + legacy redirect) → `0d8f8d9` (delete CalendarAxisList)
- Phase C write+verify: `2fa1819` (kebab wired + optimistic) → `f4848c8` (e2e landing) → `6a55f22` (e2e write actions) → `4b4ad18` (routes+spec-audit regression fix)
- Bookkeeping: `<this commit>` (progress + findings + spec status)

---

## 1. 背景

### 1.1 5/11 spec 的去向

`docs/superpowers/specs/2026-05-11-calendar-week-grid-design.md` 状态为 `Draft-Approved-in-Conversation`，
但未真正落地：当前 `/calendar` 仍是 `past/future` 双轴 + 文本卡片列表
（`src/app/calendar/page.tsx` 90 行 + `src/components/calendar/CalendarAxisList.tsx` 64 行）。
项目随后又经历一轮 Bangumi 风视觉重设计（`feat(ui): bangumi-style library + detail redesign`）。

### 1.2 brainstorm 锁定的用户心智断点

| # | 断点 | 5/11 spec 是否解决 | 本 spec 处理 |
|---|---|---|---|
| 1 | 信息形态错位（纯文本，无海报 anchor） | ✓ 周表卡片化已覆盖 | 沿用 |
| 2 | 轴语言抽象（`past/future` 是开发视角） | ✗（保留双轴） | **废除 axis，单一 `/calendar`** |
| 3 | 写操作打扰浏览（按钮直接铺在卡上） | 部分（"light menu"，未实现） | **Kebab popover + POST 收口** |
| 4 | 时间锚点缺失（缺"当前周"可视化） | ✓ 周表已覆盖 | 沿用 |

### 1.3 用户心智（locked）

打开 `/calendar` 第一秒：**追更**——这周这几天看什么。
默认落地视图 = 本周 7 列海报周表，今天列高亮。

---

## 2. Locked Decisions

| 维度 | 决策 |
|---|---|
| 路由 | `/calendar`（废除 `?axis=past\|future`） |
| 默认视图 | 本周 7 列海报周表 |
| 已播策略 | 不做历史页；靠 `‹ 上周` 向前翻周 |
| Module 处理 | 顶部 segmented tab；默认 `anime` |
| 卡片密度 | M = 海报 + 番名 + `HH:MM` + `第 N 话` |
| 手机端 | 纵向 7 段 `<details>` 折叠；今天 `open`、其余 `closed` |
| 写操作 | 卡片右上 Kebab → popover：`改时间 / 恢复来源`；POST，不靠 URL query |
| 实施顺序 | Backend-first（沿用 5/11 spec 节奏） |
| 视觉指导 | 实施阶段引用 `frontend-design` skill 处理 card / 今天高亮 / 空状态 |

---

## 3. 信息架构

### 3.1 URL

- `/calendar` → 当前周、`module=anime`
- `/calendar?week=2026-W20` → 指定 ISO 周
- `/calendar?module=comic` → 漫画
- `/calendar?week=2026-W20&module=comic` → 两者
- 缺省值兜底，无需 redirect

### 3.2 顶部布局

```
┌──────────────────────────────────────────────────────────┐
│ 日历                                                      │
│ [动画 | 漫画]      ‹ 上周   [5/11–5/17 · 本周]   下周 › │
└──────────────────────────────────────────────────────────┘
```

- 左：module segmented tab（2 选 1，默认 `anime`）
- 右：`‹ 上周` / 周范围标 / `下周 ›`
- 中间周范围文字点击 = 回到本周（清空 `?week=`）

### 3.3 主体周表（桌面 ≥1024）

- 7 列等宽，周一 → 周日
- 列头：`周X · M/D`；今天列额外加 `今天` chip
- 列内：当日卡片按 `occurAt` 升序堆叠
- 空日：单行 `今日无更新` placeholder（淡灰，无图、不占高位）

### 3.4 卡片（M 密度）

字段顺序（自上而下）：
1. 海报（aspect ratio 2:3）
2. 番名（`line-clamp-1`）
3. 时间 `HH:MM`
4. 集数 `第 N 话`（若 `episodeLabel` 为空则隐藏整行）
5. 右上角 Kebab（桌面 hover 浮出 / 手机常显半透）

- 整张卡 = `Link → mappedDetailPath`
- Kebab 独立点击区，`e.stopPropagation` 防穿透
- `isUserAdjusted = true` 时：时间字符右侧追加浅琥珀 `· 已调整` 小字

### 3.5 今天强调

- 今天列：背景 `bg-amber-300/8` + 1px 琥珀外圈
- 列头 `今天` chip
- 桌面/平板：进入页面自动 scroll 让今天列居中可见

---

## 4. 响应式

| 断点 | 形态 |
|---|---|
| ≥1280 | 7 列等宽，列宽约 160px |
| 1024–1279 | 7 列，列宽约 130px，海报收紧 |
| 768–1023 | 7 列横向 + sticky 列头；今天列 hairline 强调 |
| <768 | 纵向 7 段 `<details>` 折叠；今天 `open`、其余 `closed`；段头 `周X · M/D · N 部` |

- 最小触点：Kebab、翻周按钮 ≥ 44×44

---

## 5. 交互细节

### 5.1 Module 切换

- 点 segmented tab → URL `?module=` 更新 → SSR refetch
- 切 module 时保留当前 `?week=` 参数

### 5.2 跨周

- `‹ 上周` / `下周 ›` → URL `?week=` 更新 → SSR refetch
- 浏览器后退按钮可逐步退回历史
- 中部周范围文字点击 = 清 `?week=`、回到本周

### 5.3 Write Actions

- Kebab → popover 含两项：
  - `改成我的时间` → `POST /api/v1/calendar/events/:eventId/adjust`
  - `恢复来源时间` → `POST /api/v1/calendar/events/:eventId/reset`
- 成功 toast：`已应用你的时间` / `已恢复来源`
- 失败 toast：`操作失败 · 重试`，卡片状态回滚（乐观更新失败回退）
- 乐观更新覆盖范围：仅切换卡片上 `· 已调整` 小字 + 时间字符显示；**不**改卡片在当日列内的排序位置（避免操作过程中重排导致点击错位）
- 操作语义沿用 5/11 spec（"用户偏移" vs "来源时间"），不变

### 5.4 点击目标

- 整张卡是 link → `mappedDetailPath`
- Kebab 区域 `e.stopPropagation`

### 5.5 Loading

- 切 module / 翻周：旧周表保留 + 顶部 1px 进度条
- 首次进入：7 列 poster shimmer 骨架
- 单卡数据失败：仅该卡显示 `加载失败 · 重试`

### 5.6 Error

- 整周 API 失败：顶部 inline banner + `重试` 按钮，保留旧数据如有
- Write action 失败：toast + 乐观更新回退

### 5.7 空状态

- 整周空 + 用户无追番：插画 + CTA `去发现新番` → `/discover/anime`
- 整周空 + 有追番：插画 + `这周没有新更新，可以翻翻 ‹ 上周`
- 单日空：见 3.3

---

## 6. 后端契约

### 6.1 新端点

`GET /api/v1/calendar/week-grid`

Query：
- `module=anime|comic`（默认 `anime`）
- `week=2026-W20`（ISO 周字符串；缺省 = 当前周）
- `tz=Asia/Shanghai`（默认服务端时区）

Response（字段后 `?` = 可缺省，JSON 中可不返回或返回 `null`；无 `?` 必返）：
```
data.weekMeta:
  weekKey       string  (ISO 周，如 "2026-W20")
  startDate     string  (YYYY-MM-DD)
  endDate       string  (YYYY-MM-DD)
  module        "anime" | "comic"
  timezone      string

data.days[7]:           // 永远 7 行，周一 → 周日
  dayOfWeek     "mon" | "tue" | ... | "sun"
  date          string  (YYYY-MM-DD)
  items[]:
    eventId           string
    module            "anime" | "comic"
    itemId?           string
    title             string
    coverUrl?         string
    occurAt           string  (ISO datetime)
    occurDate         string  (YYYY-MM-DD)
    episodeNumber?    number       // NEW
    episodeLabel?     string       // NEW，如 "第 6 话"
    mappedDetailPath? string
    source            string
    isUserAdjusted    boolean
```

### 6.2 路由重命名 / 删除

| 路由 | 处置 |
|---|---|
| `GET /api/v1/calendar`（旧 timeline） | 删除 |
| `GET /api/v1/calendar/future/week-grid`（5/11 spec 未落地） | 删除（被 `/week-grid` 取代） |
| `POST /api/v1/calendar/future/:eventId/adjust` | 重命名为 `POST /api/v1/calendar/events/:eventId/adjust` |
| `POST /api/v1/calendar/future/:eventId/reset` | 重命名为 `POST /api/v1/calendar/events/:eventId/reset` |

### 6.3 聚合 & 排序

- 周范围按 `tz` 计算（默认服务端时区）
- 每日 `items[]` 按 `occurAt` 升序
- 空日返 `items: []`（不省略整行）

### 6.4 错误语义

- 非法 `module/week/tz` → `422 VALIDATION_ERROR`
- adjust/reset 找不到 event → `404`
- 源同步失败：日级降级（空 `items[]` + `weekMeta` 加 `warning` 字段），不整体 `500`

---

## 7. 验证

### 7.1 API 契约

- `module/week/tz` 参数校验
- 7 天结构稳定（空日返 `items: []`）
- `episodeNumber` / `episodeLabel` 字段形态正确

### 7.2 E2E

- 默认进入：当前周、`module=anime`、今天列可见
- 翻周（`‹` / `›`）→ URL `?week=` 更新、SSR 拿到正确周
- 切 module 保留 `?week=`
- 卡片整张点击 → 详情页
- Kebab → popover → `改时间` POST → toast + `· 已调整` 小字出现
- `恢复来源` POST → 小字消失
- 手机：今天段默认 `open`、其余 `closed`、点段头能 toggle

### 7.3 持久化 + DB 证据

- adjust → `calendar_events.occur_at` 更新 + `is_user_adjusted = true`
- reset → `occur_at` 回源 + `is_user_adjusted = false`

### 7.4 回归

- `/mine`、`/library/*` 不受影响
- **前端旧 URL** `/calendar?axis=...&adjust=...&reset=...` 仍能访问（建议 redirect 至 `/calendar`、或返回 410）；至少不报 `500`。注意这里指的是前端页面 query，不是后端 API（后端旧 `GET /api/v1/calendar`、`/future/week-grid` 已在 §6.2 删除）

---

## 8. Out of Scope

- 视频 trailer / 试看
- 跨 module 混排 feed
- 周内拖拽改时间（高成本，留给后续）
- 通知 / 订阅推送
- 自定义"我的时间"偏移编辑器（沿用现有偏移源）

---

## 9. Phase Plan

### Phase A：Backend first

- 实现 `GET /api/v1/calendar/week-grid`
- 重命名 `POST adjust/reset` 路由
- 删除旧 `GET /api/v1/calendar` 和 `/future/week-grid`（如果存在）
- API 契约测试

### Phase B：Frontend 周表

- 重写 `src/app/calendar/page.tsx`（移除 axis、date picker 形态）
- 新组件：`WeekGrid`、`WeekGridCard`、`WeekNav`、`ModuleTab`、`WriteActionsKebab`、`EmptyDayRow`、`EmptyWeekState`
- 删 `src/components/calendar/CalendarAxisList.tsx`
- 视觉细节（卡片密度、今天高亮、空状态、shimmer）实施时调用 `frontend-design` skill 作设计参考

### Phase C：写流程 + 验证证据

- Kebab popover write flow（含失败回滚）
- E2E + DB 证据（adjust / reset 持久化）
- 回归（mine / library / 旧 URL）

---

## 10. Next Step

转 `superpowers:writing-plans` skill，把本 spec 拆解成可执行 PLAN（含 task 列表、依赖图、verification 节点）。
