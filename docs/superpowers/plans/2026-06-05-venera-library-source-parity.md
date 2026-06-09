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
  - [x] 已接入 WNACG 远端收藏夹列表、按目录收藏列表、远端添加/移除收藏，以及远端收藏夹创建/删除。
  - [x] 已接入再漫画单收藏夹来源收藏列表，以及远端添加/移除收藏。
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
- [x] 本地目录支持手动重排作品顺序和反转顺序。
  - [x] 已接入目录内反转排序：`新到旧` / `旧到新`。
  - [x] 已接入 `display_order` 数据模型、后端重排 API、目录 `手动` 排序和拖拽/上移/下移 UI。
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
- [x] 历史记录补齐 `page/group/readEpisode/maxPage`，不要只存章节 current。
  - [x] `ProgressRecord` 已持久化 `page/maxPage/chapterGroup/readEpisodesJson/lastProgressAt`。
  - [x] 读者进入与翻页会写入当前章节、页码、总页数和已读章节集合；后端会与既有 `readEpisodes` 去重合并。
  - [x] Detail VM 已暴露 `readingPosition`，旧表单进度写入保持向后兼容。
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
  - [x] 已接入整本下载入口、下载队列、暂停/继续/取消/重试/移到最前、下载管理页和本地漫画列表。
  - [x] 已接入 `ComicPageAsset` / `ComicDownloadTask` 持久化、下载 worker、本地 page store，以及 `/api/v1/comic/image` 本地优先服务分支。
  - [x] 详情页逐章选择下载 UI 已接入：只展示真实 `sourceChapterId` 章节，复用现有 `enqueueDownloadAction`。
  - [ ] 本地下载后的 reader manifest 仍依赖在线来源 manifest，离线纯本地阅读入口未完全闭环。
- [x] 图片收藏：读者内收藏单页图片，并能按作品/章节查看。
  - [x] 已新增 `ComicImageFavorite` 持久化模型、后端 list/add/remove 契约和 owner-scoped service/repository。
  - [x] Reader 顶栏已接入当前页收藏/取消收藏按钮，底部展示本章收藏缩略图。
  - [x] 已新增 `/library/comic/image-favorites/:itemId`，按作品读取并按章节分组展示收藏页。
  - [ ] 本地 Prisma migration deploy 与浏览器真实写入 smoke 待运行栈恢复后补证据；当前 Docker Desktop Linux engine 未启动，OpenCLI Browser Bridge 仍不可用。
- [x] 来源评论、章节评论、点赞、评分、归档下载拆成能力开关，不在 UI 伪装全可用。
  - [x] Settings 来源能力徽标现在只展示 catalog 明确为 `true` 的能力。
  - [x] 漫画来源 catalog 已拆出 `images/comments/chapterComments/ratings/archiveDownload` 能力位；未接通的评论、评分和归档下载不会显示。
  - [x] 已接通图片阅读的 MangaDex / CopyManga / nHentai / Picacg / 包子漫画 / E-Hentai 显示 `图片` 能力；JM 等未接通图片阅读的来源不显示。
- [ ] 来源脚本更新/导入机制另开安全设计；当前先手写受控 adapter。

## 常用漫画源适配清单

| 来源 | Venera 有的能力 | 本项目当前 | 缺口 |
| --- | --- | --- | --- |
| CopyManga | 登录、搜索、分类、发现、来源收藏列表、添加/移除收藏、详情、章节、图片、评论、章节评论 | 搜索、推荐、详情、来源收藏列表、远端添加/移除收藏、章节、图片阅读、整本下载、选章下载 UI、导入进度同步 | 评论/章节评论、分类筛选完整化、来源收藏同步页数 |
| Hot Manga | 登录、搜索、详情、收藏 | 聚合关键词搜索、搜索结果元数据映射、详情预览、章节同步、图片阅读、来源收藏列表、远端添加/移除收藏 | - |
| Komiic | 登录、搜索、详情、收藏 | 聚合关键词搜索、搜索结果元数据映射、详情预览、章节同步、图片阅读、多收藏夹、来源收藏列表、远端添加/移除收藏、远端收藏夹创建/删除 | - |
| MangaDex | 搜索、分类、发现、详情、章节、图片、评论、星级评分 | 搜索、详情、章节、图片阅读 | 评论、星级评分、分类筛选完整化；Venera 未启用账号收藏 |
| YKMH | 搜索、详情、章节、图片 | 聚合关键词搜索、搜索结果作者/最新章节映射、详情预览、章节同步、图片阅读 | - |
| 包子漫画 | 登录、搜索、分类、发现、来源收藏列表、添加/移除收藏、详情、章节、图片 | 搜索、推荐、详情、章节、图片阅读、来源收藏列表、远端添加/移除收藏 | 登录态校验 |
| E-Hentai | webview/cookie 登录、多收藏夹、全部收藏、添加/移除收藏、详情、图片、评论、评分、归档下载 | 搜索、详情预览、单章 gallery 入口、图片阅读、多收藏夹、来源收藏列表、远端添加/移除收藏、预览页添加时选择收藏夹 | 评论、评分、归档下载 |
| nHentai | webview 登录、来源收藏列表、添加/移除收藏、详情、图片、评论 | 搜索、详情直连、单章阅读入口、图片阅读、来源收藏列表、远端添加/移除收藏 | 评论 |
| Picacg | 登录、来源收藏列表、添加/移除收藏、详情、章节、图片、评论 | 搜索、来源收藏列表、远端添加/移除收藏、详情收藏状态、章节、图片阅读 | 评论 |
| JM | 登录、多收藏夹、添加/移除收藏、创建/删除收藏夹、来源收藏列表、详情、章节、图片、评论 | 搜索、详情预览、章节同步、多收藏夹、来源收藏列表、远端添加/移除收藏、预览页添加时选择收藏夹、远端收藏夹创建/删除契约与来源收藏页 UI | 图片阅读、评论 |
| IKMMH | 登录、搜索、详情、收藏 | 聚合关键词搜索、搜索结果卡片映射、详情预览、章节同步、图片阅读、来源收藏列表、远端添加/移除收藏 | 上游防验证 cookie 自动重试仍需真实站点 smoke |
| Hitomi | 搜索、详情 | 聚合关键词搜索、搜索结果卡片映射、详情预览、单章 gallery 入口、图片阅读 | - |
| WNACG | 登录、搜索、详情、收藏 | 聚合关键词搜索、搜索结果卡片映射、详情预览、单章 gallery 入口、图片阅读、多收藏夹、来源收藏列表、远端添加/移除收藏、远端收藏夹创建/删除 | - |
| 再漫画 | 登录、搜索、详情、章节、图片、收藏 | 聚合关键词搜索、搜索结果最新章节与更新时间映射、详情预览、章节同步、图片阅读、来源收藏列表、远端添加/移除收藏 | - |
| 漫画柜 | 登录、搜索、详情、收藏 | 聚合关键词搜索、详情预览、章节同步、图片阅读 | 来源收藏只有列表/添加，Venera 明确不支持取消收藏；暂不开放完整来源收藏 |
| Manwaba | 搜索、详情、章节 | 聚合关键词搜索、详情预览、导入后章节同步、图片阅读 | - |
| jcomic | 搜索、详情、章节、图片 | 聚合关键词搜索、搜索结果卡片映射、详情预览、章节同步、图片阅读 | - |
| 漫画人 | 搜索、详情 | 聚合关键词搜索、搜索结果卡片映射、详情预览、章节同步、图片阅读 | - |
| MXS | 搜索、详情 | 聚合关键词搜索、搜索结果卡片映射、详情预览、章节同步、图片阅读 | - |
| MH1234 | 搜索、详情 | 聚合关键词搜索、搜索结果卡片映射、详情预览、章节同步、图片阅读 | - |
| GoDa | 搜索、详情 | 聚合关键词搜索、搜索结果卡片映射、详情预览、章节同步、图片阅读 | - |
| MH18 | 搜索、详情 | 聚合关键词搜索、搜索结果卡片映射、详情预览、章节同步、图片阅读 | - |
| H-Comic | 搜索、详情 | 聚合关键词搜索、Svelte data 搜索结果映射、详情预览、单章入口、图片阅读 | - |
| 快乐漫画 | 搜索、详情 | 聚合关键词搜索、JSON 搜索结果映射、详情预览、章节同步、图片阅读 | - |
| CCC | 登录、搜索、详情、收藏 | 聚合关键词搜索、JSON 搜索结果映射、详情预览、章节同步、来源收藏列表、远端添加/移除收藏 | 图片阅读需先支持 Venera 的加密图片响应解密 |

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
- [x] 第 8 切片：阅读历史模型补页码/分组/已读章节集合。
  - [x] schema / repository / service / Detail VM / reader action 均已接入 `page/maxPage/chapterGroup/readEpisodes`。
