# Nizigen Frontend Mental-Model Refactor Spec

Date: 2026-05-13  
Status: Draft-Approved-in-Conversation  
Scope: Main route semantic refactor + placeholder cleanup + user-mental-model alignment

---

## 1. Objective

Refactor the current frontend from a mixed state of "real backend connected, but many pages still feel like demos, control panels, or placeholders" into a product-facing interface that matches user intent.

Primary goals:
- Remove developer-facing wording, control-panel affordances, and placeholder semantics from all main routes.
- Reframe each page around the user's task, not the implementation model.
- Keep existing real backend capabilities and route structure unless a route is purely placeholder.
- Do not fake missing capabilities; replace them with honest guidance, empty states, or rerouted flows.

---

## 2. Confirmed Product Direction

- This refactor is a "product mental model convergence" pass, not a large IA rewrite.
- Preserve existing top-level navigation:
  - 首页
  - 内容库
  - 发现
  - 日历
  - 朋友圈
  - 相册
  - 我的
  - 设置
- Keep backend-connected real flows intact:
  - discover -> import
  - detail -> progress / rating / moments
  - circle -> create / share / revoke / delete
  - album -> browse / trash / restore / purge
  - mine -> profile / share policy / favorites / scope
  - settings -> real section persistence
- Placeholder routes must stop pretending to be full features.

---

## 3. Audit Summary

### 3.1 Global shell issues

Current shell and shared components still expose implementation tone:
- `workspace`
- `Nizigen Interface`
- English-heavy module headers
- light-theme error / 404 surfaces that break the visual system

Target:
- Shell should feel like a living personal collection workspace, not a design/dev sandbox.
- Global wording should be Chinese-first, product-first, and task-first.

### 3.2 Page-level problem inventory

1. `/dashboard`
- Feels like a product promo hero, not "today's home".
- Overuses presentation copy like `Dashboard`, `Curated by Nizigen`, `高密度可视化主页`.

2. `/library` and `/library/[category]`
- Still reads like a filter demo / taxonomy explorer.
- Hard-coded chips expose backend query concepts: `status`, `score range`, `year`.

3. `/discover` and `/discover/[module]/preview`
- Search placeholder and source exposure feel tool-like.
- Preview page is a source data card, not a "should I collect this?" decision page.

4. `/calendar`
- Directly exposes `past`, `future`, `month view`, `agenda view`, `adjust`, `reset`.
- Reads like a scheduling control plane instead of a追更/回看 calendar.

5. `/detail`
- Most severe semantic leak.
- Shows explicit placeholder language like `语义占位实现`, `Progress / Status 操作区`, `Recommendation`.
- User task hierarchy is weak.

6. `/create/[module]` and `/edit/[module]/[id]`
- Still pure placeholder pages.
- Current fallback semantics imply unfinished forms instead of honest route guidance.

7. `/settings`
- Structural improvement exists, but many controls remain backend/admin flavored:
  - English section names
  - provider / lane / OAuth language
  - import/export copy written from implementation perspective

8. `/share/circle/[shareId]`
- Still exposes `shareId`, `generatedAt`, and whitelist/debug wording.
- Not suitable as a real public-facing share page.

9. `/album`
- Much closer to product shape now.
- Still contains support-area semantics and action-menu traces that can read as internal tooling.

10. `/circle`, `/mine`
- Both are substantially improved already.
- Need only semantic trimming and removal of remaining demo-style affordances.

---

## 4. Refactor Principles

### 4.1 User-task first

Each page must answer:
- Why would a normal user come here?
- What is the one primary action?
- What is the clearest next step if there is no data yet?

### 4.2 Remove implementation vocabulary

Avoid exposing:
- API semantics
- route params
- source-of-truth explanations
- raw technical state names
- placeholder implementation notes

These are acceptable only in hidden diagnostics, not in primary page copy.

### 4.3 Honest emptiness over fake completeness

If capability is missing:
- do not fake a completed workflow
- do not show non-working controls
- do show a truthful next step

Examples:
- create route should guide users to import from discover if create is not implemented
- edit route should guide users back to inline editing in detail / mine where real persistence exists

### 4.4 One obvious main action

