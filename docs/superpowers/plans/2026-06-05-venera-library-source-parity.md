# Venera 收藏与来源适配对齐清单

日期：2026-06-05

## 范围与假设

- 对照对象：`venera-app/venera` 与 `venera-app/venera-configs` 的收藏、历史、本地漫画、来源脚本接口。
- 本项目术语映射：Venera `Local Favorites` 约等于本项目 `本地记录 + 目录`；Venera `Network Favorites` 约等于本项目 `来源收藏`。
- 只迁移行为、接口形状和验收标准，不复制 GPL 源码文本。
- 本轮先补漫画主路径；动画/小说来源收藏另开独立清单。

## Venera 已有的关键实现形状

### 本地收藏目录

- Venera 用本地 SQLite 的每个收藏夹表存漫画，字段含 `id/name/author/type/tags/cover_path/time/display_order/translated_tags`。
- 目录有独立顺序表 `folder_order`，还有 `folder_sync` 记录“本地目录绑定哪个来源收藏夹”。
- 添加本地收藏时按设置插到开头或末尾；读取后可按设置移动到开头/末尾并清掉追更新标记。
- 支持目录创建、重命名、删除、排序、导入 JSON、导出 JSON、搜索、标签编辑。
- 本地列表支持多选、全选、反选、复制到目录、移动到目录、删除、下载、复制标题、阅读、跳转详情。
- 本地搜索会匹配标题、作者、标签，并做简繁转换。
- 本地目录可筛选阅读状态：全部、未完成、已完成。

### 来源收藏

- `FavoriteData` 是 Venera 的来源收藏契约：
  - `loadComic(page, folder?)` 或 `loadNext(next, folder?)`
  - `loadFolders(comicId?)`
  - `addFolder(name)`
  - `deleteFolder(folderId)`
  - `addOrDelFavorite(comicId, folderId, isAdding, favoriteId?)`
  - `multiFolder`
  - `allFavoritesId`
  - `isOldToNewSort`
  - `singleFolderForSingleComic`
- 来源收藏页区分单收藏夹来源与多收藏夹来源。
- 多收藏夹来源先列远端收藏夹，可进入单个远端收藏夹；可创建/删除远端收藏夹。
- 来源收藏条目可从远端删除。
- 来源收藏夹可“一键转本地”，并能限制同步最近 N 页。
- 已绑定本地目录的来源收藏夹可在本地目录内继续同步新增收藏。
- 同步来源收藏时会跳过本地已存在条目，并按来源排序方向处理插入顺序。

### 作品详情收藏面板

- Venera 详情页收藏面板同时展示：
  - 本地收藏目录：每个目录可添加/移除当前作品，可直接新建目录。
  - 网络收藏：单收藏夹直接 Add/Remove，多收藏夹先加载远端目录并显示已收藏目录。
- `singleFolderForSingleComic` 来源只允许一个远端目录持有同一作品。
- 设置项可决定本地收藏在面板里排在网络收藏前面，操作后是否自动关闭收藏面板。
- 支持 `quickFavorite`：长按或快捷收藏到默认本地目录。

### 历史与进度

- 历史记录存 `ep/page/group/readEpisode/max_page`，支持分组章节。
- 阅读结束写历史；历史可清空、删除、清理“未收藏历史”。
- 历史和收藏条目信息都能批量刷新来源详情，保留当前阅读进度。
- 追更目录通过 `last_update_time/has_new_update/last_check_time` 判断新更新。

### 本地漫画与下载

- Venera 有独立 `LocalComic`，记录本地目录、封面、章节 map、已下载章节、创建时间。
- 支持导入/导出 CBZ，下载整本或选定章节。
- 下载任务可排队、恢复、暂停、移到队首；任务状态持久化。
- 删除本地漫画可同时删除对应收藏和历史。

### 来源脚本能力

- 来源脚本能力包括：账号登录、webview 登录、cookie 登录、Explore 页、Category 页、搜索选项、详情、章节、图片加载、缩略图加载、评论、章节评论、点赞、评论投票、标签点击跳转、标签建议、链接解析、星级评分、归档下载。
- 本项目当前来源契约只有 `search/getBySourceItemId/listChapters/listFavorites`，还没有把这些能力拆成统一后端接口。

## 本项目当前状态

