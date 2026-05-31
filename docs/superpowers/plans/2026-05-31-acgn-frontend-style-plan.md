# Nizigen ACGN 前端视觉风格计划

Date: 2026-05-31
Status: Draft
Scope: 不改现有背景图，重塑组件风格、页面气质和二次元识别度

---

## 1. 核心结论

当前前端已经有暗色沉浸感，但更像“深色效率工具”或“内容管理后台”，不像一个二次元用户会自然认同的 ACGN 网站。

问题不是背景图。背景图可以保留。

真正缺的是：
- ACGN 内容封面优先。
- 更明显的作品海报/手帐/追更视觉语言。
- 更有情绪的空状态。
- 更精细的徽章、标签、评分、进度表达。
- 页面层级里缺少“作品感”和“收藏感”。

目标不是做成花哨二次元皮肤，而是做成一个干净、长期可用、但一眼知道属于 ACGN 用户的私人记录空间。

---

## 2. 硬约束

- 不替换现有背景图。
- 不删除现有模块。
- 不引入新的 UI 框架。
- 不新增设计依赖，除非另行确认。
- 不做营销落地页。
- 不使用大面积无意义渐变球、光斑、装饰背景。
- 不让视觉效果影响可读性和移动端布局。

保留：
- 当前暗色背景方向。
- 当前全局 app shell。
- 已有 public 图片资产。
- 已有 source icons。
- 当前 Tailwind 技术路线。

允许改：
- 卡片样式。
- 页面首屏结构。
- 组件层级。
- 按钮、chip、tab、badge、empty state。
- 封面图使用方式。
- 状态色。
- 字体层级。
- 微交互。

---

## 3. 视觉方向

### 3.1 风格关键词

```text
私人收藏空间
追更手帐
封面优先
轻量二次元
夜间展柜
作品关系记录
```

### 3.2 不要走的方向

| 方向 | 为什么不适合 |
|---|---|
| 纯后台 Dashboard | ACGN 用户会觉得冷 |
| 过度赛博霓虹 | 容易廉价，长期使用累 |
| 过度可爱贴纸 | 对重度用户和成年人不够耐看 |
| 小红书信息流 | 会把产品带偏成社交内容消费 |
| Bangumi 复刻 | 差异化不够 |
| AniList 复刻 | 太偏欧美动画档案感 |

### 3.3 推荐方向

“夜间 ACGN 收藏室”

解释：
- 背景继续保持暗色沉浸。
- 主内容像一排排作品展柜。
- Detail 像作品档案 + 私人手帐。
- Calendar 像追更雷达。
- Circle 像可分享的动态卡片。
- Mine 像 ACGN 身份名片。

---

## 4. 色彩系统

当前问题：深色、蓝灰、白字占比太高，缺少二次元内容应用的情绪点。

### 4.1 保留底色

```css
--bg-0: #07080b;
--bg-1: #0b0d12;
```

### 4.2 新增语义色

```css
--acgn-sakura: #ff7aa8;      /* 喜欢、收藏、感想 */
--acgn-sky: #75d8ff;         /* 追更、更新、继续 */
--acgn-violet: #a78bfa;      /* 作品、身份、Mine */
--acgn-lemon: #fde68a;       /* 评分、亮点 */
--acgn-mint: #7dd3a7;        /* 完成、同步成功 */
--acgn-danger: #fb7185;      /* 删除、失败 */
```

### 4.3 使用规则

| 场景 | 主色 |
|---|---|
| 继续看 / 追更 | sky |
| 收藏 / 喜欢 | sakura |
| 评分 | lemon |
| 身份 / Mine | violet |
| 同步 / 备份成功 | mint |
| 删除 / 错误 | danger |

注意：
- 颜色只做状态和行动，不铺满页面。
- 页面仍以封面图和内容卡片为视觉主体。
- 不做单一蓝紫风格，避免继续像工具后台。

---

## 5. 字体与文字层级

当前问题：标题和正文层级偏工具化，缺少作品应用的情绪。

### 5.1 不新增字体版本

先使用现有字体栈，不新增包。

```css
font-family: "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif;
```

### 5.2 标题规则

| 位置 | 字号 | 风格 |
|---|---|---|
| 页面主标题 | 32-44px | 重、干净、不要负字距 |
| 卡片标题 | 14-18px | 清晰截断 |
| 元信息 | 12-13px | chip 或短句 |
| 按钮 | 13-14px | 不撑爆容器 |

### 5.3 文案语气

从“系统说明”变成“用户正在做的事”。

示例：
- 不写：`内容源配置`
- 写：`从哪里找作品`
- 不写：`axis=future`
- 写：`接下来要更新`
- 不写：`media asset`
- 写：`截图素材`

