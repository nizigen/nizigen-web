# Nizigen Web MVP Full-Scope Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the full Web MVP scope in the detailed spec (Dashboard / Library / Detail modules / Discover / Calendar / Mine / Settings / Circle / Album + global rules) with strict owner isolation, share whitelist safety, and production-ready validation.

**Architecture:** Contract-first architecture: domain schemas and state machines first, then page shells, then service orchestration and cross-module integration. Phase 1 uses mock + local persistence through repository/adapters so backend/cloud migration can be introduced without page-layer rewrites. All cross-user/public exposure goes through explicit readonly projection contracts.

**Tech Stack:** Next.js + TypeScript + Tailwind + local persistence adapter + Playwright CLI + Unit/Integration/Contract tests.

---

## Frontend Design Governance (Mandatory)
- 所有涉及页面信息架构、视觉语言、交互细节、响应式适配、可访问性状态设计的任务，必须同时使用以下两个技能指导：
  - `frontend-design`
  - `ui-ux-pro-max`
- 执行要求：
  - 先由 `frontend-design` 输出结构与实现导向（布局、组件层级、状态流、交互闭环）。
  - 再由 `ui-ux-pro-max` 输出视觉与体验导向（风格方向、配色、字体策略、动效语义、触达面积与可读性）。
  - 两者结论冲突时，以“信息可理解性与可执行实现成本”优先，形成单一决策记录后再落地。
- 适用范围：Dashboard / Library / Detail / Discover / Calendar / Mine / Settings / Circle / Album / Share Landing 及全局 Shell。
- 参考图约束（强制）：
  - 参考图只用于“视觉风格、布局节奏、交互手感”借鉴。
  - 不允许引入本项目 IA/routing 未定义的入口、模块、操作或信息块。
  - 遇到参考图出现额外入口时，必须执行“映射或删除”决策，并记录到实现备注中。
  - 信息架构最终裁决权：`docs/superpowers/specs/2026-05-08-nizigen-web-mvp-detailed-spec.md` 第 2 节。

---

## A. Executive Summary
1. 本计划仅覆盖 Web 端（Next.js），Android 只做后续占位。
2. 执行顺序严格遵循：先底层契约（schema/repository/state machine）→ 再页面骨架 → 再跨模块联动与优化。
3. 采用 mock + local persistence，但抽象出服务/适配器层，保证未来接入真实后端与云服务最小改动。
4. 全链路强制 `ownerUserId` 默认隔离，审计实体补齐 `createdByUserId/updatedByUserId`。
5. Discover 采用 orchestrator + module adapter，模块状态与缓存完全隔离。
6. Album 采用“单实例资产 + 引用映射 + hash 严格去重 + 上传验证后清理”模型。
7. Circle 分享支持 `/share/circle/[shareId]` 只读公开投影，严格字段白名单。
8. Calendar 实现过去/未来双轴，future 支持外部同步与手动时间覆盖。
9. Mine 与 Settings 分离定位：身份展示 vs 系统配置。
10. 每个 Phase/Wave 强制双轨验证：代码测试 + Playwright 真实点击验证（含异常流）。
11. 发布采用 feature flags 分级启用，配套数据回滚和监控告警。
12. 若冲突未决，本计划以“推荐决策 + 显式假设”推进，待人工确认后锁定。

## B. Scope Decomposition（按模块）
### B1. Global / Foundation
- 路由合同实现：`/dashboard /library /discover /calendar /circle /album /mine /settings /share/circle/[shareId] /detail/[module]/[id] /edit/[module]/[id] /create/[module]`
- 全局 UI token / shell / state panel / 错误降级规范
- 数据模型、迁移、owner 隔离、审计字段、feature flags
- mock persistence 与未来 backend adapter 迁移边界

### B2. Dashboard
- Hero 轮播（3张，用户图优先，系统补足）
- 周/月统计、模块快照、最近追番、今日更新时间线

### B3. Library
- 聚合总览（每类6项）
- 分类页（默认按最近更新）
- 筛选（status/tags/score/year）
- 红黑榜（Top10/Bottom10）