- 本地记录：已有内容库、目录创建、目录删除、批量加入目录、多目录 membership、排序/状态筛选、评分排行。
- 来源收藏：已有来源列表和批量导入到本地目录；此前只有 CopyManga 真正读取来源收藏。
- 导入：已有重复导入恢复、软删除恢复、章节总数同步、CopyManga 来源阅读进度同步。
- 追更：已有漫画更新刷新，复用支持章节 adapter 的已收进漫画。
- 设置：已有 Venera 风格 source catalog、账号登录、webview/cookie 保存、部分会话校验。
- 缺口：网络收藏夹管理、远端添加/移除收藏、远端收藏夹绑定本地目录、阅读器图片加载、评论/评分/下载/历史完整模型。

## 全局差距清单

- [x] 扩展后端来源 adapter 契约：`listFavoriteFolders`、`mutateSourceFavorite`、`createSourceFavoriteFolder`、`deleteSourceFavoriteFolder`。
  - [x] 已接入只读 `listFavoriteFolders` 与 `folderId` 查询。
  - [x] 已接入 nHentai 远端移除收藏。
  - [x] 已接入 CopyManga 远端移除收藏。
  - [x] 已接入包子漫画远端移除收藏。
  - [x] 已接入 Picacg 远端移除收藏。
  - [x] 已接入 E-Hentai 远端移除收藏。
  - [x] 已接入 JM 远端移除收藏。
  - [x] 已接入 nHentai 远端添加收藏。
  - [x] 已接入 CopyManga 远端添加收藏。
  - [x] 已接入包子漫画远端添加收藏。
  - [x] 已接入 Picacg 远端添加收藏，添加前必须读取详情确认当前未收藏。
  - [x] 已接入 E-Hentai 远端添加收藏，预览页默认写入 0 号远端收藏夹。
  - [x] 已接入 JM 远端添加收藏，先 toggle 收藏再移动到默认远端收藏夹。
  - [x] 已接入 JM 远端收藏夹创建/删除的后端契约与前端 API 封装。
  - [x] 已在 JM 来源收藏页接入第一版远端目录创建/删除 UI，来源拉取失败或登录过期时不显示写入控件。
  - [x] 来源收藏页远端目录管理入口改为读取 catalog 能力位，不再硬编码 `source === "jm"`。
  - [x] 已在 E-Hentai/JM 预览页接入添加来源收藏时的远端目录选择；无目录或目录读取失败时回退默认添加。
  - [x] 本地目录绑定来源目录、后续同步与上次同步时间已接入。
- [x] 来源收藏页支持远端收藏夹：列文件夹、进入文件夹、全部收藏入口、远端文件夹创建/删除。
  - [x] 已接入只读远端目录 pill 与按目录进入。
  - [x] 已接入 JM 远端文件夹创建/删除后端契约。
  - [x] 已接入 JM 远端文件夹创建/删除 UI；删除不展示 `0/-1` 特殊入口。
  - [x] Settings 来源卡片已把远端收藏夹能力显示成 `远端目录`，不展示内部 `favoriteFolders` 字段。
  - [x] 已接入添加来源收藏时的 E-Hentai/JM 远端目录选择。
  - [x] 本地目录绑定同步已接入，目录详情页可按最近 N 页执行同步。
- [x] 来源收藏页支持远端移除收藏，不只“保存到本地”。
  - [x] nHentai 卡片已支持从来源收藏移除。
  - [x] CopyManga 卡片已支持从来源收藏移除。
  - [x] 包子漫画卡片已支持从来源收藏移除。
  - [x] Picacg 卡片已支持从来源收藏移除。
  - [x] E-Hentai 卡片已支持从来源收藏移除。
  - [x] JM 卡片已支持从来源收藏移除。
- [x] 本地目录支持绑定来源收藏夹，并提供“同步最近 N 页”。
  - [x] 已在来源收藏批量导入到本地目录时保存绑定配置：来源、远端目录、远端目录名、最近 N 页。
  - [x] 已在本地目录详情页接入“同步来源目录”，按绑定配置拉最近 N 页并导入到当前目录。
  - [x] 已在同步成功后更新 `lastSyncedAt`，并在本地目录详情页展示上次同步时间。
  - [x] 已在同步反馈中展示新增、已存在、失败和来源进度同步计数。
  - [x] 已在同步卡片中展示逐条失败标题和用户语言原因。
  - [x] 已把最近同步历史持久化到目录绑定配置，记录新增、已存在、失败和来源进度同步计数。