Main action should be singular and prominent.
Secondary or risky actions should be visually subordinate or moved into menus / grouped controls.

### 4.5 Keep existing backend contract stable

This refactor should mostly stay in:
- wording
- hierarchy
- page composition
- empty/error states
- control prominence

It should not require broad backend contract changes.

---

## 5. Target Experience By Route

### 5.1 Dashboard

Target mental model:
- "今天继续什么"
- recent progress
- upcoming items
- collection health snapshot

Changes:
- remove marketing hero tone
- replace with personal activity framing
- make quick links task-driven: 去继续看 / 去发现 / 去发动态

### 5.2 Library

Target mental model:
- "按类型查看我已经收进来的内容"

Changes:
- library index becomes a calm collection switchboard
- category page chips become user-language:
  - 正在看
  - 已看完
  - 值得重看
  - 高分优先
- remove explicit debug-style filter labels

### 5.3 Discover

Target mental model:
- "找下一部想看的作品"

Changes:
- search placeholder becomes content-oriented
- source selector remains, but visually demoted
- preview page emphasizes:
  - title
  - quick understanding
  - why collect
  - one clear action: 收进内容库 / 先收藏

### 5.4 Calendar

Target mental model:
- "回看记录" vs "接下来要看"

Changes:
- rename visible axes and views to user-facing terms
- action wording becomes:
  - 改成我的时间
  - 恢复来源时间
  - 重新同步
- remove raw `module/source` style prominence from primary card reading order

### 5.5 Detail

Target mental model:
- "我和这部作品的关系"

Changes:
- header emphasizes title + current relationship
- progress / rating / moment sections become:
  - 我的进度
  - 我的评分
  - 这一刻的感想
- remove all explicit placeholder language
- recommendation section should be reframed or removed if not truly useful

### 5.6 Create / Edit

Target mental model:
- no fake editor

Changes:
- create route becomes honest guidance:
  - 当前版本先从发现页导入
- edit route becomes honest guidance:
  - 当前版本请在详情页直接修改进度、评分、感想

### 5.7 Settings

Target mental model:
- "把这个空间调成我顺手的样子"

Changes:
- translate/admin-trim section titles and button labels
- keep provider names, but reduce integration-jargon prominence
- import/export copy becomes user-readable
- cloud storage section reads like account binding, not backend lane config

### 5.8 Circle Share

Target mental model:
- "别人看到的一条公开动态"

Changes:
- remove shareId/debug metadata from main body
- render like a clean public post card
- keep only user-facing allowed fields

### 5.9 Album

Target mental model:
- "我的素材与相册入口"

Changes:
- keep current visual direction
- trim remaining support/debug-like wording
- empty states and auxiliary entry language should be calmer and more product-like

---

## 6. Visual Direction

Keep current overall dark-shell direction, but converge it:
- less "concept product demo"
- more "daily-use collector workspace"

Rules:
- reduce generic uppercase interface labels
- prefer softer contextual descriptors over system labels
- keep bold typography only where it supports task hierarchy
- empty/error/not-found states must match dark shell, not break into separate visual language

---

## 7. Verification Criteria

### Route-level acceptance

For each major page:
- primary page title reflects user task, not implementation
- at least one primary action is obvious
- no visible placeholder/developer/debug copy remains in main UI

### Placeholder route acceptance

For `/create` and `/edit`:
- no fake form page
- clear truthful guidance to real routes

### Share/settings acceptance

- share page no longer exposes share metadata as primary content
- settings page wording no longer reads like an admin console

### UI consistency acceptance

- global shell labels are user-facing
- 404 and error surfaces match dark app shell

---

## 8. Implementation Order

### Phase A: Global semantics
- app shell
- shared page header
- error / not-found / fallback surfaces

### Phase B: Core user routes
- dashboard
- library
- discover
- calendar
- detail

### Phase C: Placeholder and public-facing routes
- create
- edit
- share

### Phase D: Existing improved routes final trim
- settings
- album
- circle
- mine

### Phase E: Verification and doc updates
- typecheck
- targeted tests
- progress / findings / task plan updates

---

## 9. Out of Scope

- Rebuilding the entire IA
- Adding brand-new backend features
- Replacing real persistence flows
- Fully redesigning album / mine / circle from scratch