- [ ] 第 9 切片：图片阅读和下载模型。
  - [x] 第 9.1 切片：MangaDex 在线图片阅读，复用现有 reader manifest 与 `/api/v1/comic/image` 代理，不落地完整下载/本地图像子系统。
  - [x] 第 9.2 切片：CopyManga 在线图片阅读，复用现有 reader manifest 与 `/api/v1/comic/image` 代理，并处理设备限制稳定错误。
  - [x] 第 9.3 切片：下载队列与本地漫画基础模型，覆盖整本下载、队列管理、本地 page store、本地图片服务分支、下载管理页和本地漫画列表。
  - [x] 第 9.4a 切片：详情页逐章选择下载 UI，复用现有选章 enqueue 契约。
  - [ ] 第 9.4b 切片：纯本地 reader manifest。
    - [x] 后端 `itemId/chapterId` 本地 manifest 分支已接入，命中本地页时返回本地图片代理 URL，不带 `source/sourceItemId`。
    - [x] 前端本地漫画入口和 reader route 已支持无来源参数读取本地 manifest。
    - [x] Focused backend/frontend tests、backend build、frontend typecheck 已通过。
    - [ ] OpenCLI browser smoke 仍需重启当前 stale 4000 后端后补证据。
  - [x] 第 9.4c 切片：nHentai 详情、单章入口与在线图片阅读。
  - [x] 第 9.4d 切片：Picacg 登录态章节入口与在线图片阅读。
  - [x] 第 9.4e 切片：包子漫画 App 章节页在线图片阅读。
  - [x] 第 9.4f 切片：E-Hentai gallery 单章入口与在线图片阅读。
    - [x] Detail 章节同步和前端 reader 链接白名单已包含 nHentai / Picacg / 包子漫画 / E-Hentai，避免 catalog 显示 `图片` 但详情页不能进入 reader。
  - [x] 第 9.4g 切片：JM 详情预览与章节同步。
    - [x] JM 详情读取 `/album?id=...`，映射标题、作者、简介、封面和标签。
    - [x] JM 章节同步读取同一 album payload 的 `series`；没有 `series` 时保留单本 fallback 章节。
    - [x] JM 图片阅读仍不开放，等待解扰图 pipeline 后再接 reader manifest 和 `图片` 能力位。
  - [x] 第 9.4h 切片：Komiic 详情预览、章节同步与在线图片阅读。
    - [x] Komiic 详情读取 `comicByIds`，映射标题、作者、简介、封面、标签、详情 URL 和章节总数。
    - [x] Komiic 章节同步读取 `chaptersByComicId`，保留 book/chapter 分组、serial、更新时间和原站阅读 URL。
    - [x] Komiic 图片阅读读取 `imagesByChapterId`，通过 `/api/image/:kid` 和章节 referer 进入现有 reader proxy。
  - [x] 第 9.4i 切片：漫画柜章节同步与在线图片阅读。
    - [x] 漫画柜章节同步从详情页真实章节链接读取章节 id、标题和原站阅读 URL。
    - [x] 漫画柜图片阅读解析章节页 `files/path/e/m` manifest，并通过现有 reader proxy 返回原图 URL。
  - [x] 第 9.4j 切片：Hot Manga 章节同步与在线图片阅读。
    - [x] Hot Manga 复用 CopyManga-like 详情 payload 的 embedded groups 读取章节。
    - [x] Hot Manga 复用 CopyManga-like `chapter2` 图片 payload 进入现有 reader proxy。
  - [x] 第 9.4k 切片：Manwaba 在线图片阅读。
    - [x] Manwaba 图片阅读读取 `/comic/image/:chapterId?page=...&page_size=60`，映射 `data.images[].url` 到现有 reader proxy。
    - [x] Manwaba 继续不显示来源收藏能力；审计确认 Venera 源本身没有 `favorites` 契约。
  - [x] 第 9.4l 切片：WNACG 详情、单章入口与在线图片阅读。
    - [x] WNACG 详情读取 Venera 同款 `photos-index-page-1-aid-{id}.html`，映射标题、封面、简介、上传者、标签和页数。
    - [x] WNACG 章节同步使用单章 `gallery` 模型，对应 `photos-gallery-aid-{id}.html`。
    - [x] WNACG 图片阅读从 gallery 页抽取图片 URL，并通过现有 reader proxy 返回。
    - [x] WNACG 来源收藏已在后续切片接通远端收藏夹 list/mutation 契约后开放。
  - [x] 第 9.4m 切片：Hitomi 详情、单章入口与在线图片阅读。
    - [x] Hitomi 详情读取 `galleries/{id}.js`，映射标题、作者/系列/语言标签、封面、详情 URL 和页数。
    - [x] Hitomi 章节同步使用单章 `gallery` 模型，对应同一 gallery id。
    - [x] Hitomi 图片阅读按 Venera 同款 hash path 与 `gg.js` base 规则生成 avif 图片 URL，并通过现有 reader proxy 返回。
  - [x] 第 9.4n 切片：YKMH 详情、章节同步与在线图片阅读。
    - [x] YKMH 搜索结果改用 `/manhua/{slug}/` slug 作为稳定 source item id，并保留数字 id fallback。
    - [x] YKMH 详情读取移动端详情页，映射标题、作者、简介、封面、状态、标签和章节总数。
    - [x] YKMH 章节同步解析移动端章节列表，图片阅读优先读取章节页 `chapterImages` 数组。
  - [x] 第 9.4o 切片：再漫画详情、章节同步与在线图片阅读。
    - [x] 再漫画详情读取 Venera 同款 `comic/detail/{id}?channel=android`，映射标题、作者、状态、标签、更新时间和章节总数。
    - [x] 再漫画章节同步读取 detail payload 的分组章节，保持 Venera 的倒序章节顺序。
    - [x] 再漫画图片阅读读取 `comic/chapter/{comicId}/{chapterId}`，优先使用 `page_url_hd`，再 fallback 到 `page_url`。
    - [x] 再漫画来源收藏已在后续切片接通 list/mutation 契约后开放。
  - [x] 第 9.4p 切片：jcomic 详情、章节同步与在线图片阅读。
    - [x] jcomic 详情读取 Venera 同款 `/eps/{id}`，映射标题、作者、分类、封面、上传时间和页数。
    - [x] jcomic 章节同步解析 `/page/{id}/{ep}` 链接，过滤其它作品链接。
    - [x] jcomic 图片阅读读取页面内 `img.comic-thumb` 图片，并通过现有 reader proxy 返回。
  - [x] 第 9.4q 切片：MH1234 详情、章节同步与在线图片阅读。
    - [x] MH1234 详情读取 Venera 同款 `/comic/{id}.html`，映射标题、作者、分类、封面、简介、更新时间和章节数。
    - [x] MH1234 章节同步解析 `/comic/{comicId}/{chapterNo}.html` 链接，并保存 `{comicId}_{chapterNo}` 稳定章节 id。
    - [x] MH1234 图片阅读解析章节页 `chapterImages` 与 `chapterPath`，通过 `gmh1234.wszwhg.net` 图片域进入现有 reader proxy。
  - [x] 第 9.4r 切片：H-Comic 详情、单章入口与在线图片阅读。
    - [x] H-Comic 搜索和详情改为解析 Venera 同款 SvelteKit `data: [null, ...]` 页面数据，不再把站点页面当裸 JSON API。
    - [x] H-Comic 章节同步使用单章模型，章节 id 保存 `comic_source|media_id|num_pages`。
    - [x] H-Comic 图片阅读按 `https://h-comic.link/api/{source}/{mediaId}/pages/{page}` 生成页面 URL，并通过现有 reader proxy 返回。
  - [x] 第 9.4s 切片：快乐漫画详情、章节同步与在线图片阅读。
    - [x] 快乐漫画详情读取 Venera 同款 `/manga/{code}` 移动端详情页与内嵌 `mip-data` JSON，映射标题、作者、分类、状态、评分、更新时间和章节数。
    - [x] 快乐漫画章节同步读取 `chapterByPage?code=...&order=asc` 分页 API，并保持章节顺序。
    - [x] 快乐漫画图片阅读读取 `reading?code=...&cid=...`，只保留当前章节 `n === 0` 图片，避免混入下一章预加载图。
  - [x] 第 9.4t 切片：漫画人详情、章节同步与在线图片阅读。
    - [x] 漫画人详情读取 Venera 同款详情页，映射标题、封面、作者、状态、标签、简介、更新时间和章节数。
    - [x] 漫画人章节同步读取 `a.chapteritem` 链接，并用原站章节 URL 作为稳定 reader 章节 id。
    - [x] 漫画人图片阅读复刻 Venera 的 packer 解包流程，只抽取解包后的图片 URL，不执行远端脚本。
  - [x] 第 9.4u 切片：MXS 详情、章节同步与在线图片阅读。
    - [x] MXS 详情读取 Venera 同款 `/book/{id}` 页面，映射标题、作者、标签、封面、简介、更新时间和章节数。
    - [x] MXS 章节同步解析 `#detail-list-select` 里的 `/chapter/{epId}` 链接，并保存章节 URL 尾段作为稳定 reader 章节 id。
    - [x] MXS 图片阅读读取 `/chapter/{epId}` 页面中的 `img.lazy[data-original]` 图片，并按当前配置站点域名归一化图片 host 后进入现有 reader proxy。
  - [x] 第 9.4v 切片：GoDa 详情、章节同步与在线图片阅读。
    - [x] GoDa 详情读取 `/manga/{id}` 页面，并从 `#mangachapters[data-mid]` 取得 API manga id。
    - [x] GoDa 章节同步读取 `manga/get?mid=...&mode=all` API，并保存 `{mangaId}@{chapterId}` 稳定 reader 章节 id。
    - [x] GoDa 图片阅读读取 `chapter/getinfo?m=...&c=...` API，并用配置图片域拼接页面 URL 后进入现有 reader proxy。
  - [x] 第 9.4w 切片：MH18 详情、章节同步与在线图片阅读。
    - [x] MH18 详情读取 `/manga/{id}` 页面，并从 `#mangachapters[data-mid]` 取得章节 API manga id。
    - [x] MH18 章节同步读取 `manga/get?mid=...&mode=all` HTML，并保存 `{data-ms}@{data-cs}` 稳定 reader 章节 id。
    - [x] MH18 图片阅读读取 `chapter/getcontent?m=...&c=...` HTML，并解析 `#chapcontent img` 进入现有 reader proxy。
  - [x] 第 9.4x 切片：CCC 详情、章节同步与来源收藏。
    - [x] CCC 详情读取 Venera 同款 `/book/{id}/info` API，映射标题、副标题、简介、封面、作者、分类、标签、更新时间和远端收藏状态。
    - [x] CCC 章节同步读取 `/book/{id}/chapter` API，并保存章节 `id` 作为稳定 reader 章节 id；付费章保持 `[Paid]` 标记，不伪装为可读图片章。
    - [x] CCC 来源收藏列表读取 `/bookcase/collections`，远端添加/移除收藏使用 `/book/{id}/collect` toggle 契约。
    - [x] CCC 继续不显示 `图片` 能力；Venera 的 `/book/chapter/image/{pageId}` 需要 per-page AES-CBC 响应解密，当前 reader proxy 还没有这条转换管线。
  - [x] 第 9.4y 切片：IKMMH 详情、章节、图片阅读与来源收藏。
    - [x] IKMMH 详情读取 Venera 同款 `/book/{id}/` 页面，映射标题、作者、标签、封面、简介、更新时间和章节数。
    - [x] IKMMH 章节同步读取 `/api/comic/zyz/chapterlink?id={id}`，并保存完整章节 URL 作为稳定 reader 章节 id。
    - [x] IKMMH 图片阅读读取章节页 `img.lazy[data-src]`，带章节页 referer 进入现有 reader proxy。
    - [x] IKMMH 来源收藏读取 `/user/bookcase`，远端添加/移除收藏使用 `/api/user/bookcase/add|del`。
  - [x] 第 9.4z 切片：Hot Manga 与 Komiic 来源收藏。
    - [x] Hot Manga 来源收藏读取 `/api/v3/member/collect/comics`，远端添加/移除收藏先读详情 `uuid` 再 POST `/api/v3/member/collect/comic`。
    - [x] Komiic 远端目录读取 `myFolder`，当前条目 membership 读取 `comicInAccountFolders`。
    - [x] Komiic 来源收藏列表读取 `folderComicIds` 后用 `comicByIds` 补条目详情。
    - [x] Komiic 远端添加/移除收藏使用 `addComicToFolder` / `removeComicToFolder`，远端收藏夹创建/删除使用 `createFolder` / `removeFolder`。
    - [x] Catalog 已把 Komiic 标为 `favoriteFolders`，Hot Manga 标为单收藏夹来源；漫画柜继续隐藏来源收藏，直到完整 list/mutation 契约接通。
  - [x] 第 9.4aa 切片：WNACG 来源收藏。
    - [x] WNACG 远端收藏夹读取 `/users-addfav-id-210814.html`，并把远端目录暴露为 `favoriteFolders`。
    - [x] WNACG 来源收藏列表读取 `/users-users_fav-page-{page}-c-{folderId}.html.html`，保留远端 `favoriteId`、页数和已收藏状态。
    - [x] WNACG 远端添加收藏 POST `/users-save_fav-id-{comicId}.html`，body 传 `favc_id={folderId}`。
    - [x] WNACG 远端移除收藏先扫描选中/默认目录拿 `favoriteId`，再 GET `/users-fav_del-id-{favoriteId}.html?ajax=true&_t=...`。
    - [x] WNACG 远端收藏夹创建/删除使用 `/users-favc_save-id.html` 与 `/users-favclass_del-id-{folderId}.html?ajax=true&_t=...`。
    - [x] Catalog 已把 WNACG 标为 `favorites` / `favoriteList` / `favoriteFolders`。
    - [x] 漫画柜继续隐藏来源收藏。
  - [x] 第 9.4ab 切片：再漫画来源收藏。
    - [x] 再漫画来源收藏列表读取 `/comic/sub/list?status=0&page={page}&size={size}`，使用保存的 `Bearer` token。
    - [x] 再漫画远端添加/移除收藏使用 `/comic/sub/add|del?comic_id={id}`，并以 `errno === 0` 作为成功契约。
    - [x] Catalog 已把再漫画标为 `favorites` / `favoriteList`，不显示远端目录控件。
  - [x] 第 9.4ac 切片：漫画柜 / Manwaba 来源收藏边界审计。
    - [x] 漫画柜 Venera 源只支持书架列表和添加收藏，取消收藏明确 unsupported；本项目继续不开放完整来源收藏能力。
    - [x] Manwaba Venera 源没有 `favorites` 契约，计划表不再把来源收藏列为待接缺口。
  - [x] 第 9.5 切片：读者内单页图片收藏与按作品/章节查看。
    - [x] 新增单页收藏后端持久化、owner 校验、upsert 复活和软删除。
    - [x] Reader 当前页可收藏/取消收藏，本章收藏图会在 reader 底部即时展示。
    - [x] 新增本作收藏图页面，按章节分组展示收藏页。
    - [ ] 本地 migration deploy 与浏览器写入 smoke 待 Docker/Browser Bridge 恢复后补证据。