---

## 6. 组件风格计划

### 6.1 App Shell

目标：保留背景图和暗色 shell，但让导航更像个人空间。

要做：
- 当前 sidebar 保留。
- nav active 状态更明显，使用 sky/sakura 左侧高亮条。
- 移动端底部导航加入当前页 active 状态。
- Sidebar 文案保持“我的记录空间”，不改背景图。

涉及文件：
- `src/components/layout/AppShell.tsx`
- `src/config/nav.ts`
- `src/styles/globals.css`

验收：
- 用户能看出当前在哪个模块。
- 移动端底部导航不遮挡主操作。

### 6.2 卡片 Card

目标：从“暗色容器”变成“作品卡 / 手帐卡 / 素材卡”。

统一规则：
- 作品卡必须 cover-first。
- 没有封面时用模块色占位，不显示浏览器破图。
- 评分用 lemon chip。
- 进度用细进度条 + 数字。
- 状态用短 chip，不使用长标签解释。

涉及组件：
- `src/components/library/LibraryCard.tsx`
- `src/components/discover/DiscoverResultCard.tsx`
- `src/components/detail/*`
- `src/components/calendar/WeekGridCard.tsx`

验收：
- 任一作品列表第一视觉都是封面和标题。
- 破图不会出现。
- 卡片信息不超过 3 层。

### 6.3 Button / Chip / Tab

目标：让操作状态更清楚。

规则：
- 主操作：filled sky 或 sakura。
- 次操作：ghost button。
- 危险操作：danger outline，确认后才执行。
- 筛选 chip：一行横向滚动，active 明显。
- Tab：使用 segmented control，不写成普通文字链接。

涉及文件：
- `src/styles/globals.css`
- `src/components/discover/ScrollableFilterRail.tsx`
- `src/components/calendar/ModuleTab.tsx`
- `src/components/settings/SectionControls.tsx`

验收：
- 用户能区分主操作、次操作、危险操作。
- 移动端 chip 不挤成多行墙。

### 6.4 Empty State

目标：空状态要像产品，不像接口没数据。

规则：
- 每个空状态有三件事：
  - 发生了什么
  - 为什么正常
  - 下一步去哪
- 不使用纯技术错误码作为主文案。
- 可以使用轻量插画式占位，但先不新增图片资产。
- 使用模块首字/封面占位/线性图形即可。

优先页面：
- Dashboard 无记录。
- Calendar 无更新。
- Circle 无动态。
- Album 无素材。
- Library 无作品。
- Discover 无结果。

验收：
- 空状态不只是“暂无数据”。
- 每个空状态至少有一个清楚行动。

### 6.5 Motion

目标：轻量，不喧宾夺主。

规则：
- 卡片 hover 轻微上浮。
- 点击 active scale 0.98。
- 图片 hover scale 1.03。
- loading 使用 skeleton，不用大 spinner。
- 不引入动画库。

验收：
- 交互有反馈。
- 页面不会因为动画显得廉价。

---

## 7. 页面级视觉计划

### 7.1 Dashboard

当前方向已开始调整为“今天继续哪一部？”。

继续优化：
- Hero 区不换背景图，但让最近作品 cover 成为视觉中心。
- 今日更新用追更卡片，突出时间、作品、EP/话数。
- 最近感想做手帐卡片。
- 收藏分区做展柜入口。

验收：
- 首页一眼是 ACGN 记录空间，不是普通数据面板。

### 7.2 Library

目标：收藏展柜。

要做：
- `/library` 每个模块卡片展示 cover collage。
- `/library/[category]` 移动端优先 2 列封面网格。
- 筛选入口折叠，不让 chip 墙压过作品。
- 排行区有数据才展示。

验收：
- 作品封面占页面视觉主体。
- 用户能快速扫到想找的作品。

### 7.3 Discover

目标：找下一部作品。

要做：
- Source selector 视觉降级，结果卡片视觉升级。
- 推荐源和更多源分层。
- Preview 页像“是否收藏这部作品”的判断页，不像源数据 dump。
- 导入按钮成为唯一主操作。

验收：
- 用户先看到作品，不先看到源复杂度。

### 7.4 Detail

目标：作品档案 + 私人手帐。

要做：
- 顶部必须 cover-first，有封面背景或封面侧栏。
- 进度、评分、感想三件事放首屏。
- Moment 卡片像手帐，不像评论列表。
- 截图区域和 Album 关联可见。

验收：
- Detail 是最有 ACGN 味道的页面。

### 7.5 Calendar

目标：追更雷达。