- [x] 批量导入来源收藏时记录来源收藏夹绑定信息。
- [x] 后续同步按绑定配置只拉最近 N 页。
- [x] 后续同步反馈展示新增、已存在、失败和来源进度同步计数。
- [x] 后续同步展示逐条失败标题/原因。
- [x] 后续同步历史已持久化，并在目录同步卡片展示最近一次同步摘要。
- [x] 详情页收藏面板同时展示本地目录和网络收藏目录。
  - [x] 第一刀已把本地记录 add/remove 和支持来源的网络收藏 add 入口放进同一个详情页收藏面板。
  - [x] 已展示本地目录加入入口；没有本地目录时显示诚实空态。
  - [x] 已接入本地目录 membership 和单目录移出；移出只删除目录引用，不删除内容库作品。
  - [x] 已接入 E-Hentai/JM 远端目录选择，详情页添加来源收藏时可以选择远端收藏夹。
  - [x] 已接入 quick favorite：优先加入第一个本地目录，没有目录时加入本地记录。
  - [x] 已接入来源详情明确返回的已收藏状态；已在来源收藏时详情面板不再显示添加按钮。
  - [x] 已在来源详情明确返回已收藏时接入详情页远端移除来源收藏；不通过列表第一页或空结果推断收藏状态。
  - [x] 已在详情页远端目录读取中透传当前来源条目 ID；E-Hentai/JM 命中当前条目时会把对应远端目录标为已收藏。
  - [x] 已在详情页对已命中的可操作远端目录显示逐项移出入口，并透传对应 `folderId`。
  - [x] JM 已接入逐目录 add/move：已收藏时只移动远端目录，未收藏时先加入再移动。
  - [x] E-Hentai 已接入逐目录 add/move：详情页已知当前远端目录后，可以移入其它可写远端目录。
- [x] 详情页支持 quick favorite 到默认目录。
- [x] 本地目录支持复制到多个目录，不只有移动到一个目录。
  - [x] 后端目录 membership 测试覆盖同一作品可同时留在多个目录。
  - [x] Library 批量操作 UI 已从 `移动到目录` 改为 `加入目录`，并说明不会从其它目录移除。
- [ ] 本地目录支持手动重排作品顺序和反转顺序。
  - [x] 已接入目录内反转排序：`新到旧` / `旧到新`。
  - [ ] 手动拖拽重排仍待后续 display order 数据模型切片。
- [x] 本地目录支持导入/导出单目录 JSON。
  - [x] 单目录导出包使用 `kind: "library-folder"`，只包含当前目录可见条目和对应进度/评分/感想。
  - [x] 单目录导入只接受当前模块条目，恢复/刷新后加入当前目录，不移除其它目录 membership。
  - [x] 目录页提供 `导出目录`、`选择 JSON`、`导入目录` 控件。
  - [x] 目录计数改为只统计真实可见条目，页面显示数量与导出 JSON 数量一致。
- [x] 本地搜索支持作者/标签/简繁转换。
  - [x] 来源导入会把 source tags 保存进 `metadata.tags`。
  - [x] Library card API/VM 暴露 `subtitle/tags/aliases`，用于标题之外的搜索。
  - [x] 本地内容库主列表和目录页都支持 `q` 搜索，并保留状态/排序/评分筛选参数。
  - [x] 搜索折叠覆盖当前已见漫画标题里的常用简繁差异，例如 `恋爱` 可匹配 `戀愛`。
- [x] 本地记录支持已读/未读过滤，基于真实章节总数和进度。
  - [x] 漫画本地记录新增 `未读完/已读完` 筛选；只在有可信总章节数时判断，未知总数不误归类。