### B4. Detail (Anime/Comic/Novel/Game/Goods)
- 共享框架：header/progress/recommendation/moments
- 模块差异语义：进度单位、字段扩展、anchor 规则、平台/商品字段

### B5. Discover
- 模块路由隔离、source switch、search/filter/paging
- Source adapters（Bangumi/AniList/Steam/IGDB/ImageSearchProvider）
- Preview + Import + 幂等冲突处理

### B6. Calendar
- `past`/`future` 双轴分离视图
- future sync + merge + manual adjust/reset
- 事件预览与 detail 跳转

### B7. Mine
- private/share 双模式
- Persona Top3、External Showcase、Favorites、ACG Scope
- Share policy whitelist 预览发布

### B8. Settings
- 7分类设置面板
- Discover sources priority/enablement
- Data backup import/export/clear cache
- Cloud storage normal/nsfw 双车道策略

### B9. Circle
- feed/composer/editor/media viewer
- share raw/card + fallback
- 与 Album 双向联动

### B10. Album
- 资产、文件夹、引用、标签、回收站模型
- ingest pipeline（hash→thumb→upload→verify→dedupe→reference→cleanup）

### B11. Public Share
- `/share/circle/[shareId]` 只读公开投影
- 字段白名单、签名/派生 URL、revoke 即时失效

## C. Dependency Graph（文本图）
- P0 Spec Resolution & Architecture Freeze
  - -> P1 Contracts & Infra
    - -> P2 Content Core (Dashboard/Library/Detail)
    - -> P3 Discover & Calendar
    - -> P4 Mine & Settings
    - -> P5 Circle & Album & Share
      - -> P6 Hardening & Release

Parallel lanes:
- P2.1 Dashboard/Library 可与 P2.2 Detail 并行（依赖同一 repository）
- P3 Discover 与 P3 Calendar 可并行（共享 HTTP/adapter 基建）
- P5 Album 与 P5 Circle 可并行，最终汇合到 P5 Share

## D. Master Roadmap（Phase/Wave）
### Phase 0: 冲突收敛与架构冻结
- Wave 0.1 冲突清单 + 推荐决策 + 假设锁定
- Milestone: 架构与边界冻结
- 可演示增量: 可展示“冲突->决策->影响路径”决策文档

### Phase 1: 契约与基础设施
- Wave 1.1 数据模型、迁移、owner 隔离、repository 抽象
- Wave 1.2 路由骨架、全局 UI、状态面板、feature flags（页面与交互由 `frontend-design` + `ui-ux-pro-max` 双技能审视）
- Milestone: 全路由可达、可持久化、无空白页
- 可演示增量: 登录用户 A/B 数据隔离演示 + 全站 fallback 态可见

### Phase 2: 内容主链路（Dashboard/Library/Detail）
- Wave 2.1 Dashboard + Library（必须使用 `frontend-design` + `ui-ux-pro-max` 做页面结构/视觉指导）
- Wave 2.2 Detail Shared Frame + 5模块语义实现（共享框架与模块差异区均使用双技能指导）
- Milestone: 内容记录核心闭环可用
- 可演示增量: Library 卡片->Detail->编辑保存->Dashboard/榜单实时变化

### Phase 3: Discover + Calendar
- Wave 3.1 Discover orchestrator + adapters + import（Discover UI 层使用双技能指导）
- Wave 3.2 Calendar 双轴与 future override（Calendar 页面结构与交互使用双技能指导）
- Milestone: 发现导入与时间轴联动可用
- 可演示增量: Discover 导入后在 Calendar past 出现事件；future 手动调整并重置

### Phase 4: Mine + Settings
- Wave 4.1 Mine 双模式与 share policy（Mine 页面体验必须经过双技能指导）
- Wave 4.2 Settings 7分类与 source/cloud 配置（Settings UI 信息层级必须经过双技能指导）
- Milestone: 个人身份展示和系统配置面完成
- 可演示增量: Mine share preview 即时更新；Settings 改 source priority 后 Discover 生效