要做：
- Week grid 像番剧更新时间表。
- 今日卡片突出。
- 未读更新有 badge。
- 空状态引导导入追更作品。
- 动画更新、漫画更新有不同颜色和 icon。

验收：
- 用户每天打开 Calendar 有期待感。

### 7.6 Circle

目标：手帐动态和分享卡。

要做：
- Composer 更像写一条 ACGN 动态。
- Post card 更像可分享记录卡。
- 绑定作品时展示作品封面和快照。
- 分享卡预览要优先于公开链接。

验收：
- Circle 不像社交广场，而像个人手帐。

### 7.7 Album

目标：素材展柜。

要做：
- 图片网格更像相册，不像文件列表。
- 系统相册按作品展示封面。
- 自定义相册按用途展示。
- 回收站保持克制，不抢主视觉。

验收：
- 普通用户能看懂素材从哪里来。
- 素材党能继续深度整理。

### 7.8 Mine

目标：ACGN 身份名片。

要做：
- Hero profile 更像公开名片。
- 口味摘要使用标签、雷达、收藏角色/作品组成。
- 明确“公开展示”状态。
- 分享预览更像最终公开页。

验收：
- 用户愿意截图或分享 Mine。

### 7.9 Settings

目标：安静、可控，不像后台。

要做：
- 普通设置和高级设置视觉分层。
- 危险操作收纳。
- 来源管理卡片使用 source icon。
- 云存储状态用账号卡表达。

验收：
- Settings 仍完整，但不吓人。

---

## 8. 设计 Token 落地计划

### Step 1: 全局 token

文件：
- `src/styles/globals.css`

任务：
- 增加 ACGN 语义色。
- 增加 `card-acgn`、`chip-acgn-active`、`badge-rating`、`badge-update`。
- 保留现有背景。

### Step 2: Dashboard 视觉完成

文件：
- `src/components/dashboard/DashboardHome.tsx`

任务：
- 当前日常入口继续 polish。
- 去掉 placeholder cover 的灰色感。
- 强化 “今日更新” 和 “最近感想” 的二次元手帐气质。

### Step 3: Library / Discover 卡片统一

文件：
- `src/components/library/LibraryCard.tsx`
- `src/components/discover/DiscoverResultCard.tsx`

任务：
- 封面优先。
- rating/progress/source badge 统一。
- no-cover 状态统一。

### Step 4: Detail 成为视觉样板

文件：
- `src/app/detail/[module]/[id]/page.tsx`
- `src/components/detail/*`

任务：
- Hero cover。
- Progress/rating/moment 首屏。
- Moment 手帐卡。

### Step 5: Calendar 追更视觉

文件：
- `src/components/calendar/*`
- `src/app/calendar/page.tsx`

任务：
- update badge。
- day columns。
- unread/update 状态。

---

## 9. 验收标准

### 9.1 主观验收

- 第一眼不是后台。
- 第一眼知道是 ACGN 作品记录。
- 页面有封面、有作品、有记录感。
- 空状态不冷。
- 分享页和 Mine 有身份感。

### 9.2 客观验收

- 390px 移动端无文字溢出。
- 主要按钮不少于 44px 点击高度。
- 不出现浏览器破图。
- 不出现纯“暂无数据”空状态。
- Active 状态清楚。
- 不改现有背景图。

### 9.3 验证命令

```bash
npm run typecheck:frontend
npx playwright test tests/e2e/routes.spec.ts --project=chromium
```

视觉抽样：
- `/dashboard`
- `/library`
- `/library/anime`
- `/discover/anime`
- `/detail/anime/[id]`
- `/calendar`
- `/circle`
- `/album`
- `/mine`
- `/settings`

每个页面检查：
- desktop 1365x900
- mobile 390x844

---

## 10. 执行顺序

| 顺序 | 工作 | 原因 |
|---:|---|---|
| 1 | 全局 token | 后面所有组件共用 |
| 2 | Dashboard polish | 首页决定第一印象 |
| 3 | Library / Discover 卡片 | 作品封面是 ACGN 感核心 |
| 4 | Detail hero + moment | 最核心记录页 |
| 5 | Calendar 追更视觉 | 日活入口 |
| 6 | Circle 分享卡 | 增长入口 |
| 7 | Album 素材展柜 | 数据沉淀 |
| 8 | Mine 身份名片 | 传播和归属 |
| 9 | Settings 分层 | 收尾降噪 |

---

## 11. 最终判断

需要改前端风格。

但不是换背景图，也不是贴一层二次元装饰。

应该改的是组件语言：封面优先、追更感、手帐感、身份感、评分和进度的表达方式。这样 Nizigen 才会从“暗色记录工具”变成“二次元用户愿意长期住进去的 ACGN 记录空间”。