- [ ] 历史记录补齐 `page/group/readEpisode/maxPage`，不要只存章节 current。
- [x] 来源收藏导入时同步来源已读章节进度，并在来源收藏卡片/导入反馈中显示同步情况。
  - [x] 单条来源收藏保存与批量导入都已覆盖来源进度同步。
  - [x] Detail 漫画进度展示复用可信总数规则，不再把泛入口占位或来源已读章节当作总章节数。
  - [x] Detail 现在会把已同步来源进度作为 `来源同步` 摘要显示出来，避免用户看不出进度来自来源账号。
  - [x] Library 本地漫画卡片在缺可信总数时显示 `读到第 N 章`，避免把来源当前进度误读成总章节数。
  - [x] 来源收藏卡片显示 `来源读到：...`，有来源进度的单条保存按钮显示 `保存并同步进度`。
  - [x] 批量导入来源收藏时，目录选择弹窗会预告已选择条目里有几项会同步来源已读进度。
- [x] 来源收藏页和相关导入/同步/移除反馈不再显示原始来源错误码。
- [ ] 读取结束后按设置移动收藏位置或清除追更标记。
- [ ] 历史批量刷新来源信息，保留进度。
- [x] 收藏批量刷新来源信息，更新封面、标题、作者、标签。
  - [x] 后端抽出 per-item 来源刷新助手并新增 `refreshItemsSourceMetadata`：按选中 itemId 拉来源详情更新 title/subtitle/coverUrl/tags，保留 `ProgressRecord` 不动。
  - [x] 后端 `POST :module/items/refresh-source` 契约与 `RefreshLibraryItemsSourceDto`（UUID、最多 100）。
  - [x] 本地记录选择态新增「刷新来源信息」批量入口；无来源/无 adapter 记跳过、拉不到记失败，反馈用用户语言、不展示原始来源错误码。
- [ ] 下载/本地漫画模型：整本下载、选章下载、下载队列、本地图片阅读。
- [ ] 图片收藏：读者内收藏单页图片，并能按作品/章节查看。
- [ ] 来源评论、章节评论、点赞、评分、归档下载拆成能力开关，不在 UI 伪装全可用。
- [ ] 来源脚本更新/导入机制另开安全设计；当前先手写受控 adapter。

## 常用漫画源适配清单

| 来源 | Venera 有的能力 | 本项目当前 | 缺口 |
| --- | --- | --- | --- |
| CopyManga | 登录、搜索、分类、发现、来源收藏列表、添加/移除收藏、详情、章节、图片、评论、章节评论 | 搜索、推荐、详情、来源收藏列表、远端添加/移除收藏、章节、导入进度同步 | 图片阅读、评论/章节评论、分类筛选完整化、来源收藏同步页数 |
| MangaDex | 搜索、分类、发现、详情、章节、图片、评论、星级评分 | 搜索、详情、章节 | 图片阅读、评论、星级评分、分类筛选完整化；Venera 未启用账号收藏 |
| 包子漫画 | 登录、搜索、分类、发现、来源收藏列表、添加/移除收藏、详情、章节、图片 | 搜索、推荐、详情、章节、来源收藏列表、远端添加/移除收藏 | 图片阅读、登录态校验 |
| E-Hentai | webview/cookie 登录、多收藏夹、全部收藏、添加/移除收藏、详情、图片、评论、评分、归档下载 | 搜索、详情预览、多收藏夹、来源收藏列表、远端添加/移除收藏、预览页添加时选择收藏夹 | 图片阅读、评论、评分、归档下载 |
| nHentai | webview 登录、来源收藏列表、添加/移除收藏、详情、图片、评论 | 搜索、来源收藏列表、远端添加/移除收藏 | 详情直连、图片阅读、评论 |
| Picacg | 登录、来源收藏列表、添加/移除收藏、详情、章节、图片、评论 | 搜索、来源收藏列表、远端添加/移除收藏、详情收藏状态 | 章节、图片阅读、评论 |
| JM | 登录、多收藏夹、添加/移除收藏、创建/删除收藏夹、来源收藏列表、详情、章节、图片、评论 | 搜索、多收藏夹、来源收藏列表、远端添加/移除收藏、预览页添加时选择收藏夹、远端收藏夹创建/删除契约与来源收藏页 UI | 详情、章节、图片阅读、评论 |

## 实施顺序

- [x] 第 1 切片：nHentai 来源收藏列表接入现有 Library 来源收藏页。
- [x] 第 2 切片：把后端来源收藏契约扩展为 Venera `FavoriteData` 子集，先只暴露只读文件夹能力。
- [x] 第 3 切片：E-Hentai/JM 多收藏夹只读列表。
  - [x] E-Hentai 只读收藏夹目录与按目录列表。
  - [x] JM 只读收藏夹目录与按目录列表。