### Phase 5: Circle + Album + Share
- Wave 5.1 Album pipeline/去重/引用/回收站（Album 页面交互由双技能指导）
- Wave 5.2 Circle feed/composer/share + Album 联动（Circle 创作与分享体验由双技能指导）
- Wave 5.3 Public share landing + revoke（公开页展示与安全提示由双技能指导）
- Milestone: 社交记录与素材资产闭环完成
- 可演示增量: 本地上传发圈→自动入相册→公开分享页→撤销立刻失效

### Phase 6: 稳定化与发布
- Wave 6.1 双轨验证补齐、异常降级、性能与可访问性修正
- Wave 6.2 灰度发布、回滚演练、监控告警上线
- Milestone: 可灰度发布
- 可演示增量: 预发布环境端到端脚本一次跑通并输出报告

## D.1 Execution Checklist (Live)
- [x] T0-01 冲突清单与推荐决策
- [x] T0-02 参考图 IA 合规闸门清单
- [x] T1-01 全域 domain schema baseline
- [x] T1-02 migration baseline plan
- [x] T1-03 owner-scope repository guard
- [x] T1-04 local persistence adapter baseline
- [x] T1-05 feature flags baseline
- [x] T1-06 全路由页面骨架与 state panel
- [x] T2-01 Dashboard 数据编排
- [x] T2-02 Dashboard UI
- [x] T2-03 Library 聚合+分类查询
- [x] T2-04 Library 红黑榜
- [x] T2-05 Detail shared frame
- [x] T2-06~T2-10 各模块 detail 语义面板（phase baseline）
- [x] T3-01 Discover state contracts
- [x] T3-02 SourceAdapter interface + mapper baseline
- [x] T3-03 Discover adapters（mock baseline）
- [x] T3-04 Discover controller/service baseline
- [x] T3-05 Discover UI + import action baseline
- [x] T3-06 Calendar normalized model baseline
- [x] T3-07 Calendar future sync/adjust/reset baseline
- [x] T3-08 Calendar UI baseline
- [x] T4-01 Mine models + share view composer（baseline）
- [x] T4-02 Mine UI 分区保存流（baseline）
- [x] T4-03 Settings profile + 7 panels（baseline）
- [ ] T4-04 Discover sources settings 联动 discover（full behavior pending）
- [ ] T4-05 Backup import/export/clear-cache
- [ ] T4-06 Cloud storage lanes
- [x] T5-01 Album schema/model baseline
- [x] T5-02 Album ingest pipeline baseline（mock）
- [x] T5-03 Album UI baseline
- [x] T5-04 Circle models baseline
- [x] T5-05 Circle UI + share flow baseline
- [x] T5-06 Circle-Album integration baseline
- [x] T5-07 Public share projection baseline
- [ ] T5-08 Share revoke invalidation（full behavior pending）
- [x] T6-01 统一错误处理与降级 baseline
- [x] T6-02 测试补齐 baseline（unit + e2e）
- [x] T6-03 发布/回滚/监控基线文档与回归验证

## E. Detailed Task Backlog

> 字段说明：Task ID / 目标 / 影响范围（模块+文件路径级）/ 输入 / 输出 / 验收标准（可测试）/ 依赖项 / 风险等级

### Phase 0
- **T0-01**
  - 目标: 生成冲突清单与推荐决策
  - 影响范围: `docs/architecture/decision-log.md`
  - 输入: MVP detailed spec
  - 输出: 冲突项、推荐决策、暂定假设
  - 验收标准: 每个冲突均有决策状态（accepted/pending）
  - 依赖项: 无
  - 风险等级: Medium

- **T0-02**
  - 目标: 建立“参考图 IA 合规闸门”检查单
  - 影响范围: `docs/architecture/ia-compliance-checklist.md`
  - 输入: spec IA/routing + 外部参考图
  - 输出: 禁止引入项清单、映射规则、审查模板
  - 验收标准: 每个前端 Wave 在开发前后都要有“无新增未授权入口”勾选记录
  - 依赖项: T0-01
  - 风险等级: Medium