- [x] 第 10 切片：接上 Komiic / 再漫画 / 漫画柜 / YKMH / Manwaba / Hot Manga / Hitomi / WNACG / jcomic / 漫画人 / MH1234 / H-Comic / 快乐漫画 / IKMMH / MXS / GoDa / MH18 / CCC 常用源的聚合关键词搜索。
  - [x] `source=all` 有关键词或筛选时纳入 Komiic、再漫画、漫画柜、YKMH、Manwaba、Hot Manga、Hitomi、WNACG、jcomic、漫画人、MH1234、H-Comic、快乐漫画、IKMMH、MXS、GoDa、MH18 和 CCC；无关键词推荐流不纳入，避免默认发现页变慢或噪声变高。
  - [x] Manwaba 已从 detail-only 推进到章节与图片阅读；仍不显示来源收藏、评分或归档下载能力。
  - [x] 第二批常用源只接入已实现 searcher 的关键词搜索：Hot Manga 使用 CopyManga-like API，Hitomi/WNACG/jcomic/漫画人/MH1234 使用 HTML 卡片解析，H-Comic 使用 Svelte data 解析，快乐漫画使用 JSON 搜索解析。
  - [x] 第三批常用源继续只接搜索聚合：IKMMH/MXS/GoDa/MH18 使用 HTML 卡片解析，CCC 使用 JSON/API 搜索解析；Komga/Kavita/Lanraragi 这类自托管或需要用户实例配置的源不加入全局聚合。
  - [x] Komiic / 再漫画 / 漫画柜 / YKMH / Manwaba / Hot Manga / Hitomi / WNACG / jcomic / 漫画人 / MH1234 / H-Comic / 快乐漫画 / IKMMH / MXS / GoDa / MH18 / CCC 搜索映射都有 focused 后端测试覆盖；漫画柜另有详情预览覆盖，Manwaba 另外覆盖详情和章节同步。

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
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 覆盖 JM 详情预览和 `series`/单本 fallback 章节同步。
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 覆盖 Komiic `comicByIds` 详情预览和 `chaptersByComicId` 章节同步。
- [x] `node backend\tests\unit\comic-chapter-images.mjs` 覆盖 Komiic `imagesByChapterId` 图片清单和 `/api/image/:kid` 代理 URL。
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 覆盖漫画柜章节链接同步和 Hot Manga embedded groups 章节同步。
- [x] `node backend\tests\unit\comic-chapter-images.mjs` 覆盖漫画柜 `files/path/e/m` 图片清单和 Hot Manga CopyManga-like 图片 payload。
- [x] `node backend\tests\unit\comic-chapter-images.mjs` 覆盖 Manwaba 分页章节图片 API。
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 覆盖 WNACG 详情预览和单章 gallery 入口。
- [x] `node backend\tests\unit\comic-chapter-images.mjs` 覆盖 WNACG gallery 页图片 URL 抽取。
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 覆盖 Hitomi 详情预览和单章 gallery 入口。
- [x] `node backend\tests\unit\comic-chapter-images.mjs` 覆盖 Hitomi hash path、`gg.js` base 与图片 URL 生成。
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 覆盖 YKMH 搜索 slug id、详情预览和章节同步。
- [x] `node backend\tests\unit\comic-chapter-images.mjs` 覆盖 YKMH 移动端章节图片数组。
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 覆盖再漫画详情预览和分组章节同步。
- [x] `node backend\tests\unit\comic-chapter-images.mjs` 覆盖再漫画 App 章节图片 payload。
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 覆盖 jcomic 详情预览和章节同步。
- [x] `node backend\tests\unit\comic-chapter-images.mjs` 覆盖 jcomic 页面图片抽取。
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 覆盖 MH1234 详情预览和章节同步。
- [x] `node backend\tests\unit\comic-chapter-images.mjs` 覆盖 MH1234 `chapterImages` + `chapterPath` 图片清单。
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 覆盖 H-Comic 详情预览和单章入口。
- [x] `node backend\tests\unit\comic-chapter-images.mjs` 覆盖 H-Comic page API 图片清单。
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 覆盖快乐漫画详情预览和章节同步。
- [x] `node backend\tests\unit\comic-chapter-images.mjs` 覆盖快乐漫画 reading API 图片清单和下一章图片过滤。
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 覆盖漫画人详情预览和章节同步。
- [x] `node backend\tests\unit\comic-chapter-images.mjs` 覆盖漫画人 packed 章节脚本解包图片清单。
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
- [x] `npm --prefix backend run prisma:generate` 与 `npm --prefix backend run prisma:deploy` 已生成 Prisma Client 并应用 `display_order` migration。
- [x] `npm run test:frontend -- tests/unit/library-read-filter.test.ts tests/unit/library-cloud-import.test.ts` 覆盖 `manual` 排序不重排 API 顺序，以及手动目录顺序保存 action。
- [x] `npm run test:backend:unit` 全量 216 个后端用例通过，含目录手动重排 service 契约。
- [x] `opencli browser nizigen-library-folder-manual extract/state/console` 打开目录 `sort=manual`，确认页面显示 `手动`、`手动顺序 · 28 项`、`保存顺序`、`上移/下移` 与拖动排序控件，console 为 0。
- [x] `node backend\tests\unit\library-source-refresh.mjs` 覆盖收藏批量刷新：只更新来源元数据并保留进度、跳过无来源/无 adapter、失败转用户语言、去重 itemId、非漫画模块跳过。
- [x] `node backend\tests.unit.mjs` 全量 169 个后端用例通过（含新增批量刷新用例）。
- [x] `npm run build:backend`、`npm run typecheck:frontend` 通过。
- [x] `npm run test:frontend -- tests/unit/library-cloud-import.test.ts` 覆盖批量刷新 action 成功文案、跳过/失败计数、来源错误转用户语言，共 17 个用例通过。
- [x] 浏览器冒烟（`opencli browser`，需运行栈+登录态）确认 `/library/comic` 选择态展示「刷新来源信息」批量入口且 console 为 0；`opencli browser nizigen-library-source-refresh-smoke` 打开页面、进入选择态、全选后命中可见按钮，console 为 0。
- [x] `node backend\tests\unit\comic-chapter-images.mjs` 覆盖 MangaDex at-home `data` / `dataSaver` 图片 manifest 与空 manifest 错误。
- [x] `node backend\tests\unit\comic-chapter-manifest.mjs` 复核 reader manifest 仍只返回 `/api/v1/comic/image` 代理 URL。
- [x] `npm run typecheck:frontend` 通过，验证详情页 MangaDex reader 链接白名单类型无误。
- [x] `npm run test:frontend -- tests\unit\comic-reader-preferences.test.ts` 通过，复核 reader 导航链接构建。
- [x] `opencli browser nizigen-mangadex-reader-smoke` 验证 MangaDex 搜索/导入/详情章节导航：`Kimi wa Yotsuba no Clover` 导入后详情显示 `共 96 话`，章节链接进入 `/reader/comic/...source=mangadex...`，reader manifest 返回 53 页 `/api/v1/comic/image` 代理图，首图代理请求 200 且滚动后图片自然尺寸非 0，console 为 0。
- [x] `node backend\tests\unit\detail-comic-progress.mjs` 通过 11 个用例，覆盖 `page/maxPage/chapterGroup/readEpisodes` 持久化、合并和 Detail VM 暴露。
- [x] `node backend\tests\unit\comic-download-queue.mjs` 通过 14 个用例，覆盖整本/选章 enqueue 契约、队列状态转换、恢复、下载页计数、本地漫画列表和删除本地下载。
- [x] `node backend\tests\unit\comic-local-page.mjs` 与 `node backend\tests\unit\comic-page-store.mjs` 通过，覆盖本地 page store 和本地图片服务分支。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts tests/unit/settings-and-share-tasks.test.ts` 通过 26 个用例，覆盖图片阅读能力位、远端目录能力位、Settings 能力徽标与未接通评分/归档不显示。
- [x] `npx playwright test tests/e2e/phase5-settings-forms.spec.ts --project=chromium` 通过，确认 Settings 来源能力徽标的可访问标签已同步 `图片`。
- [x] `opencli browser nizigen-source-capability-badges extract/console` 打开 `/settings?tab=discoverSources`，确认 MangaDex/CopyManga 显示 `图片`，E-Hentai/JM 不显示未接通 `评分`/`归档下载`，console 为 0。
- [x] `npm run test:frontend -- tests/unit/comic-chapter-download-selection.test.ts` 通过 2 个用例，覆盖只对真实来源章节生成下载选项，fallback 章节号不生成选章下载入口。
- [x] `npx playwright test tests/e2e/comic-selected-chapter-download.spec.ts --project=chromium` 通过，验证 Detail 展开选章面板、勾选第 1 话并加入下载队列。
- [x] `opencli browser nizigen-selected-chapter-download extract/console` 验证只有 fallback 章节号的漫画详情不显示选章下载入口，console 为 0。
- [x] `opencli browser nizigen-real-chapter-download extract/console` 验证真实 CopyManga 章节详情显示 `选择章节下载可选 49 章`，章节链接进入 reader，console 为 0。
- [x] `node backend\tests\unit\comic-chapter-manifest.mjs` 通过 9 个用例，覆盖本地 manifest 返回本地图片代理 URL 且不带来源参数。
- [x] `npm run test:frontend -- tests/unit/comic-reader-preferences.test.ts` 通过 13 个用例，覆盖本地 reader URL 与本地章节导航。
- [x] `npm run build:backend` 与 `npm run typecheck:frontend` 通过，验证纯本地 reader manifest 代码编译无回归。
- [ ] `opencli browser nizigen-local-reader-manifest extract/console` 仍待 4000 后端重启后复验；当前运行栈返回旧来源错误页，console 为 0。
- [x] `node backend\tests\unit\comic-chapter-images.mjs` 通过 12 个用例，覆盖 nHentai gallery 图片清单、Picacg 登录态 episode page 图片清单、包子漫画 App 章节页图片清单、E-Hentai gallery 图片页到真图清单。
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 通过 46 个用例，覆盖 nHentai 详情/单章入口、Picacg episode order 章节同步、E-Hentai 单章 gallery 入口。
- [x] `npm run test:backend:unit` 通过 236 个后端用例。
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 通过 50 个用例，覆盖 Komiic 详情预览和章节同步。
- [x] `node backend\tests\unit\comic-chapter-images.mjs` 通过 13 个用例，覆盖 Komiic 图片清单。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` 通过 3 个用例，覆盖 Komiic 图片阅读能力位并继续隐藏 JM 图片能力。
- [x] `npm run build:backend`、`npm run typecheck:frontend`、`npm run test:backend:unit` 通过；后端全量 unit 当前为 251 个用例。
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 通过 52 个用例，覆盖漫画柜和 Hot Manga 章节同步。
- [x] `node backend\tests\unit\comic-chapter-images.mjs` 通过 15 个用例，覆盖漫画柜和 Hot Manga 图片清单。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` 通过 3 个用例，覆盖漫画柜和 Hot Manga 图片阅读能力位。
- [x] `npm run build:backend`、`npm run typecheck:frontend`、`npm run test:backend:unit` 通过；后端全量 unit 当前为 255 个用例。
- [x] `node backend\tests\unit\comic-chapter-images.mjs` 通过 16 个用例，覆盖 Manwaba 图片清单。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` 通过 3 个用例，覆盖 Manwaba 图片阅读能力位且继续隐藏来源收藏。
- [x] `npm run build:backend`、`npm run typecheck:frontend`、`npm run test:backend:unit` 通过；后端全量 unit 当前为 256 个用例。
- [x] `node backend\tests\unit\copy-manga-chapters.mjs` 通过 53 个用例，覆盖 WNACG 详情预览和单章入口。
- [x] `node backend\tests\unit\comic-chapter-images.mjs` 通过 17 个用例，覆盖 WNACG 图片清单。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` 通过 3 个用例，覆盖 WNACG 图片阅读能力位。
- [x] `npm run build:backend`、`npm run typecheck:frontend`、`npm run test:backend:unit` 通过；后端全量 unit 当前为 258 个用例。
- [x] `node backend\tests\unit\baozi-discover-source.mjs` 通过 6 个用例，复核包子漫画详情/章节同步未被图片清单接入破坏。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` 通过，覆盖 nHentai/Picacg/包子漫画/E-Hentai 图片能力位。
- [ ] `opencli browser nizigen-local-reader-manifest extract/console` 仍待 Browser Bridge extension 重新连接后复验；2026-06-09 重试仍返回 extension not connected。