- [x] 第 4 切片：包子/Picacg 单收藏夹来源收藏列表。
  - [x] 包子漫画书架只读来源收藏列表。
  - [x] Picacg 单收藏夹来源收藏列表。
- [x] 第 5 切片：来源收藏远端删除与详情页网络收藏状态。
  - [x] nHentai 来源收藏卡片远端移除。
  - [x] CopyManga 来源收藏卡片远端移除。
  - [x] 包子漫画来源收藏卡片远端移除。
  - [x] Picacg 来源收藏卡片远端移除。
  - [x] E-Hentai 来源收藏卡片远端移除。
  - [x] JM 来源收藏卡片远端移除。
  - [x] nHentai 预览页远端添加来源收藏。
  - [x] CopyManga 预览页远端添加来源收藏。
  - [x] 包子漫画预览页远端添加来源收藏。
  - [x] Picacg 预览页远端添加来源收藏，并防止已收藏条目误触 toggle 取消收藏。
  - [x] E-Hentai 预览页远端添加来源收藏，默认写入 0 号远端收藏夹。
  - [x] JM 预览页远端添加来源收藏，默认写入 0 号远端收藏夹。
  - [x] E-Hentai/JM 预览页远端添加来源收藏可选择已读取到的远端目录。
  - [x] 详情页网络收藏状态已接入统一收藏面板：支持明确收藏态、远端目录 membership、移除和可控目录移入。
- [x] 第 6 切片：本地目录绑定来源收藏夹并同步最近 N 页。
  - [x] 第 6.1 切片：本地目录先持久化来源目录绑定和最近 N 页配置。
  - [x] 第 6.2 切片：根据绑定配置执行同步并只拉最近 N 页。
  - [x] 第 6.3 切片：保存最近同步时间并展示新增/已存在/失败明细。
    - [x] 已保存最近同步时间并在目录页展示。
    - [x] 已展示新增/已存在/失败计数。
    - [x] 已展示逐条失败标题/原因。
    - [x] 已持久化最近同步历史，并在目录页展示最近一次同步摘要。
- [x] 第 6a 切片：不做阅读器，先让来源收藏页展示来源阅读进度，并让导入反馈说明已同步进度。
- [x] 第 7 切片：详情页统一收藏面板。
  - [x] 第 7.1 切片：详情页首屏新增收藏面板，本地记录可加入/取消，CopyManga/包子/E-Hentai/JM/nHentai 可从当前详情条目加入来源收藏。
  - [x] 第 7.2a 切片：面板展示本地目录加入入口；当前无目录时展示空态。
  - [x] 第 7.2b 切片：面板展示本地目录 membership，并支持移出具体本地目录。
  - [x] 第 7.3a 切片：面板为 E-Hentai/JM 显示远端目录选择，并把 folderId 透传到来源收藏写入。
  - [x] 第 7.3a.1 切片：面板读取来源详情明确返回的收藏状态，只在确认已收藏时显示 `已在来源收藏`。
  - [x] 第 7.3a.2 切片：面板在确认已收藏时提供来源收藏移除入口，写入时使用当前作品的来源条目 ID。
  - [x] 第 7.3b.1 切片：面板展示已命中的远端目录 membership/status。
  - [x] 第 7.3b.2 切片：面板支持对已命中的远端目录逐项 remove。
  - [x] 第 7.3b.3 切片：JM 面板支持对远端目录逐项 add/move。
  - [x] 第 7.3b.4 切片：E-Hentai 面板支持对远端目录逐项 add/move。
  - [x] 第 7.4 切片：quick favorite 到默认本地目录；没有目录时退回加入本地记录。
- [ ] 第 8 切片：阅读历史模型补页码/分组/已读章节集合。
- [ ] 第 9 切片：图片阅读和下载模型。

## 当前切片验收