### Phase 1
- **T1-01**
  - 目标: 定义全域 domain schema（含 owner/audit）
  - 影响范围: `src/domain/entities/*`, `src/domain/types/*`
  - 输入: spec data contracts
  - 输出: TS 类型与 schema 定义
  - 验收标准: 关键实体（content/moment/rating/discover/calendar/mine/settings/circle/album/share）均含 owner 字段
  - 依赖项: T0-01
  - 风险等级: High

- **T1-02**
  - 目标: 迁移策略与版本化
  - 影响范围: `src/storage/migrations/*`, `src/storage/version.ts`
  - 输入: schema v1
  - 输出: migration plan + rollback snapshot hooks
  - 验收标准: v0->v1 升级可回放；导入前快照可恢复
  - 依赖项: T1-01
  - 风险等级: High

- **T1-03**
  - 目标: repository owner-scope 默认守卫
  - 影响范围: `src/repositories/*`, `src/security/owner-scope.ts`
  - 输入: owner 隔离规则
  - 输出: 默认 owner 查询封装
  - 验收标准: 跨 owner 查询测试返回 not-found/forbidden
  - 依赖项: T1-01
  - 风险等级: High

- **T1-04**
  - 目标: local persistence + cache policy
  - 影响范围: `src/storage/local/*`, `src/cache/*`
  - 输入: mock-first 策略
  - 输出: persistence adapter + cache invalidation
  - 验收标准: 写后读一致；派生视图变更后自动重算
  - 依赖项: T1-03
  - 风险等级: Medium

- **T1-05**
  - 目标: feature flags 基建
  - 影响范围: `src/config/feature-flags.ts`, `src/lib/flags/*`
  - 输入: 发布策略
  - 输出: flag 读取与条件渲染
  - 验收标准: 可按模块启停，不破坏路由
  - 依赖项: T1-04
  - 风险等级: Medium

- **T1-06**
  - 目标: 全路由页面骨架与 state panel
  - 影响范围: `src/app/**/page.tsx`, `src/components/state/*`
  - 输入: routing contract
  - 输出: 全页面壳 + 空/错/加载态
  - 验收标准: 所有路由可访问且非空白；页面结构与状态反馈通过 `frontend-design` + `ui-ux-pro-max` 联合审视；无任何 spec 外入口
  - 依赖项: T1-05
  - 风险等级: Medium

### Phase 2
- **T2-01** Dashboard 数据编排
  - 影响范围: `src/modules/dashboard/*`
  - 输入: content/progress records
  - 输出: hero/stats/snapshot/recent/timeline view models
  - 验收: hero=3 填充规则正确，stats 周/月并存
  - 依赖: T1-04
  - 风险: Medium

- **T2-02** Dashboard UI
  - 影响范围: `src/app/dashboard/*`, `src/components/dashboard/*`
  - 输入: T2-01 VM
  - 输出: 可交互 dashboard
  - 验收: 卡片 hover/focus/empty/error 全状态可见；布局与视觉方向经过 `frontend-design` + `ui-ux-pro-max` 指导；未混入非项目入口
  - 依赖: T2-01
  - 风险: Medium

- **T2-03** Library 聚合+分类查询
  - 影响范围: `src/modules/library/*`, `src/app/library/*`
  - 输入: content items
  - 输出: overview/category data flows
  - 验收: 默认排序 recent updated；筛选条件可组合
  - 依赖: T1-04
  - 风险: Medium

- **T2-04** Library 红黑榜
  - 影响范围: `src/modules/library/ranking/*`
  - 输入: ratings
  - 输出: top10/bottom10 per module
  - 验收: 评分变更后榜单实时更新
  - 依赖: T2-03
  - 风险: Low

- **T2-05** Detail shared frame + shared moments/rating
  - 影响范围: `src/modules/detail/shared/*`, `src/app/detail/[module]/[id]/page.tsx`
  - 输入: shared detail contract
  - 输出: 统一详情框架
  - 验收: header/progress/reco/moments 完整可用
  - 依赖: T1-04
  - 风险: High