- [x] `node backend\\tests\\unit\\comic-image-favorites.mjs` 通过 4 个用例，覆盖单页收藏 owner 校验、幂等 upsert、按章节读取和软删除。
- [x] `npm run test:frontend -- tests/unit/comic-reader-preferences.test.ts tests/unit/comic-image-favorites.test.ts` 通过 17 个用例，覆盖 reader 收藏 payload 和收藏图按章节分组。
- [x] `npm run build:backend` 与 `npm run typecheck:frontend` 通过。
- [x] `npm run test:backend:unit` 通过 240 个后端用例，含单页图片收藏契约。
- [ ] `npm --prefix backend run prisma:deploy` 当前被本地运行栈阻塞：Prisma 只返回 `Schema engine error`，同时 `docker ps` 显示 Docker Desktop Linux engine 未启动。
- [ ] Reader 单页收藏浏览器写入 smoke 待本地 DB migration 可应用、OpenCLI Browser Bridge 恢复后补证据。
- [x] `node backend\\tests\\unit\\discover-aggregate.mjs` 通过 2 个用例，覆盖 Komiic / 再漫画 / 漫画柜 / YKMH / Manwaba / Hot Manga / Hitomi / WNACG / jcomic / 漫画人 / MXS / MH1234 / GoDa / MH18 / H-Comic / 快乐漫画 / IKMMH / CCC 进入聚合关键词搜索且不进入无关键词推荐源集合。
- [x] `node backend\\tests\\unit\\venera-comic-source-fields.mjs` 通过 9 个用例，覆盖漫画柜搜索、Hot Manga 搜索、Hitomi/WNACG/jcomic/漫画人/MXS/MH1234/GoDa/MH18/IKMMH HTML 卡片搜索、H-Comic Svelte data 搜索、快乐漫画/CCC JSON 搜索，以及 Manwaba 搜索、详情和章节同步字段。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` 通过 3 个用例，覆盖 Manwaba 不暴露图片阅读或来源收藏能力。
- [x] `npm run build:backend`、`npm run typecheck:frontend`、`npm run test:backend:unit` 通过；后端全量 unit 当前为 246 个用例。
- [x] `node backend\\tests\\unit\\copy-manga-chapters.mjs` 通过 58 个用例，覆盖 MH1234 详情预览和章节同步。
- [x] `node backend\\tests\\unit\\comic-chapter-images.mjs` 通过 22 个用例，覆盖 MH1234 章节图片清单。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` 通过 3 个用例，覆盖 MH1234 图片阅读能力位。
- [x] `npm run build:backend`、`node backend\\tests\\unit\\venera-comic-source-fields.mjs`、`node backend\\tests\\unit\\discover-aggregate.mjs`、`npm run typecheck:frontend` 与 `npm run test:backend:unit` 通过；后端全量 unit 当前为 268 个用例。
- [x] `node backend\\tests\\unit\\copy-manga-chapters.mjs` 通过 59 个用例，覆盖 H-Comic 详情预览和单章入口。
- [x] `node backend\\tests\\unit\\comic-chapter-images.mjs` 通过 23 个用例，覆盖 H-Comic 图片清单。
- [x] `node backend\\tests\\unit\\venera-comic-source-fields.mjs` 通过 9 个用例，覆盖 H-Comic Svelte data 搜索映射。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` 通过 3 个用例，覆盖 H-Comic 图片阅读能力位。
- [x] `npm run build:backend`、`node backend\\tests\\unit\\discover-aggregate.mjs`、`npm run typecheck:frontend` 与 `npm run test:backend:unit` 通过；后端全量 unit 当前为 270 个用例。
- [x] `node backend\\tests\\unit\\copy-manga-chapters.mjs` 通过 60 个用例，覆盖快乐漫画详情预览和章节同步。
- [x] `node backend\\tests\\unit\\comic-chapter-images.mjs` 通过 24 个用例，覆盖快乐漫画图片清单。
- [x] `node backend\\tests\\unit\\venera-comic-source-fields.mjs` 通过 9 个用例，覆盖快乐漫画 Venera `data.items` 搜索映射。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` 通过 3 个用例，覆盖快乐漫画图片阅读能力位。
- [x] `npm run build:backend`、`node backend\\tests\\unit\\discover-aggregate.mjs`、`npm run typecheck:frontend` 与 `npm run test:backend:unit` 通过；后端全量 unit 当前为 272 个用例。
- [x] `node backend\\tests\\unit\\copy-manga-chapters.mjs` 通过 61 个用例，覆盖漫画人详情预览和章节同步。
- [x] `node backend\\tests\\unit\\comic-chapter-images.mjs` 通过 25 个用例，覆盖漫画人 packed 章节脚本解包图片清单。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` 通过 3 个用例，覆盖漫画人图片阅读能力位。
- [x] `npm run build:backend`、`node backend\\tests\\unit\\venera-comic-source-fields.mjs`、`node backend\\tests\\unit\\discover-aggregate.mjs`、`npm run typecheck:frontend` 与 `npm run test:backend:unit` 通过；后端全量 unit 当前为 274 个用例。
- [x] `node backend\\tests\\unit\\copy-manga-chapters.mjs` 通过 62 个用例，覆盖 MXS `/book/{id}` 详情预览和章节同步。
- [x] `node backend\\tests\\unit\\comic-chapter-images.mjs` 通过 26 个用例，覆盖 MXS `/chapter/{epId}` lazy 图片清单与图片 host 归一化。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` 通过 3 个用例，覆盖 MXS 图片阅读能力位。
- [x] `node backend\\tests\\unit\\copy-manga-chapters.mjs` 通过 63 个用例，覆盖 GoDa `/manga/{id}` 详情预览和 API 章节同步。
- [x] `node backend\\tests\\unit\\comic-chapter-images.mjs` 通过 27 个用例，覆盖 GoDa `chapter/getinfo` 图片清单。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` 通过 3 个用例，覆盖 GoDa 图片阅读能力位。
- [x] `node backend\\tests\\unit\\copy-manga-chapters.mjs` 通过 64 个用例，覆盖 MH18 `/manga/{id}` 详情预览和 HTML 章节同步。
- [x] `node backend\\tests\\unit\\comic-chapter-images.mjs` 通过 28 个用例，覆盖 MH18 `chapter/getcontent` 图片清单。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` 通过 3 个用例，覆盖 MH18 图片阅读能力位。
- [x] `node backend\\tests\\unit\\copy-manga-chapters.mjs` 通过 67 个用例，覆盖 CCC 详情预览、章节同步、来源收藏列表和远端添加/移除收藏。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` 通过 4 个用例，覆盖 CCC 收藏/章节能力位并继续隐藏图片阅读能力。
- [x] `node backend\\tests\\unit\\venera-comic-source-fields.mjs` 通过 9 个用例，复核 CCC 搜索映射仍接入聚合字段。
- [x] `node backend\\tests\\unit\\discover-aggregate.mjs` 通过 2 个用例，复核 CCC 仍只进入有关键词/筛选的聚合搜索。
- [x] `npm run build:backend`、`npm run typecheck:frontend`、`npm run test:backend:unit` 通过；后端全量 unit 当前为 283 个用例。
- [x] `node backend\\tests\\unit\\copy-manga-chapters.mjs` 通过 69 个用例，覆盖 IKMMH 详情预览、章节同步、来源收藏列表和远端添加/移除收藏。
- [x] `node backend\\tests\\unit\\comic-chapter-images.mjs` 通过 29 个用例，覆盖 IKMMH `img.lazy[data-src]` 图片清单。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` 通过 5 个用例，覆盖 IKMMH 收藏、章节和图片能力位。
- [x] `node backend\\tests\\unit\\venera-comic-source-fields.mjs` 通过 9 个用例，复核 IKMMH 搜索映射仍接入聚合字段。
- [x] `node backend\\tests\\unit\\discover-aggregate.mjs` 通过 2 个用例，复核 IKMMH 仍只进入有关键词/筛选的聚合搜索。
- [x] `npm run build:backend`、`npm run typecheck:frontend`、`npm run test:backend:unit` 通过；后端全量 unit 当前为 286 个用例。
- [x] `node backend\\tests\\unit\\copy-manga-chapters.mjs` 通过 75 个用例，覆盖 Hot Manga 来源收藏列表、远端添加/移除收藏、Komiic 远端目录 membership、按目录收藏列表、远端添加/移除收藏和远端收藏夹创建/删除。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` 通过 6 个用例，覆盖 Komiic `favoriteFolders`、Hot Manga 收藏能力，以及漫画柜继续隐藏来源收藏。
- [x] `node backend\\tests\\unit\\comic-chapter-images.mjs` 通过 29 个用例，复核新增收藏能力未影响已接通 reader 图片源。
- [x] `node backend\\tests\\unit\\venera-comic-source-fields.mjs` 与 `node backend\\tests\\unit\\discover-aggregate.mjs` 通过，复核 Hot Manga/Komiic 搜索与聚合边界未回退。
- [x] `npm run build:backend`、`npm run typecheck:frontend`、`npm run test:backend:unit` 通过；后端全量 unit 当前为 292 个用例。
- [x] `node backend\\tests\\unit\\copy-manga-chapters.mjs` 通过 77 个用例，覆盖 WNACG 远端目录读取、按目录收藏列表、远端添加/移除收藏，以及远端收藏夹创建/删除。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` 通过 6 个用例，覆盖 WNACG `favoriteFolders` 能力位。
- [x] 漫画柜来源收藏继续隐藏。
- [x] `npm run build:backend`、`node backend\\tests\\unit\\comic-chapter-images.mjs`、`node backend\\tests\\unit\\venera-comic-source-fields.mjs`、`node backend\\tests\\unit\\discover-aggregate.mjs`、`npm run typecheck:frontend` 与 `npm run test:backend:unit` 通过；后端全量 unit 当前为 294 个用例。
- [x] `node backend\\tests\\unit\\copy-manga-chapters.mjs` 通过 78 个用例，覆盖再漫画来源收藏列表、远端添加收藏和远端移除收藏。
- [x] `npm run test:frontend -- tests/unit/comic-source-catalog.test.ts` 通过 7 个用例，覆盖再漫画 `favorites` / `favoriteList` 能力位。
- [x] `npm run build:backend`、`node backend\\tests\\unit\\comic-chapter-images.mjs`、`node backend\\tests\\unit\\venera-comic-source-fields.mjs`、`node backend\\tests\\unit\\discover-aggregate.mjs` 与 `npm run typecheck:frontend` 通过。
- [x] `npm run test:backend:unit` 通过 295 个用例。
- [x] 人工审计 `C:\\tmp\\venera-configs\\manhuagui.js` 与 `C:\\tmp\\venera-configs\\manwaba.js`：漫画柜只有 list/add 且 remove unsupported，Manwaba 无 `favorites` 契约。