- [x] `npm run build:backend`
- [x] `npm run typecheck:frontend`
- [x] `node backend\tests\unit\copy-manga-chapters.mjs`
- [x] `npm run test:frontend -- tests/unit/library-cloud-import.test.ts`
- [x] 浏览器打开 `/library/comic?tab=cloud&source=picacg`，当前 token 过期时明确提示“需要重新登录这个来源账号”，没有 Runtime overlay，控制台 warning/error 为 0。
- [x] 浏览器打开 `/library/comic?tab=cloud&source=ehentai`，未登录时明确提示“需要先登录账号”，没有 Runtime overlay，控制台 warning/error 为 0。
- [x] 浏览器打开 `/library/comic?tab=cloud&source=jm`，当前 cookie 过期时明确提示“需要重新登录这个来源账号”，没有 Runtime overlay，控制台 warning/error 为 0。
- [x] `npm run test:frontend -- tests/unit/discover-no-mock-fallback.test.ts tests/unit/library-cloud-import.test.ts`
- [x] `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` 覆盖单条保存、批量导入、重复导入、来源进度同步和远端目录 action。
- [x] 浏览器打开 `/discover/comic?source=nhentai&q=touhou&pageSize=24`，当前上游真实空态无 Runtime overlay，控制台 warning/error 为 0。
- [x] 浏览器打开 Baozi 预览页确认未支持来源不会误显示“加入来源收藏”，控制台 warning/error 为 0。
- [x] 浏览器打开真实 CopyManga 预览页，确认支持来源显示“加入来源收藏”，没有 Runtime overlay，控制台 warning/error 为 0；未实际点击以避免写入真实来源账号。
- [x] 浏览器打开包子漫画预览页，确认支持来源显示“加入来源收藏”，没有 Runtime overlay，控制台 warning/error 为 0；未实际点击以避免写入真实来源账号。
- [x] 浏览器打开 `/discover/comic?source=picacg&pageSize=24`，当前环境返回诚实空态，没有 Runtime overlay，控制台 warning/error 为 0；未点击任何远端收藏写入按钮。
- [x] 浏览器打开 `/discover/comic?source=ehentai&pageSize=24`，当前环境返回诚实空态，没有 Runtime overlay，控制台 warning/error 为 0；未点击任何远端收藏写入按钮。
- [x] 浏览器打开 `/discover/comic?source=jm&pageSize=24`，当前环境返回诚实空态，没有 Runtime overlay，控制台 warning/error 为 0；未点击任何远端收藏写入按钮。
- [x] `node backend\tests\unit\library-comic-total.mjs` 覆盖同源目录同步时保留 `boundAt` 并更新 `lastSyncedAt`。
- [x] `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` 覆盖同步来源目录后回写可解析的 `lastSyncedAt`。
- [x] `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` 覆盖同步来源目录时新增/已存在/失败/来源进度同步计数。
- [x] `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` 覆盖同步来源目录时逐条失败标题和用户语言原因。
- [x] `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` 覆盖同步来源目录时把同步摘要传给目录绑定持久化接口。
- [x] `node backend\tests\unit\library-comic-total.mjs` 覆盖目录同步历史追加并保留原绑定时间。
- [x] `npm run test:frontend -- tests/unit/detail-source-favorite-panel.test.ts` 覆盖详情页来源收藏写入契约和缺少来源条目信息时不写远端。
- [x] `npm run test:frontend -- tests/unit/detail-source-favorite-panel.test.ts` 覆盖详情页加入本地目录契约。
- [x] `node backend\tests\unit\detail-comic-progress.mjs` 覆盖 Detail 不再显示旧 `0/1` 占位，以及来源已读章节不被当成总章节数。
- [x] `node backend\tests\unit\detail-comic-progress.mjs` 覆盖 Detail VM 暴露已同步来源进度摘要。
- [x] `npm run test:frontend -- tests/unit/library-read-filter.test.ts` 覆盖漫画已读/未读筛选状态只依赖可信 current/total。
  - [x] 同一测试覆盖 Library 卡片未知总数时显示 `读到第 N 章`，有可信总数时才显示 `N/M`。