- **T2-06 ~ T2-10** 各模块 detail 语义实现
  - 影响范围: `src/modules/detail/{anime,comic,novel,game,goods}/*`
  - 输入: module-specific rules
  - 输出: 5 模块 progress/meta/moment 扩展
  - 验收: 
    - anime episode anchor + sort toggle
    - comic volume/chapter dual controls
    - novel metadata JSON persist
    - game platform preset+custom
    - goods required fields + currency/status enum
  - 依赖: T2-05
  - 风险: Medium

### Phase 3
- **T3-01** Discover state machine + contracts
  - 影响范围: `src/modules/discover/core/{types,machine}.ts`
  - 输入: discover states spec
  - 输出: typed transitions
  - 验收: idle/loading/ready/empty/error/paging/previewing/importing/import_* 全覆盖
  - 依赖: T1-04
  - 风险: High

- **T3-02** SourceAdapter interface + mapper
  - 影响范围: `src/modules/discover/adapters/base/*`, `src/modules/discover/mappers/*`
  - 输入: unified discover contract
  - 输出: adapter interface + mapping layer
  - 验收: 单条映射失败仅降级该卡片
  - 依赖: T3-01
  - 风险: High

- **T3-03** 9个 adapter 落地（phase1 mock-real mix）
  - 影响范围: `src/modules/discover/adapters/*`
  - 输入: source-specific payloads
  - 输出: Anime/Comic/Novel/Game/Goods adapters
  - 验收: 每模块至少1 source 可完成 query->preview
  - 依赖: T3-02
  - 风险: High

- **T3-04** Discover controller/service + module-local cache
  - 影响范围: `src/modules/discover/{controller,service,store}/*`
  - 输入: adapters output
  - 输出: discover orchestration
  - 验收: 切模块恢复历史缓存；切 source 触发重查
  - 依赖: T3-03
  - 风险: High

- **T3-05** Discover UI + import confirm
  - 影响范围: `src/app/discover/**`, `src/components/discover/*`
  - 输入: discover VM
  - 输出: 页面与预览/导入对话
  - 验收: import idempotency key 生效；重复导入给出 update/keep；交互与视觉经过双技能指导；入口与动作均在 spec 范围
  - 依赖: T3-04
  - 风险: Medium

- **T3-06** Calendar normalized model + aggregators
  - 影响范围: `src/modules/calendar/core/*`
  - 输入: internal records + external events
  - 输出: normalized CalendarEvent + past/future aggregators
  - 验收: 双轴严格分离，不混流
  - 依赖: T1-04
  - 风险: Medium

- **T3-07** Calendar future sync + merge + manual override
  - 影响范围: `src/modules/calendar/future/*`
  - 输入: source schedules
  - 输出: merge rows + adjust/reset actions
  - 验收: adjust 保存后可 reset 回 source
  - 依赖: T3-06
  - 风险: Medium

- **T3-08** Calendar UI
  - 影响范围: `src/app/calendar/*`, `src/components/calendar/*`
  - 输入: calendar VM
  - 输出: desktop dual columns + mobile axis tabs
  - 验收: axis/date/view URL 状态可回放；双轴信息架构与响应式体验经过双技能指导；无额外日历子入口扩散
  - 依赖: T3-07
  - 风险: Medium

### Phase 4
- **T4-01** Mine models + share view composer
  - 影响范围: `src/modules/mine/*`
  - 输入: mine contracts
  - 输出: private/share projection models
  - 验收: whitelist 变更即刻反映 preview
  - 依赖: T1-04
  - 风险: Medium

- **T4-02** Mine UI 分区保存流
  - 影响范围: `src/app/mine/*`, `src/components/mine/*`
  - 输入: mine VM
  - 输出: long-scroll page + section save
  - 验收: per-section save 成功；toggle private/share 不丢编辑上下文；页面层次与视觉语言经过双技能指导；未引入 Mine 外社交入口
  - 依赖: T4-01
  - 风险: Medium

- **T4-03** Settings profile + 7 panels
  - 影响范围: `src/modules/settings/*`, `src/app/settings/*`, `src/components/settings/*`
  - 输入: settings spec
  - 输出: section-based settings data and UI
  - 验收: loading/editing/saving/error 状态完整；面板导航与信息密度经过双技能指导；仅保留 7 个 MVP 分类
  - 依赖: T1-04
  - 风险: Medium