## 剩余未对齐项状态评估（2026-06-06）

> `169 收藏批量刷新` 已完成并提交（commit `893daa8`）。已完成父项与第 5/7 切片本轮补打勾。以下为其余 `[ ]` 项的真实状态与依赖，避免假打勾。

- **145 本地目录手动拖拽重排**：已完成。`LibraryFolderItem.display_order` migration、后端重排 API、目录 `manual` 排序、前端拖拽/上移/下移/保存 UI 均已接入；已用 focused tests、后端 unit、Prisma deploy 和 `opencli browser` 验证。
- **158 / 第 8 切片 阅读历史模型（page/group/readEpisode/maxPage）**：已完成。阅读器进入与翻页会写入页码、总页数、章节 id；后端持久化 `page/maxPage/chapterGroup/readEpisodesJson/lastProgressAt` 并合并已读章节集合，Detail VM 暴露 `readingPosition`。
- **167 读完后移动收藏 / 清追更标记**：被阻塞。依赖 (a) `displayOrder`（145），(b) per-favorite 追更标记模型（当前“追更”仅为番剧放送表语义，无 `has_new_update`），(c) 阅读结束触发点（无阅读器）。
- **168 历史批量刷新来源信息**：被阻塞。无历史列表页面（历史=进度记录，无独立浏览面）；收藏侧等价能力已由 169 覆盖。
- **170/171 / 第 9 切片 下载 + 本地图片阅读器 + 单页图片收藏**：部分完成。已落地 MangaDex/CopyManga/nHentai/Picacg/包子漫画/E-Hentai/Komiic/漫画柜/Hot Manga/Manwaba/WNACG 在线图片阅读、整本下载、逐章选择下载 UI、下载队列、本地 page store、下载管理页、本地漫画列表和读者内单页图片收藏；仍缺纯本地 reader manifest 的浏览器复验、CBZ 导入/导出，以及 JM 解扰图后的图片阅读。
- **172 来源评论/章节评论/点赞/评分/归档下载 能力开关**：已完成第一层能力拆分。catalog 已声明 `images/comments/chapterComments/ratings/archiveDownload`，Settings 只展示真实接通能力；未接通的评论、评分、归档下载不显示。
- **173 来源脚本更新/导入机制**：计划已明确“另开安全设计”，本轮不实现。