- [x] `npm run test:frontend -- tests/unit/library-source-progress-summary.test.ts` 覆盖来源收藏进度摘要文案。
  - [x] 同一测试覆盖无效来源进度不会被计入可同步进度。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` 覆盖只有明确支持的漫画来源才显示远端目录管理能力。
- [x] `npm run test:frontend -- tests/unit/library-source-favorite-errors.test.ts tests/unit/library-source-progress-summary.test.ts` 覆盖来源收藏错误码会转成用户语言。
- [x] `npm run test:frontend -- tests/unit/library-cloud-import.test.ts --testNamePattern "single favorite save failures|syncs source reading progress when saving"` 覆盖单条保存失败 toast 不展示来源错误码。
- [x] `npm run test:frontend -- tests/unit/settings-and-share-tasks.test.ts --testNamePattern "settings source badges|Copy Manga login card"` 覆盖 Settings 来源能力徽标显示 `远端目录` 而不是内部字段。
- [x] `node backend\tests\unit\library-folder-membership.mjs` 覆盖详情面板所需的本地目录 membership 和移出目录契约。
- [x] `npm run test:frontend -- tests/unit/detail-source-favorite-panel.test.ts` 覆盖详情页加入/移出本地目录 action。
- [x] `npm run test:frontend -- tests/unit/detail-source-favorite-panel.test.ts` 覆盖详情页来源收藏写入时透传远端目录 id。
- [x] `npm run test:frontend -- tests/unit/detail-source-favorite-panel.test.ts` 覆盖详情页 quick favorite 到默认本地目录，以及无目录时加入本地记录。
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 覆盖 CopyManga 详情明确返回已收藏状态时写入 `meta.sourceFavorite.favorited`。
- [x] `npm run test:frontend -- tests/unit/detail-source-favorite-panel.test.ts` 覆盖详情页从来源收藏移除时使用来源条目 ID。
- [x] `npm run typecheck:frontend` 验证详情面板移除入口类型通过。
- [x] `npm run build:backend` 验证后端契约未被本次前端服务动作改动破坏。
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 覆盖 JM 远端目录读取会标记包含当前漫画的目录。
- [x] `npm run test:frontend -- tests/unit/detail-source-favorite-panel.test.ts` 覆盖详情页从指定来源收藏目录移除时会透传 `folderId`。
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 覆盖 JM 已收藏时 add 只移动目录、不触发 toggle。
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 覆盖 E-Hentai 指定远端目录 add/move 会提交 `favcat=<folderId>`。
- [x] `npm run test:frontend -- tests/unit/discover-no-mock-fallback.test.ts` 复核 Discover 预览页既有远端目录添加契约未回退。
- [x] 只读 API smoke：`/api/v1/library/comic/folders` 与 `/api/v1/library/comic/items/449c4601-0dcc-4158-908c-088ec519d550/folders` 返回 200。
- [x] 浏览器打开 `/detail/comic/449c4601-0dcc-4158-908c-088ec519d550`，确认显示 `收藏面板`、本地记录操作、`加入拷贝漫画收藏`、本地目录 `copy` 和 `移出 · 30 项`；CopyManga 单目录来源不渲染远端目录下拉；同一条目的总进度显示为 `0/99` 而不是旧 `0/1`；未点击真实远端写入或目录移出按钮，控制台 warning/error 为 0。
- [x] `npm run test:frontend -- tests/unit/library-cloud-import.test.ts --testNamePattern "adds selected local library items"` 覆盖本地批量加入目录 action 文案。
- [x] `node backend\tests\unit\library-folder-membership.mjs` 覆盖本地目录多 membership 语义。
- [x] `opencli browser nizigen-library-folder-add-copy extract` 打开 `/library/comic`，进入选择态并打开加入目录弹窗后，确认显示 `加入目录` 和“不会从其它目录移除”，且未提交目录加入写操作。
- [x] `opencli browser nizigen-library-folder-add-copy console` 返回 0 条 console message。
- [x] `npm run test:frontend -- tests/unit/library-read-filter.test.ts` 覆盖本地搜索匹配标题、作者/副标题、标签、别名和简繁折叠。
- [x] `node backend\tests\unit\discover-title-normalization.mjs` 覆盖来源标签在导入规范化时写入 metadata。
- [x] `node backend\tests\unit\library-comic-total.mjs` 覆盖 Library card 暴露 subtitle/tags/aliases。
- [x] `opencli browser nizigen-library-local-search extract/console` 打开 `/library/comic?q=%E6%81%8B%E7%88%B1`，确认简体 `恋爱` 匹配繁体标题且 console 为 0。
- [x] `opencli browser nizigen-library-folder-search extract/state/console` 打开目录搜索页，确认目录内搜索框、清除入口和过滤结果正常且 console 为 0。
- [x] `npm run test:frontend -- tests/unit/library-cloud-import.test.ts --testNamePattern "imports a single folder JSON|adds selected local library items"` 覆盖目录 JSON 导入 action 和多目录加入语义。
- [x] `node backend\tests\unit\library-folder-membership.mjs` 覆盖单目录导出包结构，以及导入后加入目标目录。
- [x] `Invoke-WebRequest http://localhost:3000/library/comic/folder/fa851975-38f7-4049-b816-8b7dc14bcc6f/export` 返回 `library-folder` JSON 下载响应，导出数量为 29。
- [x] `opencli browser nizigen-library-folder-json state/console` 确认目录页显示 `导出目录`、`选择 JSON`、`导入目录`、`29 个本地条目`，console 为 0。
- [x] `npm run test:frontend -- tests/unit/library-read-filter.test.ts --testNamePattern "reverse folder ordering|local library search"` 覆盖目录旧到新反转排序且不 mutation 输入。
- [x] `opencli browser nizigen-library-folder-order state/console` 打开目录 `sort=oldest_updated`，确认页面显示 `新到旧/旧到新/标题/高分`，旧到新第一项为 `碧蓝之海`，console 为 0。
- [x] `node backend\tests\unit\library-source-refresh.mjs` 覆盖收藏批量刷新：只更新来源元数据并保留进度、跳过无来源/无 adapter、失败转用户语言、去重 itemId、非漫画模块跳过。
- [x] `node backend\tests.unit.mjs` 全量 169 个后端用例通过（含新增批量刷新用例）。
- [x] `npm run build:backend`、`npm run typecheck:frontend` 通过。
- [x] `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` 覆盖批量刷新 action 成功文案、跳过/失败计数、来源错误转用户语言，共 17 个用例通过。
- [ ] 浏览器冒烟（`opencli browser`，需运行栈+登录态）确认 `/library/comic` 选择态展示「刷新来源信息」批量入口且 console 为 0；当前在本环境未做实时写入冒烟。