- **T4-04** Discover sources settings 联动 discover
  - 影响范围: `src/modules/settings/sources/*`, `src/modules/discover/*`
  - 输入: source priority config
  - 输出: runtime source strategy
  - 验收: 修改后仅影响后续查询，已导入数据不变
  - 依赖: T4-03, T3-04
  - 风险: Medium

- **T4-05** Backup import/export/clear-cache
  - 影响范围: `src/modules/settings/backup/*`
  - 输入: storage snapshots
  - 输出: json import/export handlers
  - 验收: 导入前 schema/version 检查；导入总结 created/updated/skipped
  - 依赖: T4-03
  - 风险: Medium

- **T4-06** Cloud storage lanes
  - 影响范围: `src/modules/settings/cloud/*`, `src/modules/album/policy/*`
  - 输入: normal/nsfw policy
  - 输出: provider binding + lane selection
  - 验收: NSFW lane 不隐式回落到 normal
  - 依赖: T4-03
  - 风险: High

### Phase 5
- **T5-01** Album schema + folder/reference model
  - 影响范围: `src/modules/album/core/*`
  - 输入: album data contract
  - 输出: asset/folder/reference/tag/trash models
  - 验收: 同 hash 只保留单 asset 记录
  - 依赖: T1-04
  - 风险: High

- **T5-02** Album ingest pipeline
  - 影响范围: `src/modules/album/pipeline/*`
  - 输入: local upload / circle sync / detail capture
  - 输出: queueing->uploading->verifying->synced flow
  - 验收: verify 前不 cleanup；失败保留本地源
  - 依赖: T5-01, T4-06
  - 风险: High

- **T5-03** Album UI
  - 影响范围: `src/app/album/**`, `src/components/album/*`
  - 输入: album VM
  - 输出: folder tree/grid/viewer/trash panels
  - 验收: custom folder CRUD、system folder 不可删、trash restore/purge 可用；创作者工作流体验经过双技能指导；不新增 spec 外相册入口
  - 依赖: T5-02
  - 风险: Medium

- **T5-04** Circle models + draft store
  - 影响范围: `src/modules/circle/*`
  - 输入: circle contract
  - 输出: post/media/share payload models
  - 验收: submit failure 保留 draft 与媒体选择
  - 依赖: T1-04
  - 风险: Medium

- **T5-05** Circle UI + share action flow
  - 影响范围: `src/app/circle/*`, `src/components/circle/*`
  - 输入: circle VM
  - 输出: feed/composer/editor/viewer/share sheet
  - 验收: 删除确认+5秒 undo；card 失败回退 raw；发布/分享交互路径与视觉表现经过双技能指导；不引入关系链社交入口
  - 依赖: T5-04
  - 风险: Medium

- **T5-06** Circle-Album integration
  - 影响范围: `src/modules/circle/*`, `src/modules/album/*`
  - 输入: media picker dual entry
  - 输出: 双向复用与自动同步
  - 验收: circle local upload 发帖后自动生成 album asset/reference
  - 依赖: T5-02, T5-05
  - 风险: High

- **T5-07** Public share projection service
  - 影响范围: `src/modules/share/*`, `src/app/share/circle/[shareId]/page.tsx`
  - 输入: circle post + share config
  - 输出: whitelist-only readonly payload
  - 验收: forbidden 字段（owner/storage/hash/internal ids）零泄露
  - 依赖: T5-05
  - 风险: High

- **T5-08** Share revoke invalidation
  - 影响范围: `src/modules/share/revoke/*`
  - 输入: revoke action
  - 输出: invalidated share token state
  - 验收: revoke 后公开页立即不可访问
  - 依赖: T5-07
  - 风险: High

### Phase 6
- **T6-01** 统一错误处理与降级
  - 影响范围: `src/lib/errors/*`, `src/components/state/*`
  - 输入: 模块错误矩阵
  - 输出: 一致的 error/empty/retry action
  - 验收: 外部源失败不阻断核心本地模块
  - 依赖: P2-P5 tasks complete
  - 风险: Medium