## 剩余未对齐项状态评估（2026-06-06）

> `169 收藏批量刷新` 已完成并提交（commit `893daa8`）。已完成父项与第 5/7 切片本轮补打勾。以下为其余 `[ ]` 项的真实状态与依赖，避免假打勾。

- **145 本地目录手动拖拽重排**：可完成项。折叠/反转排序已做；缺持久化 `displayOrder` 数据模型 + 重排 API + 拖拽 UI。需一次 Prisma 迁移（`LibraryFolderItem.display_order`）+ 打通后端目录取数排序与前端 `filterAndSortCards` 的「手动」分支。后端模型/重排 API 可 TDD 验证，拖拽 UI 需浏览器验证。建议作为下一个独立切片。
- **158 / 第 8 切片 阅读历史模型（page/group/readEpisode/maxPage）**：面向阅读器的脚手架。当前没有阅读器写入这些字段，单独加列属投机存储；价值随第 9 切片阅读器一并体现。建议与阅读器同期落地。
- **167 读完后移动收藏 / 清追更标记**：被阻塞。依赖 (a) `displayOrder`（145），(b) per-favorite 追更标记模型（当前“追更”仅为番剧放送表语义，无 `has_new_update`），(c) 阅读结束触发点（无阅读器）。
- **168 历史批量刷新来源信息**：被阻塞。无历史列表页面（历史=进度记录，无独立浏览面）；收藏侧等价能力已由 169 覆盖。
- **170/171 / 第 9 切片 下载 + 本地图片阅读器 + 单页图片收藏**：大型子系统（下载队列、CBZ、本地图片存储、阅读器 UI、按作品/章节查看），是 158/167/171/172 的真正前置。建议按 vibe-coding 流程单开设计（office-hours → brainstorm → plan → TDD），不宜一次性盲写。
- **172 来源评论/章节评论/点赞/评分/归档下载 能力开关**：当前未被违反——UI 未伪装这些能力入口。能力位应在阅读器/评论功能落地时一并声明，现在加属投机代码。
- **173 来源脚本更新/导入机制**：计划已明确“另开安全设计”，本轮不实现。