- **T6-02** 测试补齐（Unit/Integration/Contract）
  - 影响范围: `tests/unit/*`, `tests/integration/*`, `tests/contract/*`
  - 输入: 各模块接口与状态机
  - 输出: 完整自动化测试套件
  - 验收: 核心链路覆盖率门槛达标（由 CI gate 定义）
  - 依赖: T6-01
  - 风险: Medium

- **T6-03** Playwright E2E 回归与发布验收
  - 影响范围: `tests/e2e/*`, `docs/release/checklists/*`
  - 输入: 真实运行页面 + seed 数据
  - 输出: 端到端验证报告
  - 验收: 所有关键路径通过，失败项0 blocker
  - 依赖: T6-02
  - 风险: Medium

## F. Verification & QA Plan（双轨 + Playwright CLI 验证矩阵）

### F1. 双轨验证硬性规则
- 代码测试轨（必须）：
  - Unit: 状态机、mapper、dedupe、payload builder、policy functions
  - Integration: controller/service/repository/local persistence 协同
  - Contract: adapter 输入输出与 share whitelist contract
- 真实点击轨（必须）：
  - 每个 Wave 完成后必须运行 Playwright CLI 真实页面交互验证
  - 不允许仅提交测试文件而不执行真实页面验证

### F2. Playwright CLI 统一执行模板
- 启动方式:
  - `pnpm install`
  - `pnpm dev`（或 repo 约定启动命令）
  - `pnpm playwright test --project=chromium`（或等效 CLI）
- 前置数据:
  - seed 用户: `test_user_a`, `test_user_b`
  - seed 内容: 每模块至少2条 item，含 ratings/moments
  - seed discover/calendar/album/circle 典型数据
- 成功判定:
  - DOM 可见性 + URL 变化 + 本地存储/状态变化三者一致
  - 异常流触发后存在可重试或回退动作
- 留存要求:
  - 每条关键路径至少1张成功截图
  - 每个异常流至少1张失败态截图
  - 保存网络日志与控制台日志（按模块分目录）

### F3. Phase/Wave Playwright Checklist
- **W1.1/W1.2**
  - 关键路径: 登录上下文模拟 -> 访问全部路由 -> 检查空/错态 -> 切换用户
  - 判定: B 用户不可见 A 数据；无 404/空白页；无 spec 外导航入口
  - 留存: 全路由截图 + owner 隔离日志 + `frontend-design`/`ui-ux-pro-max` 对壳层信息架构评审记录

- **W2.1**
  - 关键路径: Dashboard加载 -> Library筛选排序 -> 卡片跳详情
  - 判定: stats/榜单/筛选联动正确；页面不出现未定义模块按钮
  - 留存: dashboard与library主要组件截图 + 双技能页面指导记录

- **W2.2**
  - 关键路径: 各模块 detail 编辑进度/评分/moment -> 保存 -> 返回校验
  - 判定: 保存后派生视图更新；取消可回退
  - 留存: 5模块详情保存成功截图 + 异常输入校验日志 + 双技能共享框架一致性评审记录

- **W3.1**
  - 关键路径: discover 切 module/source -> 搜索 -> preview -> import -> 重复导入
  - 判定: 幂等冲突提示出现，update/keep 分支有效；discover 不出现跨模块混合 feed 入口
  - 留存: source 切换截图 + import 冲突处理日志 + 双技能检索/卡片体验评审记录

- **W3.2**
  - 关键路径: calendar 切 axis/date/view -> future refresh -> adjust -> reset
  - 判定: past/future 不混流；override 可恢复
  - 留存: 双轴截图 + adjust/reset 操作日志 + 双技能响应式可读性评审记录

- **W4.1/W4.2**
  - 关键路径: mine 私有编辑 -> share 预览；settings 改 source priority/通知/备份
  - 判定: Mine 预览即时更新；Settings 改动影响后续 discover；无 Mine/Settings 之外的新系统入口
  - 留存: mine share preview 图 + settings 生效日志 + 双技能信息层级评审记录

- **W5.1/W5.2/W5.3**
  - 关键路径: album 批量上传 -> dedupe -> circle 发帖选图 -> 分享 -> public landing -> revoke
  - 判定: 自动入相册成功；公开页字段符合白名单；revoke 立即失效；无额外社交广场/好友入口
  - 留存: ingest 阶段日志 + share 页面截图 + revoke 后失效截图 + 双技能创作/分享流程评审记录

- **W6.1/W6.2**
  - 关键路径: 全链路冒烟 + 故障注入（adapter 超时、上传失败、share sheet失败）
  - 判定: 均有降级/重试/回退动作，无阻断崩溃
  - 留存: 回归报告、失败注入日志、发布前签收截图 + 双技能最终 UI/UX 质检结论

## G. Release, Rollback, and Observability
### G1. Release Strategy (Feature Flags)
- 分级开关:
  - `ff_dashboard_library_detail`
  - `ff_discover_multi_source`
  - `ff_calendar_dual_axis`
  - `ff_mine_settings`
  - `ff_album_pipeline`
  - `ff_circle_share`
  - `ff_public_share_landing`
- 灰度顺序: 先只读页面 -> 再写入能力 -> 最后公开分享能力

### G2. Rollback / Compatibility
- 数据层:
  - migration forward-only + import前快照
  - 回滚路径: 恢复快照 + 关闭高风险 flags
- 兼容层:
  - schema version header + mapping
  - share payload 使用 projection 表，避免污染主业务表

### G3. Observability
- 指标:
  - route error rate
  - discover adapter failure/rate-limit rate
  - import idempotency conflict ratio
  - album upload verify failure ratio
  - public share generation/revoke success rate
- 告警:
  - 5分钟窗口错误率超阈值告警
  - external source 连续失败告警
  - share 页面异常访问峰值告警
- 日志:
  - structured logs: `traceId, ownerUserId, module, action, result`
  - public share日志禁止输出内部 storage/hash 信息

## H. Open Decisions for Human Confirmation（最少且关键）
1. Discover 外部源访问方式：前端直连还是统一服务端代理（建议代理，便于限流与密钥保护）。
2. `shareId` 生命周期：revoke 后是否允许重新发布新 token（建议允许新 token，不复用旧 token）。
3. Calendar 时间显示精度：公开 UI 到“日”还是到“分”（建议默认到日，详情可到分）。
4. Cloud provider mock 范围：MVP 是否模拟鉴权失败/配额不足/超时三类错误（建议都模拟，保障降级质量）。
5. 移动端导航最终交互方案冻结时间点（建议在 Phase 1.2 结束前冻结，避免返工）。

---

## Conflict List + Recommended Decision（Spec内潜在冲突）
1. Discover Source API 调用位置未明确（前端直接 vs 服务端代理）
- 推荐: MVP 先抽象 `SourceGateway`，本地 mock 实现；生产切代理实现。

2. Calendar future 来源与 owner 关联粒度未明确
- 推荐: future events 入库即绑定 `ownerUserId`，source 数据仅作候选，不做跨用户共享缓存。

3. Circle share `createdAt` 精度规范“可选分钟级”不够硬
- 推荐: public landing 默认按日期显示，分钟级需用户显式开启。

4. Album cleanup 对 `album_local_upload` 默认关闭，但是否可在设置开启批量自动清理未定义
- 推荐: MVP 保持关闭且不开放总开关，避免误删风险。

5. Mine share 与 Circle public share 的 token 体系是否复用未定义
- 推荐: 两者 token 体系隔离，减少权限串扰。

6. Goods 价格币种列表范围未定义
- 推荐: MVP 提供固定枚举（CNY/USD/JPY）+ 可扩展常量表。

7. Android later 的兼容契约未指定
- 推荐: 在 domain contracts 中冻结 DTO，Android 仅消费同 contract 包（后续 Phase placeholder）。

---

## Android Placeholder (Not in current execution scope)
- AP-01: Reuse shared domain contracts package
- AP-02: Mirror route-level feature parity matrix
- AP-03: Replace local persistence adapter with mobile storage adapter
- AP-04: Reuse share whitelist projection API
