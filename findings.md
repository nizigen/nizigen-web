# 2026-06-09 - ManhuaGui and Manwaba favorite audit findings

1. Manwaba's Venera source does not define a `favorites`/`FavoriteData` contract. The text "收藏" only appears as a ranking/category option, so this app should not keep "Manwaba source favorites" as a pending parity gap.
2. ManhuaGui's Venera source has partial favorites: `/user/book/shelf/{page}` can list the shelf and `user_book_shelf_add` can add, but remove explicitly throws unsupported. Exposing it as full source favorites would make the UI promise a remove path that upstream does not provide.
3. The implementation-driven catalog rule still applies: ManhuaGui remains hidden for source favorites until this app has a safe full mutation contract; Manwaba remains hidden because there is no upstream favorite contract to mirror.

# 2026-06-09 - ZaiManhua source favorite findings

1. ZaiManhua favorites are a single remote subscription shelf, not a multi-folder source: list reads `comic/sub/list?status=0&page={page}&size={size}` and mutations use `comic/sub/add|del?comic_id={id}`.
2. The Venera source requires the saved login token as `authorization: Bearer <token>` for both list and mutation paths; missing token should surface as `LOGIN_REQUIRED`, not as an empty shelf.
3. `errno === 0` is the stable success contract for ZaiManhua favorite writes, so the catalog can now expose `favorites` and `favoriteList` without adding remote folder controls.

# 2026-06-09 - WNACG source favorite findings

1. WNACG is a Venera-style multi-folder favorite source: folders are scraped from `/users-addfav-id-210814.html`, while folder contents come from `/users-users_fav-page-{page}-c-{folderId}.html.html`.
2. WNACG remote removal cannot rely only on the comic aid because the delete endpoint needs a per-favorite row id. The safe contract is to scan the selected/default folder, match the current aid, then call `/users-fav_del-id-{favoriteId}.html?ajax=true`.
3. WNACG can now expose `favorites`, `favoriteList`, and `favoriteFolders`.
4. ManhuaGui remains hidden because its Venera support is not yet a complete safe add/remove contract in this app.

# 2026-06-09 - Hot Manga and Komiic source favorite findings

1. Hot Manga's favorite contract is CopyManga-like but uses `https://api.2024manga.com`: favorite list reads `/api/v3/member/collect/comics`, while add/remove must first read `/api/v3/comic2/{path}` for the `uuid` and then post `comic_id/is_collect/authorization` to `/api/v3/member/collect/comic`.
2. Komiic is the first newly connected Venera-style GraphQL multi-folder source in this slice: folders come from `myFolder`, current-comic membership comes from `comicInAccountFolders`, folder contents come from `folderComicIds` plus `comicByIds`, and mutations are `addComicToFolder`, `removeComicToFolder`, `createFolder`, and `removeFolder`.
3. Source favorite capability flags must stay implementation-driven after this slice: Komiic can expose `favoriteFolders`, Hot Manga can expose single-folder favorites, and ManhuaGui must keep source favorites hidden until both list and mutation contracts are wired.

# 2026-06-09 - IKMMH source parity findings

1. IKMMH uses a mixed Venera contract: the work detail is HTML at `/book/{id}/`, while the chapter list is JSON from `/api/comic/zyz/chapterlink?id={id}`. The stable reader chapter id should be the full chapter URL because image loading reopens that exact page.
2. IKMMH image reading can enter the current reader proxy because chapter pages expose ordinary lazy images via `img.lazy[data-src]` and only need a chapter-page referer header.
3. IKMMH source favorites are a single remote shelf: list reads `/user/bookcase`, add reads the detail title first and posts `articleid/articlename` to `/api/user/bookcase/add`, remove posts `articleid` to `/api/user/bookcase/del`. The upstream validator-cookie retry path still needs a real browser/source smoke when Browser Bridge is available.

# 2026-06-09 - CCC source parity findings

1. CCC's stable Venera API surface is split by concern: `/book/{id}/info` for detail, `/book/{id}/chapter` for chapter identities, `/bookcase/collections` for favorites, and `PUT /book/{id}/collect` for add/remove favorite. These can be connected without adding new UI surfaces.
2. CCC chapter ids should preserve the API chapter `id` because Venera later reuses that id for page loading. Paid chapters should be marked honestly, but this project should not expose image reading until the encrypted page pipeline exists.
3. CCC image reading is not a plain URL manifest. Venera calls `/book/chapter/{epId}` to collect page ids, then `/book/chapter/image/{pageId}` to fetch an encrypted key, then decrypts the image response with AES-CBC. The current reader proxy has no per-page response transform, so CCC must keep `图片` hidden for now.

# 2026-06-09 - MXS reader parity findings

1. MXS detail parity is a simple HTML loop: `/book/{id}` carries the work metadata and `#detail-list-select` carries real `/chapter/{epId}` reader entries, so the app should preserve the chapter URL tail as the stable chapter id instead of inventing numeric order-only ids.
2. MXS chapter pages expose images through lazy `data-original` attributes. The Venera behavior expects image hosts to follow the configured source domain, so the reader manifest should normalize external image origins back to the configured MXS base before handing URLs to the existing proxy.
3. MXS can now expose `图片` because detail, chapter sync, and image manifest paths are implemented and tested. It still should not expose source favorites, comments, ratings, or archive download until separate list/mutation contracts exist.

# 2026-06-09 - GoDa reader parity findings

1. GoDa search currently stores the route tail from `/manga/{slug}` as `sourceItemId`, so detail reopening must reconstruct `/manga/{id}` while still tolerating future ids that preserve a full path or URL.
2. GoDa's real chapter identity is the API `data-mid` plus chapter id. The reader chapter id should keep both pieces as `{mangaId}@{chapterId}` so image loading does not have to scrape detail again.
3. GoDa image URLs are API payload paths, not final page HTML images. The current reader can support them by prefixing the configured image host, but source favorites/comments/ratings/archive must stay hidden until separate contracts are implemented.

# 2026-06-09 - MH18 reader parity findings

1. MH18 shares the detail `data-mid` pattern with GoDa, but its chapter list endpoint returns HTML rather than JSON. The adapter should parse `.chapteritem a[data-ms][data-cs]` instead of forcing the GoDa JSON shape.
2. MH18 reader chapter ids should preserve both `data-ms` and `data-cs` as `{data-ms}@{data-cs}` because image loading only needs those two values for `chapter/getcontent`.
3. MH18 chapter images come from `#chapcontent img` HTML and can enter the current reader proxy directly. This does not imply source favorites, comments, ratings, or archive download support.

# 2026-06-09 - WNACG detail and reader findings

1. WNACG 的 Venera 详情入口是 `photos-index-page-1-aid-{id}.html`，阅读入口是单章 `photos-gallery-aid-{id}.html`；本项目应按单 gallery 章节建模，而不是伪造多章节。
2. WNACG gallery 页可直接抽取图片 URL 进入现有 reader proxy；详情页的页数只用于显示章节标题，不应当成多章列表。
3. WNACG 的 Venera 源还包含多收藏夹收藏能力；后续来源收藏切片已接通 folder list、add/remove 和 folder create/delete 契约后，catalog 才开放对应收藏能力位。

# 2026-06-09 - Manwaba reader image findings

1. Manwaba 的章节阅读图片可以从 `/comic/image/:chapterId?page=...&page_size=60` 读取，正文数据是 `data.images[].url`；这能直接接入现有 reader proxy，不需要 HTML 解码或图片重排。
2. Manwaba 已有详情与章节同步时，补图片能力必须同步更新 Detail reader 白名单；否则章节会继续只记录进度，和 Settings 的 `图片` 能力位不一致。
3. Manwaba 仍不能显示来源收藏能力：当前只确认搜索、详情、章节、图片四条链路，远端收藏 list/mutation 需要单独接入。

# 2026-06-09 - ManhuaGui and Hot Manga reader findings

1. 漫画柜可以先闭环章节与 reader：详情页已有真实 `/comic/:id/:chapter.html` 链接，章节页暴露 `files/path/e/m` 图片 manifest 时可直接组装签名图片 URL；远端收藏仍没有受控 list/mutation，不能标为已接。
2. Hot Manga 当前最安全的推进方式是复用 CopyManga-like API：详情 payload 里的 embedded groups 足够生成章节入口，`chapter2` payload 可复用现有图片 parser；不要在没有验证的情况下复制 CopyManga 的分组分页 fallback。
3. ManhuaGui/Hot Manga 的 `图片` 能力位必须和 Detail reader 白名单一起更新；否则 Settings 会显示可读，但详情页章节仍只会记录进度，形成假能力。

# 2026-06-09 - Komiic detail, chapters, and image findings

1. Komiic 的 Venera 实现以 GraphQL 为主：详情走 `comicByIds`，章节走 `chaptersByComicId`，图片走 `imagesByChapterId`；这比 HTML 解析更稳定，适合直接映射进现有受控 adapter。
2. Komiic 图片路径可以开放 reader proxy：`imagesByChapterId` 返回的 `kid` 可组成 `https://komiic.com/api/image/:kid`，再加章节页 referer 即可读取，不涉及 JM 那种客户端解扰图。
3. Komiic 现在只能标记 `detail/chapters/images`；来源收藏仍缺真实 list/mutation 契约，不能因为 catalog 里有 favorites 元信息就在 UI 声称已接通远端收藏。

# 2026-06-09 - JM detail and chapter metadata findings

1. JM detail and chapter parity can be advanced without touching image reading: `/album?id=...` supplies album metadata and `series`, while `/chapter?id=...` remains blocked by image unscrambling work.
2. A JM album without `series` should not be treated as missing chapters; Venera treats the album itself as the readable unit, so this project should preserve a single fallback chapter for sync/import.
3. JM category tags and explicit source tags should both flow into preview metadata, but Settings must still keep `图片` hidden until the reader proxy can perform the required transform.

# 2026-06-09 - Reader single-page image favorites findings

1. 单页收藏应保存 reader 代理图 URL 和定位信息，而不是源站裸图 URL；这样收藏仍走现有 `/api/v1/comic/image` owner-scoped 代理边界。
2. 收藏单页和下载本地图是两个能力：本切片只做轻量 bookmark/upsert/soft-delete，不把图片复制进 `ComicPageAsset`，避免误导用户以为已离线保存。
3. “按作品/章节查看”最小闭环是 item-level 页面按 `chapterId/chapterNumber` 分组；reader 内只展示当前章节缩略图，保持阅读界面不变成相册管理器。
4. 本地运行验证依赖两件外部状态：PostgreSQL migration 可应用、OpenCLI Browser Bridge 可连。当前 Docker Desktop Linux engine 未启动，不能把 browser write smoke 记为完成。

# 2026-06-09 - Venera source reader parity findings

1. nHentai can be wired as a reader source without inventing a chapter model: the public gallery payload already contains detail fields, page count, media id, and page image types, so a single stable `gallery` chapter entry is the honest UI bridge.
2. Picacg reader parity must stay behind the existing source account token: `eps` supplies episode orders for reader chapter ids, and `order/:order/pages` supplies image pages, but Settings should only show the capability after both adapter paths and tests exist.
3. Source image capability badges must remain implementation-driven. Baozi and E-Hentai can now show `图片` because their manifest paths are implemented and verified; JM still hides `图片` until its manifest/rendering path is complete.
4. JM image parity is not just URL extraction: the Venera source applies image unscrambling for some chapter ids. The current reader proxy cannot perform that transform yet, so JM should stay hidden from `images` even if chapter API URLs can be listed.
5. E-Hentai can use the same one-chapter gallery bridge as nHentai, but its manifest is a two-hop HTML path: gallery page -> `/s/...` image page -> full image URL. Tests should cover both the gallery chapter entry and the full-image page resolution before the Settings `图片` badge is shown.

# 2026-05-22 - Calendar 追番日历数据源与 UI 调研

# 2026-06-05 - Venera 收藏/来源适配 findings

39. 详情页统一收藏面板应先把“本地记录”和“来源收藏”放到同一处，但不能急着假装知道远端已收藏目录；最小安全切片是复用已有来源收藏 mutation，只对幂等或已防 toggle 的来源显示写入入口，Picacg 这类 toggle 来源等能读状态后再开放。
40. 详情页本地目录入口在没有 membership 契约时只能做“加入目录”；补上当前作品目录 membership 和单条目录引用软删除后，才可以显示“已在目录中/移出”，并且移出反馈必须强调作品仍保留在内容库。
41. Detail 与 Library 必须共用漫画总数可信规则；否则 Library 修掉 `0/1` 后，Detail 仍会从 `progress.total=1` 或泛入口章节 cache 把旧占位显示回来。
42. 详情页来源收藏的远端目录选择可以先复用预览页的 folderId mutation；但 E-Hentai 的 `全部收藏(-1)` 是聚合入口，不应出现在可写目录下拉里，远端 membership/status 仍需后续用来源详情或目录反查补齐。
43. 不做阅读器时，来源进度同步也需要可追溯状态；把最近几次同步摘要存进目录 `sourceSync` 比新增日志表更小，但仍能让用户确认“新增/已存在/失败/进度同步”不是一闪而过的 toast。
44. 详情页 quick favorite 不需要先引入完整默认目录设置；当前最小真实实现是使用面板里的第一个本地目录作为默认目标，没有目录时退回本地收藏。这样能补 Venera 面板的一键收藏心智，又不会伪造远端目录状态。
45. 详情页来源收藏状态应只显示“明确已收藏”的正证据：来源详情返回布尔收藏态时可以显示已在来源收藏；读取失败、缺字段或多目录未确认时继续给出普通添加入口，不应用收藏列表第一页或空结果推断未收藏。
46. 详情页来源收藏移除必须同样建立在明确已收藏状态上，并且写入时使用当前作品的 `sourceItemId`，不能把本地内容库 id 传给来源站点；远端目录 membership 未确认前，只做条目级移除，不声称属于哪个远端目录。
47. 远端目录 membership 可以先作为“命中即正证据”接入：E-Hentai/JM 读取目录时带当前 `sourceItemId`，按目录列表查到就标 `containsCurrent`；查不到不能反推未收藏，因为分页和来源排序可能让当前条目不在 bounded 扫描范围内。
48. 详情页远端目录逐项操作要区分 remove 与 add/move：已命中的目录可以透传 `folderId` 做移出；但 JM 的添加当前仍是 toggle 后 move，不能在已收藏状态下直接暴露“加入另一个目录”，否则可能先取消收藏。下一步应先做后端幂等 move，再开放逐目录 add/move。
49. JM 逐目录 add/move 的安全实现是“已收藏则只 move，未收藏才 toggle add 再 move”；详情页可以用已知 membership 暴露 `移入`，但后端仍必须自己复查，不能只信前端按钮状态。
50. E-Hentai 的 `gallerypopups.php?act=addfav` 在 add 时用 `favcat=<folderId>` 表达目标收藏夹；详情页可以在已知当前远端 membership 后暴露 `移入`，但仍应过滤 `-1` 全部收藏聚合入口，不把它当作可写目录。
51. 不做阅读器时也要让用户看见来源进度来源：Detail 的主进度可以继续取本地/来源最大值，但 UI 应额外显示 `来源同步` 摘要，避免用户误以为本地手动记录丢失或被悄悄改写。
52. 漫画本地记录的已读/未读筛选必须只在有可信总章节数时判断；`sourceProgress.current` 可以参与当前进度，但不能单独证明“已读完”或“未读完”，未知总数的条目应留在全部/状态筛选里。
53. Library 卡片也要遵守同一条进度语义：有可信总数才显示 `N/M`；只有来源当前进度时应显示 `读到第 N 章`，否则用户会继续把“已读章节”误读成“总章节数”。
54. 来源收藏页的单条保存按钮应在有 `sourceProgress` 时直接说 `保存并同步进度`，这比只在成功 toast 里提示更符合用户预期，也能解释为什么保存后本地进度会变化。
55. 来源收藏批量导入也需要提前说明来源进度同步数量；否则用户批量保存后本地进度变化只出现在成功提示里，容易被理解成系统私自改了阅读进度。
56. 远端收藏夹管理不能靠页面硬编码某个来源 id；应由 source catalog 暴露明确能力位，页面再结合登录态和来源读取成功状态显示写入控件，避免未来新增来源时漏 UI 或误显示假能力。
57. 来源收藏错误提示要统一在 Library 层收口：页面拉取、单条保存、批量导入、目录同步和远端移除都不能把 `SEARCH_FAILED`、`HTTP_401`、`P2002` 这类实现码原样展示给用户；未知错误也应退回“稍后再试”的用户语言。
58. catalog 新增能力位后，设置页也要同步显示用户语言徽标；`favoriteFolders` 这种内部字段适合显示成 `远端目录`，否则用户会看不出 JM 与普通单收藏夹来源的差异。
59. 本地目录数据模型已经是多目录 membership 时，UI 不能继续写“移动到目录”；批量操作应叫 `加入目录`，并说明不会从其它目录移除，否则用户会误以为 Venera 的复制/多收藏夹语义还没接上。
60. 本地搜索不能只搜主标题；Venera 的本地收藏搜索心智包含作者、标签和简繁转换。本项目最小可信实现是导入时保留来源标签，Library 卡片暴露 subtitle/tags/aliases，并在主列表和目录页共用同一套搜索折叠规则。
61. 单目录 JSON 导入/导出应是目录 portability，不是全库备份的另一个入口：包里只放当前目录可见条目及其进度/评分/感想；导入时先恢复/刷新本地记录，再把这些条目加入目标目录，继续保留多目录 membership。目录计数也必须按真实可见条目统计，不能让 stale folder references 虚高。
62. 本地目录排序可以先补 Venera 的“反转顺序”心智，不必等待完整拖拽重排数据模型；`oldest_updated` 作为只读排序能让用户在目录内从旧到新翻看，同时不改变目录 membership，也不会和未来 display_order 字段冲突。
63. 本地目录手动排序应落在目录引用层而不是作品层：`display_order` 只属于 `LibraryFolderItem`，新加入或恢复的引用追加到当前目录末尾，读取 `sort=manual` 时保留后端顺序，前端搜索/筛选只过滤不再二次排序。这样后续“读完后移到开头/末尾”也能只改目录引用顺序，不影响同一作品在其它目录里的位置。
64. Detail 章节导航不能把来源详情页的泛阅读入口当成真实章节：即使 metadata 里有可信 `chapters.total=23`，如果 `items` 唯一条目是 `開始閱讀/开始阅读/read now`，也应过滤掉章节 item、保留总数，并提示同步真实章节列表。
65. 来源列表里的更新时间不能当作作品简介落库：CopyManga 的 `datetime_updated` 适合保留在 `releaseDate`/更新时间字段，但不应写进 `summary` 或本地 `notes`。Detail 展示层也要过滤纯日期简介，旧污染数据没有真实 summary 时显示诚实空态。
66. Detail 收藏面板里不能同时放“快捷收藏到默认本地目录”和完整“本地目录”入口；两者都是本地整理语义，会让用户误以为和“来源收藏”是同类按钮。可见入口应保留本地记录、来源收藏、本地目录三个层级。
67. CopyManga 章节同步和阅读器是两条链路：Detail 章节卡要保留真实来源 `chapterId` 并跳 `/reader/comic/...`，不能只把章节 sort 当进度按钮。图片清单也要在首个 API base 返回空 pages 时继续试备用域名；前端还必须提供 `/api/v1/comic/image` 桥接，否则 reader 的图片 URL 会打到 Next 3000 的 404。
68. CopyManga reader 图片代理不能每页重新拉一次整章图片列表；竖向阅读里批量 `preload` 会把 39 页放大成大量并发代理请求，容易触发来源设备/账号限制。manifest 与图片代理应短缓存同一份页清单，`code=210` 这类限制响应也要显示为明确来源限制，而不是折叠成“无页面”。
69. 阅读器进入章节本身就是阅读行为，不应只等滚动页码观察器才写进度；打开成功后要立即记录当前章节/readEpisodes，再用滚动继续更新页码。章节底部应提供上一话/下一话，来源限制导致不能加载图片时也要保留明确错误态而不是恢复刷新按钮。
70. Detail 的来源收藏状态不能只依赖来源详情接口的 `is_collect`；CopyManga 详情接口波动或缺字段时，账号收藏列表命中当前 `sourceItemId` 也是正证据。只在命中时标记已收藏，读取失败或未命中仍保持未知，避免把 bounded scan 误当完整未收藏证明。
71. Preview cache 是 Detail 页的隐形输入边界；旧 cache 里的日期 summary 和泛阅读章节入口会绕过 adapter 新解析逻辑再次污染页面。`getPreviewItem` 返回 cache/imported fallback 前必须做同一套简介与章节占位清洗，并保留可信总章节数。
72. CopyManga 详情总数和真实章节 id 要分层处理：当 `totalEpisodes/chapterCount` 可信但 `listChapters` 返回空时，Detail 可以渲染“按章节号记录进度”的 fallback 导航；但这些 fallback 行不能跳 reader，也不能被写进来源章节 cache 伪装成真实章节。
73. 选章下载 UI 也必须遵守真实章节边界：只有带 `sourceChapterId` 且非 synthetic fallback 的章节才能生成下载选项。只有可信总数时，页面保留进度按钮，不显示会必然失败的下载选择。
74. 纯本地 reader manifest 的浏览器验证依赖运行中的后端已经重载：如果 4000 仍是旧代码，无来源参数的 `/reader/comic/:itemId/:chapterId` 会显示旧的“来源页面暂时拉不到”，即使代码和 focused tests 已支持本地 `itemId/chapterId` manifest。遇到这种情况先重启后端再复验，不要把它误判成前端 reader 逻辑回退。

7. 来源收藏目录应先成为后端 adapter 契约，而不是前端为某个站点写特殊 UI；`folderId` 过滤和 `listFavoriteFolders` 能承接 E-Hentai/JM 这类多收藏夹来源，也不影响 nHentai/CopyManga 的单列表路径。
8. E-Hentai 的远端收藏夹只读接入可以复用 `favorites.php`：目录来自页面的 `div.fp` 收藏夹块，具体目录列表通过 `favcat` 查询；账号态必须同时兼容整串 cookie 和独立 cookie 字段。
9. 远端目录读取和远端写操作应分开验收。目录 pill 与按目录导入是安全只读能力；创建/删除远端目录、添加/移除远端收藏需要后续单独做确认、错误恢复和来源差异处理。
10. JM 收藏接口和搜索接口同样使用加密 payload，但收藏需要账号 cookie；目录来自 `/favorite.folder_list`，列表来自 `/favorite?folder_id=...`。本项目应继续把“能搜索 JM”和“能读 JM 账号收藏”分开判断，避免未登录时假空态。
11. 来源收藏页不应把 `LOGIN_REQUIRED`、`HTTP_401` 这类实现码直接暴露给用户；后端负责把过期登录归类，前端负责把已知错误码显示成“需要重新登录”等用户语言。
12. 不做阅读器时，来源阅读进度仍然有价值：来源收藏卡片应先展示 `sourceProgress`，导入时即使章节总数同步失败也要写入当前已读章节，避免用户以为收藏导入丢了进度。
13. CopyManga 浏览历史里的章节标题可能出现 UTF-8/latin1 mojibake；展示层可以做窄修复，原始 metadata 暂不迁移，避免把一次 UI 可读性修复扩成数据清洗任务。
14. 包子漫画的“来源收藏”不是公开推荐列表，而是用户书架 `/user/my_bookshelf`；catalog 应标成需要登录，后端无 cookie 时返回 `LOGIN_REQUIRED`，这样 UI 不会把未登录状态误呈现为可直接读取。
15. Picacg 来源收藏依赖登录 token 和签名请求 `/users/favourite`；token 过期应归类成 `LOGIN_REQUIRED` 并在 UI 显示重新登录，不应把 401/403 或空列表当作真实收藏状态。
16. 来源收藏页是用户操作面板，不应展示 `metadata-search` 这类 source capability 原始字段；卡片副标题应说明能否读取账号收藏、是否需要登录，以及远端目录返回的条目数。
17. nHentai 远端移除收藏可以先作为 mutation 契约第一刀：优先 `DELETE /api/v2/galleries/:id/favorite`，失败时用详情页 `csrf_token` 回退 `/api/gallery/:id/unfavorite`；这不需要接入阅读器，也不应影响本地内容库记录。
18. CopyManga 远端移除收藏不能直接把 `path_word` 传给收藏接口；Venera 逻辑会先读 `/api/v3/comic2/:path_word` 拿 `results.comic.uuid`，再 POST `/api/v3/member/collect/comic` 写 `is_collect=0`。
19. 包子漫画远端移除收藏是单收藏夹 cookie 写操作：`POST /user/operation_v2?op=del_bookmark&comic_id=:slug`。无 cookie 时应继续显示登录要求，不应把未登录状态当作空书架或移除成功。
20. Picacg 收藏添加和移除共用 Venera 的 toggle 接口：`POST /comics/:id/favourite`，用在来源收藏列表里时代表“从远端收藏移除”；请求必须带 token 签名头，401/403 继续归类为重新登录。
21. E-Hentai 远端移除收藏要从 gallery URL 解析 `gid/token`，POST 到 `gallerypopups.php?gid=...&t=...&act=addfav`，body 用 `favcat=favdel&apply=Apply+Changes&update=1`；响应不是 HTML 时不能当作成功。
22. JM 收藏添加和移除同样复用 toggle：移除只需带 cookie 和 JM headers POST `/favorite`，body 为 `aid=:id`；添加到指定目录还要额外调用 `/favorite_folder type=move`，应单独作为远端添加收藏切片。
23. nHentai 是远端添加收藏第一刀的低风险来源：单收藏夹先 POST `/api/v2/galleries/:id/favorite`，失败再读详情页 CSRF 并 POST `/api/gallery/:id/favorite`；预览页只对已支持来源显示“加入来源收藏”，避免把本地“收进记录”和网络收藏混成一个假能力。
24. CopyManga 远端添加收藏和移除可共用同一个 collect helper：先用 `path_word` 读 `/api/v3/comic2/:path_word` 拿 `uuid`，再 POST `/api/v3/member/collect/comic`；添加时 `is_collect=1`，移除时 `is_collect=0`。
25. 包子漫画远端添加收藏和移除是同一组书架操作：添加用 `POST /user/operation_v2?op=set_bookmark&comic_id=:slug&chapter_slot=0`，移除用 `op=del_bookmark`；两者都必须带来源 cookie，未登录不能伪装成功。
26. Picacg 的 `/comics/:id/favourite` 是 toggle，不是幂等 add；预览页必须先读 `/comics/:id` 的 `isFavourite`，只有明确为 `false` 时才显示/执行“加入来源收藏”，明确为 `true` 时只能提示已在来源收藏里。
27. E-Hentai 添加收藏和移除共用 `gallerypopups.php?act=addfav`；添加 body 是 `favcat=<folder>&favnote=&apply=Add+to+Favorites&update=1`。预览页没有远端目录选择时，最小真实实现应默认写入 0 号收藏夹，把目录选择留给后续统一收藏面板。
28. JM 添加收藏需要两步：先 POST `/favorite` 写 `aid=:id` toggle 收藏，再 POST `/favorite_folder` 写 `type=move&folder_id=<folder>&aid=:id`。预览页默认写入 0 号收藏夹，后续统一收藏面板再承接目录选择。
29. JM 远端收藏夹创建/删除可以先作为后端契约接入：创建用 `/favorite_folder type=add&folder_name=...`，删除用 `type=del&folder_id=...`。`0` 号“全部收藏”是特殊入口，不能当作普通远端目录删除。
30. 远端目录管理 UI 需要跟来源收藏读取状态绑定：即使设置里有保存账号，只要当前来源收藏拉取失败或提示重新登录，就不显示创建/删除远端目录按钮；删除列表也不暴露 `0/-1` 这类特殊目录入口。
31. 来源进度同步不能只保护批量导入；来源收藏卡片上的单条“保存到本地”按钮也必须把 `meta.sourceProgress` 写进本地进度，并在成功提示里说明同步到第几章。
32. 添加来源收藏的目录选择不需要先做统一详情收藏面板；E-Hentai/JM 预览页可以先用远端目录 GET 表单把 `folderId` 传给现有 mutation。目录读取失败时应回退默认添加，而不是阻断整个预览页。
33. 从 `全部来源` 聚合页进入预览时，来源收藏写入必须使用条目自己的 `item.source`，不能把聚合来源 `all` 传给远端收藏 mutation。
34. 本地目录绑定来源目录需要先落库，而不是只存在弹窗状态里；最小可靠字段是 `source/sourceFolderId/sourceFolderName/pageLimit/boundAt/lastSyncedAt`。执行同步可以后续读取这个配置，只拉最近 N 页。
35. 本地目录同步来源目录的第一版可以复用来源收藏导入逻辑：按绑定的 `sourceFolderId` 拉最近 N 页、逐条走导入/重复解析/进度同步，再移动到当前本地目录。这样不会引入阅读器，也避免另写一套导入语义。
36. `folder_sync` 的 `boundAt` 和 `lastSyncedAt` 语义必须分开：用户绑定远端目录的时间不应在每次同步时刷新；同步成功后只更新 `lastSyncedAt`，同步失败不更新时间，避免 UI 给出假的“刚同步过”状态。
37. 目录同步反馈不能只说“同步了 N 项”，因为它混淆了新导入、已存在刷新和失败跳过。最小可信反馈应至少拆成新增、已存在、失败和进度同步计数；逐条失败标题可以后续再做，但单条失败不应中断整次目录同步。
38. 逐条同步失败明细应该显示作品标题和用户语言原因，而不是来源/API 错误码。总结果适合放自动消失 toast，失败明细适合留在同步卡片附近，便于用户看清哪些条目需要重新登录或稍后重试。

1. Venera 的收藏能力不是单一“来源列表导入”，而是三层契约：本地收藏目录、网络收藏目录、作品详情收藏面板。本项目目前只有“来源收藏列表保存到本地”和“本地目录移动”，缺网络侧增删和目录绑定。
2. Venera `FavoriteData` 的关键不是 UI 样式，而是 adapter 能力拆分：`loadComic/loadNext/loadFolders/addFolder/deleteFolder/addOrDelFavorite/singleFolderForSingleComic/isOldToNewSort`。本项目后端应先补这些受控接口，再逐源接入。
3. 本地目录和来源目录同步应记录绑定关系与同步页数，不能每次全量扫描所有远端收藏；Venera 用 `folder_sync` 和“最近 N 页”选择降低成本。
4. 阅读历史要保留页码、分组章节和已读章节集合；只保存 `current` 会让“已读/未读过滤、继续阅读、读完后移动收藏位置”都无法精确实现。
5. nHentai 是适合第一刀的来源收藏切片：Venera 该源是单收藏夹，webview/cookie 登录后可先读 `/api/v2/favorites`，失败再读网页 `/favorites`，比 E-Hentai/JM 多收藏夹风险小。
6. 来源收藏页面不应再在前端硬编码 CopyManga；是否能读来源收藏应由 catalog 和 adapter 共同决定，后端返回 `FAVORITES_NOT_IMPLEMENTED/LOGIN_REQUIRED` 时保持诚实反馈。

# 2026-06-05 - CopyManga 章节同步 findings

1. CopyManga 的章节同步应以 app API 的详情 groups 和 group chapters 为主；公开网页里的 `開始閱讀` 只是阅读入口，不是章节列表项。
2. 当章节列表接口为空或被来源限制时，最小可信修复不是伪造章节明细，而是只用来源详情 `chapterCount/totalChapters` 作为总数；收藏浏览历史 `sourceProgress.current` 只能同步当前进度。
3. 旧记录已经写入 `metadata.chapters.total=1` 时，显示层必须识别泛入口占位并忽略它，否则即使后续读取到来源进度，旧进度行也会继续把 Library 卡片拖回 `*/1`。
4. 来源已读进度不能被一次失败同步返回的低总数 clamp 掉；如果用户在来源读到第 106 章，本地导入至少应保存和展示到 106，而不是退成 1。
5. 更正：`sourceProgress.current` 不能作为总章节数下限。它只能说明“读到第几章”，不能说明“总共几章”；没有 `chapterCount/totalChapters` 或真实章节列表时，Library 应显示 `106 章`，而不是 `106/106`。
6. Library 不能只做显示兜底；旧记录缺总数是数据修复问题。正确共性修复是在列表层发现缺可信总数时回读来源详情，把 `chapterCount/totalChapters` 写回 metadata，后续页面和备份都能拿到真实总数。

# 2026-06-05 - 漫画发现常用源 findings

1. 漫画用户的默认来源心智更接近站点入口：拷贝漫画、MangaDex、包子漫画、E-Hentai、nHentai、Picacg、JM 应直接出现在漫画发现页，而不是藏在设置或高级来源里。
2. 当前无关键词推荐可稳定返回真实结果的是拷贝漫画、MangaDex、包子漫画；E-Hentai、nHentai、Picacg、JM 有 adapter 入口但无关键词返回空，应保持诚实空态，不能填假推荐卡。
3. 漫画 `全部来源` 应优先聚合常用漫画站，而不是混入 AniList 这类泛媒体源；这能让默认结果更像漫画发现，而不是媒体数据库浏览。
4. 成人/登录相关来源可以默认可见，但聚合必须继续有单源超时和空结果容忍，否则这些来源的网络或账号状态会影响整个漫画发现页。

# 2026-06-05 - Discover 全部来源聚合 findings

1. `全部来源` 原本不是没有数据；漫画/动画后端能聚合真实结果，但 `Promise.allSettled` 等所有来源结束，耗时超过前端 8s 超时，页面因此显示空态。
2. 聚合页的默认推荐不应等同“所有已配置来源全扫一遍”。更适合用户心智的是挑一组稳定真实来源先返回，再让单来源页承接更细的站点筛选。
3. 漫画当前可稳定作为默认聚合的真实来源是 AniList、MangaDex、包子漫画；Bangumi 有结果但偏慢，适合作为带关键词/筛选时的补充尝试。
4. 动画当前默认聚合适合 AniList 与 RSS 源；HiAnime 等站点慢且无默认结果，放进默认聚合会拖慢整页。
5. 小说已有 Bangumi/VNDB 真实 adapter，因此可以新增 `全部来源`；游戏/周边当前没有同等 catalog 化聚合入口，不能为了“每个模块都有”而伪造 all 结果。

# 2026-06-05 - 漫画追更刷新 findings

1. Venera 可借的是“收藏/历史里的漫画通过来源重新拉详情或章节，再比较最新章节”的产品方式；本项目不应把漫画硬套成动画那种固定周播 recurrence。
2. 本项目已有 `sync-chapters` 和 MangaDex/拷贝漫画/包子漫画章节 adapter，最小真实闭环是复用这些 adapter 刷新已收进漫画，并把最近章节写回 `metadata.chapters` 与 Calendar 可读摘要。
3. Calendar 页面加载时不应自动扫描所有漫画外部源；外部源慢、登录态不稳、漫画库可能很大。正确边界是显式 `刷新漫画更新`，并设置默认批量上限。
4. 如果今天没有更新但本周其他日期有更新，WeekGrid 默认选中今天会让用户误以为漫画追更仍是空的；默认应优先显示有更新的日期，同时保留今天 tab 的 0 状态。

# 2026-06-05 - Discover 流式加载 findings

1. Discover 列表页的首屏外壳不应依赖远端结果数量；`当前可见 N` 会把导航、搜索和来源筛选一起拖进慢请求里，改成当前来源/当前筛选这类本地可计算信息更符合流式加载。
2. Discover 的加载态应表达“这里将出现封面和简介”，而不是表达“系统正在忙”；灰色纯色骨架比 spinner、蓝色 ping 或加载文案更贴近用户心智，也更容易保持去边界化。
3. 预览页可以先给出返回路径和继续发现路径，再异步加载详情主体；这样即使上游详情慢或失败，用户也不会被整页空白困住。
4. Venera 可借的是内容浏览产品的渐进呈现节奏，不应复制其 GPL 代码；本项目用 Next `Suspense` 和本地骨架组件实现同类体验。

# 2026-06-04 - 审计驱动简化 findings

1. 用户这次审计给出的核心方向不是“再补能力”，而是“用户操作越无脑、核心功能越清晰”；后续重构要优先减少页面分叉和低频信息，而不是把每个已接通能力都常驻展示。
2. Detail 快速记录当前形态已经被用户接受：状态、评分、感想在首屏，进度数字记录放在集数/章节导航。后续不应再把首屏改回 `+1/-1/手动输入` 的控制台式操作区。
3. `关联素材` 数据链路仍然有价值，但不适合常驻作品页。作品页应该专注生涯记录：封面、标题、简介、状态、评分、章节/集数记录和私人感想；素材整理继续留给 Album。
4. 个人名片应该吸收相册和朋友圈入口，因为它们是身份外显和素材展示的一部分；但入口只应指向现有真实页面，不应伪造新的公开能力。
5. 登录系统暂时延后是产品决策，不是遗漏。当前阶段只保留生产环境拒绝开发身份头的边界，完整登录/会话等到上线前专项再做。
6. `生涯记录` 不是新的五入口落地页，而是原内容库的用户心智重命名；入口应直达 `/library/anime`，模块切换放在内容库页顶部，发现入口作为当前模块的动作放在页内。
7. 全局导航只应出现审计文档里的四个核心入口：`首页 / 生涯记录 / 追番动态 / 个人名片`。`内容库 / 发现 / 相册 / 朋友圈` 这类能力入口应被具体页面承接，不再作为主导航并列项。
8. 主导航 active 状态也应按用户心智归属，而不是按模块实现名：`/discover/*` 归到 `生涯记录`，`/album`、`/circle` 和公开分享页归到 `个人名片`。
9. Discover 的用户心智应是“给当前生涯记录加作品”，不是独立发现模块。顶部返回应回 `/library/:module`，导入成功后主动作应直接去 Detail 记录。
10. Discover 导入反馈不能暴露 `importedItemId`、`sourceItemId` 或 source id；用户只需要知道“已收进生涯记录”或“已在生涯记录里，信息已刷新”。
11. “去边界化”在 Discover 这类任务页里不等于清掉所有结构，而是减少强外壳、降低指标块权重，并让 active pill 的颜色通过语义变量拆开，避免视觉审计器和人工阅读都误判灰字压色。
12. Detail 下方常驻 `角色介绍` 和 `相关条目` 会把作品页从“我的记录”拉回百科页；这些 enrich 数据可以继续保留在 VM 里，但不应默认压在记录主路径后面。
13. 评分维度扩展应先有纯计算模型和持久化契约，再做两层 UI。只有旧 `score` 字段时，不能做一个看起来能保存剧情/角色/表现分、实际不会落库的假表单。
14. Detail 感想、图片、相册和朋友圈同步的正确层级是“感想表单内部选项”，不是作品页上的并列大模块；这样用户先记录私人感想，再选择是否外放。
15. 当季番剧表接真实来源前，可以先定义纯 view-model 和排序规则；这能稳定后续接入契约，但页面仍应保留诚实空态，不能用 seed/mock 季番列表填满版面。
16. 个人名片里的相册和朋友圈入口应使用用户任务语义：`身份素材`、`公开动态`。模块名可以体现在落点或次级说明里，但不应作为右栏主标签继续暴露内部边界。
17. `/mine/share` 公开页是否可达取决于公开资料开关；测试和 UI 都应接受“未启用则不可访问”的诚实边界，不应为了路由完整性让公开页始终看起来已开放。
18. Settings 需要先服务日常设置任务，再展示高级能力边界。`Pro/AI/报告` 的诚实边界应该在用户完成当前设置任务后作为低频说明出现，不应抢在通用、外观、通知、备份内容前面。
19. 报告能力的正确位置仍是通知/推送节奏说明；Dashboard 不应常驻月报/年报正文，Settings 也不应把报告包装成已经可手动生成的完整能力。
20. 维度评分不能只存在前端状态里；当前最小真实契约是把维度分存进已有 `content_items.metadata.careerScoreDimensions`，继续用 `item_ratings.score` 承载总分，从而不需要新表结构也能读写回 Detail。
21. 当评分维度存在时，总分应来自已填写维度平均；没有维度时继续回落到旧 `score`，这样旧记录、Library 排序、Dashboard 高分摘要都不会因为新模型而断裂。
22. 本轮审计驱动简化重构的完成标准应以 `2026-06-04-audit-driven-simplification-plan.md` 为准；完整登录、完整 AI/OCR、完整图片二进制同步和 Pro 闭环是明确延期 backlog，不应被误判成本轮验收失败。
23. 当季番剧的机器源优先选 bgmlist，因为它已经在后端用于 Bangumi 动画导入后的排期补全，并能稳定映射到 Bangumi subject id；Yuc 与 Hazx 先作为人工核对参考，不能在 UI 里伪造成同等可选的数据源。
24. 当季番剧选择收藏应是追番动态的独立任务页，而不是 Discover 的另一个筛选页；用户路径应是 `追番动态 -> 当季番剧 -> 收进生涯记录`，收藏后复用现有 Detail 与追更表。

---

1. 追番日历的主心智不是“事件列表”，而是“今天/本周该看什么”；UI 应优先展示周几、时间、海报、集数，而不是来源字段或调试型事件名。
2. B 站番剧时间表和巴哈姆特新番时间表的可借点是信息结构：按星期分栏、今天高亮、作品海报/标题/更新时间同卡呈现；不需要复制它们的平台视觉皮肤。
3. AniList 是当前最适合先接通的真实更新源：`nextAiringEpisode` 能直接提供下一集时间和集数，导入收藏时就可以写入 Calendar outbox。
4. Bangumi 在本项目中已通过 subject/episodes enrichment 支撑详情页，但 `episodes.airdate` 更偏已知集数日期，不等同于“用户收藏的下一次更新提醒”；本轮不应把它硬包装成实时追更源。
5. Calendar 当前最大的链路缺口是导入 outbox 原本写“导入发生时间”，这会让日历看起来有数据但语义错误；最小修正是优先消费远端 schedule metadata，没有 schedule 时再退回导入时间。
6. 漫画更新源比动画更不稳定，AniList Manga 通常没有下一集播出语义；漫画 tab 可以保留结构和空状态，但不该承诺每个收藏漫画都能自动排进日历。

## 2026-05-22 - Bangumi 优先的 Calendar 数据源修正

1. 对中文用户来说，Calendar 的第一优先源应是 Bangumi 生态，而不是 AniList；`bgmlist.com` 正好提供了 Bangumi subject id 到放送规则的桥。
2. `https://bgmlist.com/api/v1/bangumi/onair` 可直接返回 `items[]`，每项含 `sites[{site:"bangumi", id}]`、`begin`、`broadcast` 和中文标题；这比直接从 Bangumi episodes 推断“下一次更新”更可靠。
3. `broadcast` 常见格式是 `R/<ISO time>/P7D`，可以用种子时间向后按 7 天滚动，算出下一次更新；平台站点里优先取 `bilibili/gamer/muse/...` 的 broadcast，缺失时再取 item 级 broadcast。
4. `https://api.bgm.tv/calendar` 能提供 Bangumi 官方每日放送页结构，有封面和 weekday，但它是全站放送列表，不能直接解决“我收藏的这部下一次什么时候更新”；更适合作兜底参考，不适合作导入时的精确映射源。
5. `yuc.wiki` 和 `xf.hmacg.cn` 更像人读的新番情报/展示页，当前没有比 bgmlist 更直接的 subject-id 映射；先不接入，避免抓页面或做脆弱解析。
6. 漫画后续应单独调研 RSS/站点源或 Bangumi 章节/单行本更新语义，不能复用动画 weekly broadcast 的模型。

# 2026-05-21 - /mine 参考稿对齐补充

- 用户给出的 `C:/Users/l1234/Downloads/mine-anime-identity-card-v4.html` 已经不是“单组件参考”，而是 `/mine` 整页信息架构参考：
  - Hero 是主舞台，不需要额外再套一个大页头壳
  - 右侧只保留 `Share Card` 与 `Share Settings` 两块高权重区域
  - 中段内容区顺序应保持：结果橱窗 -> 偏好摘要 -> 雷达 -> 身份标签
- 本项目现有 `/mine` 真实能力与参考稿可直接对齐的部分：
  - 头像文件上传 + 预览
  - 昵称 / headline / bio 自动保存
  - 身份标签增删自动保存
  - 角色 / 作品搜索后加入偏好
  - 雷达分值即时调整
  - 右侧公开开关与模块白名单
- 对齐时要保留的项目约束：
  - `/mine` 是 `Circle` 与公开资料的身份上游，文案必须持续强调同步关系
  - `/mine` 不能缩成中间窄列式表单页，要保持和 `/circle` 同级的主内容宽度策略
  - 没有真实后端能力的地方不要伪造完成态，只能做壳和收纳

# 2026-05-21 - /mine 公开页分组方式收口

1. `genre` 在当前 `/mine` 产品心智里已经是噪音字段：它既不像角色/IP 那样有真实结果卡，也会把公开页摘要重新拉回“资料表单字段”视角，因此删掉比继续美化更正确。
2. 公开预览里“测试站点说明”和“测试结果图片”必须绑定到各自测试项下面；如果三种测试的图统一堆到一块，用户会失去“这是哪个测试产出的结果”这一层理解。
3. 角色和作品 IP 也不该再混成一个总图片区：
   - 角色更像“我推带”
   - IP 更像“作品收藏带”
   两者拆开后，公开页的阅读顺序会更自然。
4. 对 `/mine/share` 这类公开页来说，宽度比“卡片数量”更关键；只要容器够宽、横向带足够长，页面就更像成果海报页，而不是后台表单的镜像。
5. 多行文本简介如果还保留原生 textarea 的固定高度和滚动条，再好的版式都会被破坏；这一类 Hero 文本输入要做成自动增高，才能维持海报区的一体感。

# 2026-05-21 - /mine/share 海报化进一步结论

1. “公开页像海报”不等于继续把页面卡片做得更漂亮，而是要把整页当成一张成品画布来组织信息层。
2. 真正的差异点在于：
   - 大标题先立住
   - 测试结果作为第一信息层
   - 角色 / IP 作为第二信息层
   - 浓度和标签退到辅助信息层
   这样它才会和 `/mine` 编辑页形成明显区隔。
3. 如果没有真正的位图模板资产，也不要假装“已经生成了模板图”；更诚实的过渡方式是先用代码把海报结构搭出来，等图像链路可用时再替换成真实底图。
4. 用户对 `/mine` 简介输入的核心诉求不是“视觉更精致”，而是“不要像表单控件”。这意味着边框、容器感、局促宽度都是负资产。

# 2026-05-21 - 参考图海报风格映射结论

1. 这类参考图真正可借的不是“复制同一张粉毛角色图”，而是信息组织方法：
   - 中央角色主视觉
   - 四周分散的小贴片
   - 巨型描边标题
   - 甜系高亮色块
   - 装饰性大字与小组件
2. 对我们这个项目，最安全的适配方式是：
   - 用真实角色/IP 图充当主视觉和收藏带素材
   - 用真实测试结果图充当右上检查区与贴纸组
   - 文字贴片承载 profile / note / palette / meter 等辅助信息
3. “太不美观”的根因不是数据太多，而是之前把所有数据都平权成标准卡片；参考图证明了这类海报需要非常强的主次关系和更装饰性的外框语言。
4. 参考“同人摊位/商品情报单”时要严格区分视觉语言和产品语义：
   - 可以借：白底海报、虚线分隔、编号、黄色信息票、物料式图片陈列、粗标题。
   - 不该借：展会号、价格、单品、goods set、acrylic stand、postcard 等交易/摊位语义。
5. `/mine/share` 的主语必须永远是“用户的公开身份”，不是角色、商品或展会信息；角色图可以当主视觉素材，但身份区标题和首屏叙事必须回到头像、昵称、简介和公开状态。
6. 如果连续给多张参考图，正确做法不是在三张里挑一张抄，而是抽象成混合系统：
   - 第一张提供编辑杂志式留白和错落竖图阵列。
   - 第二张提供斜切选择卡、网格底纹和动态排列。
   - 项目自身提供真实语义：用户头像、昵称、简介、测试结果、角色、作品、兴趣浓度。
7. `/mine/share` 里最多只能有一个 profile 核心，并且必须使用用户头像；角色图只能作为兴趣素材、主视觉氛围或收藏卡，不应出现在 profile 位置，也不应让角色名成为身份区主标题。

# Findings

## Discover Bangumi 排序修正（2026-05-24）

1. Bangumi `/v0/search/subjects` 官方支持 `match / heat / rank / score` 排序；看到 `heat/score` 返回空时，应先检查当前 adapter 走的是不是正确接口，而不是直接把 UI 标成暂未开放。
2. 本项目原先无关键词时走 `/v0/subjects` 浏览接口，`heat/score` 在这条路径上会返回空；正确做法是 `rank` 保持浏览接口，`heat/score` 改走 search 接口。
3. 年份筛选在 search 接口里应使用 `filter.air_date: [">=YYYY-01-01", "<YYYY+1-01-01"]`，不要继续把 browse API 的 `year` 参数原样套过去。
4. Discover 页面出现三张灰色大图，通常是 mock/stub 或 `placehold.co` 泄漏到真实结果页；修正方向应是诚实空态或真实 loading，而不是继续渲染假结果。

## Detail / Circle 三点菜单交互（2026-05-19）关键发现

1. 三点菜单的职责应该只是“选择动作”，不应该再承担第二层编辑容器；一旦点了“编辑”还要进弹窗，用户会觉得多绕一步。
2. 对信息流和感想卡片这类阅读型界面，最自然的模式是：
   - 菜单：轻量贴边展开
   - 编辑：直接在当前卡片原地切换到编辑态
   - 删除：在当前卡片内做轻确认
3. `撤销公开分享` 这类低频兜底动作不该和主动作并列出现在朋友圈动态菜单里；保留底层能力可以，但一级菜单应该只留高频、好理解的动作。
4. “弱化边界”不只是把 border 调浅，还包括去掉整块遮罩弹层、降低菜单自身体积、让菜单更像内容边上的轻浮层而不是独立卡片。
5. 这次 detail 与 circle 的菜单问题本质上是同一个：交互层级太多。统一收成“轻菜单 + 原地编辑”后，两边的手感会明显一致。

## 内容库上传自动同步 / 相册删除入口（2026-05-19）关键发现

1. `DetailMomentComposer` 的本地上传链路在代码上已经是模块无关的统一实现：`anime/comic/novel/game/goods` 都会把 `module + itemId` 一起写入 `createAlbumAsset`，因此真实风险不在“某个模块忘传字段”，而在“缺少跨模块回归证据”。
2. 当前相册详情页的主要缺口不是数据不通，而是单图操作入口完全缺失；用户能看图，但没有像 Google Photos 那样在图片上直接“移到回收站”的轻量动作。
3. `opencli` 很适合确认本地页面结构、按钮文案和落点，但本机会在 `browser upload` 上撞到 bridge 侧 `Identifier 'markerAttr' has already been declared`，所以文件上传类闭环需要有 Playwright 级别的备用验证路径。

## 相册交互习惯（2026-05-19）关键发现

1. 相册类产品里，“删除 / 转移”不应该默认露成逐张按钮；更符合用户习惯的是长按进入选择态，再统一做批量操作。
2. 回收站页面的视觉重点仍然应该是“图片本身”，不是“卡片边框 + 两个操作按钮”；一旦按钮常驻，页面会立刻退化成后台列表而不是相册。
3. 对相册详情页来说，最自然的三段式心智是：
   - 浏览态：纯看图
   - 选择态：轻量勾选覆盖层
   - 操作态：底部统一动作栏
4. 一旦有“清空回收站”这类高频批量任务，选择态里就必须有 `全选 / 取消全选`；否则再好的多选交互都会在最后一步变得反人类。
5. “删除自定义相册”删除的应该是相册容器和它的归档关系，不应该顺手删掉图片资产本身；图片仍应留在总相册/系统相册中。

## 前端用户心智收口（2026-05-13）关键发现

1. 当前项目最大的问题已经不再是“前端还没接后端”，而是很多页面虽然有真实数据和真实写入，但页面语言仍在暴露实现视角、接口视角和调试台心智。
2. `dashboard` 的问题不是缺卡片，而是首页语气错了；它更应该回答“今天继续什么”，而不是表现成产品宣传页。
3. `library` / `discover` / `calendar` / `detail` 各自都有同一种问题：真实功能已经存在，但主标题、筛选项、动作文案仍然按开发者语义命名，导致用户必须先理解实现再理解功能。
4. `create` / `edit` 这类尚未落地完整能力的路径，不应该伪装成“待完成的真页面”；更好的做法是诚实地把用户导回当前真实支持的主路径。
5. `share` 页面的公开心智和后台心智必须彻底分离；哪怕数据结构里天然带 `shareId / generatedAt`，也不该把这些实现字段放在公开页面主视觉里。
6. `settings` 的结构已经比早期版本清楚很多，但只要主要分区名和反馈文案仍然是英文/后台术语，用户就会继续把它理解成控制台而不是“我的偏好中心”。
7. 这轮验证里，`typecheck + unit tests` 已经覆盖了改动安全性，但 `routes.spec.ts` 的失败根因是本地 `3000/4000` 未监听；这说明当前线程里“环境可达性”和“代码回归”必须分开记录，否则很容易误把环境问题当成 UI 回归。
8. `next build` 失败并不总是业务代码问题；在这个仓库里，根 `tsconfig.json` 如果把 `backend/**` 一起纳入，会让 Next build 被 backend 的独立 TS 路径问题拖死。对前端仓库来说，root tsconfig 必须明确收窄到前端范围。
9. 对“用户心智重构”类任务，最有价值的自动化验证不是 API 覆盖本身，而是 `routes.spec.ts + spec-audit.spec.ts` 这种直接面向页面文案、入口和主路径结构的回归组合。

## Phase 1 关键发现

1. 前端当前主流程原先几乎不请求后端 API，主要依赖 mock/in-memory 服务层。
2. 接入后端时需要统一处理：
   - `x-user-id` 请求头
   - `{ data: ... }` 响应包裹结构
   - 错误响应 `{ error: { code, message, traceId } }`
3. 已将 `USE_BACKEND_MAIN_PATH` 改为默认开启；仅在显式配置为 `false` 时关闭，避免误用 mock 为主路径。
4. 当前 `npm run typecheck` 会扫描 `backend` 并因既有配置问题失败，不适合用作本次前端 Phase 1 的单独验收门槛；建议后续拆分前后端 typecheck 命令。

## Phase 2 关键发现

1. `calendar/circle/album/mine/settings/share` 已完成 API-first 接线，但后端返回结构与前端展示模型并不完全一致，必须保留字段归一化与 seed 回退。
2. `share` 页面在 `revoke/reset` 场景需要优先本地状态，否则后端公共投影可能覆盖测试里的即时撤销预期。
3. 在默认开启后端路径的条件下，discover 关键词结果可能与旧 mock 文案不同，E2E 断言应改为语义匹配（例如匹配关键词），而不是绑定固定标题。
4. `settings` 页面已接入 `/health` 与 `/health/metrics` 并展示状态入口，可用于快速判断后端连通性。

## Mine 结果物主页（2026-05-19）关键发现

1. 当用户明确提出 `OshiGrid / ACGTI / Bangumi Master` 这类站点时，`/mine` 的核心心智应立即从“资料设置页”切换成“结果物主页”；继续围绕 profile/favorites/scope 堆卡片，只会放大重复感。
2. 这三类站点分别代表三种不同但互补的展示对象：
   - `OshiGrid`：角色偏好结果图
   - `ACGTI`：人格 / 原型测试结果
   - `Bangumi Master`：挑战成绩 / 成就感结果
   这比单一“外部链接”有更清晰的内容结构。
3. 用 `open-design` 参考时，真正值得借的是：
   - showcase / gallery 的主次关系
   - xhs-card 式的结果卡压缩信息方式
   - bento / hero-card 的展示节奏
   而不是把设计仓库里的完整模板照搬进当前产品。
4. 在现有后端能力下，没有正式的“多结果卡持久化 / 截图上传 / 外部站点结果记录”接口，因此最稳妥的做法是：
   - 先用前端 seed 和真实外链做结构验证
   - 不假装已经有上传和保存
   - 等用户确认 IA 再补正式数据契约
5. 公开设置里如果不把 `external` 纳入白名单控制，公开页就无法合理展示“测试结果橱窗”；这会直接破坏新的页面心智闭环。

## Mine 主页二次重构（2026-05-19）关键发现

1. `/mine` 当前最大问题不是“颜色不对”，而是仍然残留明显的“分区表单页”心智；即使卡片样式够精致，用户仍会把它看成设置页而不是个人主页。
2. 你要求的“顶部头像居中带名字”本质上是在把主页第一屏从“编辑表单入口”切回“身份名片入口”；这一层必须先成立，后面所有标签/偏好/分享卡才会自然。
3. “去边界化”不等于完全去掉容器，而是弱化整页最外层强边框，把视觉重点转移到内容层次、留白和氛围背景上。
4. 参考内容社区与 ACG 个人页时，主页上更常见的是：
   - 标签 chip 直接展示身份
   - 偏好块展示喜欢的角色 / 作品 / 风格
   - 范围或浓度用轻图表表达
   - 而不是把评分控件直接放在个人主页主路径里
5. 当前仓库后端并没有“小游戏网页链接 / 分享卡配置 / 对外作品卡”独立写接口，因此最稳妥的产品化做法是：
   - 先把 `External Showcase` 恢复成明确入口
   - 用真实 URL 展示/打开
   - 不伪造一个看起来能保存、其实不会保存的输入表单
6. 分享卡如果只做成“打开预览”的普通功能卡，和你要的内容社区分享心智是错位的；至少要有：
   - 人物主视觉
   - 标签氛围
   - 明确可公开的名片感
7. 本次最合理的资源组合是：
   - 人物：直接复用项目现有 `public/icon.png`
   - 背景：用 GPT Image 2 生成纯背景图，再在前端叠加人物与文字
   这样既满足“卡片得有人物”，也避免重新生成一个不可控的新角色。

## Phase 3 关键发现

1. 当前页面写操作采用 server component query-action 触发，实际 API 请求由 Next 服务端发起；Playwright 无法通过浏览器侧 `waitForResponse` 直接抓到这些请求。
2. 对于 `detail progress/rating` 这类带 optimistic lock 的接口，若缺少真实 `updatedAt`，可能出现 `409`，因此页面反馈必须明确展示错误码。
3. `discover` 与 `album` 的固定 seed 文案断言在后端模式下不稳定，E2E 应优先断言语义元素（关键词、结构）而不是固定标题。
4. 写入口接入后，最小可验证链路应包含“入口可点击 + 页面反馈可见 + 不破坏既有路由回归”。

## Phase 4 关键发现

1. 在当前架构下（server component + query action），API 请求多由服务端发起，浏览器侧网络拦截并不完整，因此覆盖验证应以“入口 + 反馈 + 路由稳定性”为主证据。
2. optimistic lock 冲突（409）需要专门设计可复现场景，不能依赖随机时间戳误差。
3. 全量 API 声明“已接入”必须配套矩阵化证据（endpoint -> 入口 -> 用例 -> 状态），否则不可审计。
4. `PARTIAL` 项可通过单独的入口覆盖用例分批消化，不需要每次重写主路由回归用例。

## Phase 5.1 关键发现

1. Next.js `use server` 文件只能导出 async 函数，不能导出普通对象常量；初版表单状态常量需要放到 client 组件中。
2. `useActionState + useFormStatus` 可以在不引入额外依赖的前提下实现提交中禁用态和就地反馈，适合从 query-action 向真实表单过渡。
3. Settings 的 section-patch 是“整段覆盖”语义，表单 action 需要先读取当前 payload 再做最小合并，避免误覆盖其他字段。
4. Detail 当前仍使用“当前时间戳”作为 optimistic lock 的 expectedUpdatedAt，存在高概率冲突；后续应引入真实 `updatedAt` 字段并随详情读取返回。
5. Album 的资产级写入口较多（trash/restore/purge/ref/verify/refs），表单化后更适合继续做聚合结果视图，否则页面会出现过多离散反馈文本。

## Phase 6 AniList 关键发现

1. AniList 在本项目规格里只对应 `anime` 与 `comic` 两类 metadata source，不应扩写到 `novel/game/goods`。
2. 只在前端禁用 mock 回退是不够的；后端 `discover.service` 也会在 adapter 失败时回退到 `contentItem`，同样会制造“像是真的”假象。
3. 现有 Discover 导入覆盖曾依赖 stub 生成的固定 `sourceItemId`；一旦改成真实源，自动化必须改成“先搜索、再点击导入”的路径。
4. AniList 实际可稳定提供：
   - `anime` 搜索结果（例如 `鬼人` -> `anilist-143598`）
   - `comic` 搜索结果（例如 `鬼` -> `anilist-43204`）
   推荐态与导入入库仍需要继续做 MCP/DB 证据闭环。

## Discover 预览页 关键发现

1. `discover` 与 `library` 是两条不同用户流：前者是“浏览/筛选/预览外部源”，后者是“已入库条目管理”，不能共用同一详情界面。
2. 对 discover 来说，正确动作是“卡片 -> 独立预览页 -> 收藏（必要时先导入）”，而不是“卡片 -> 直接进入 library detail”。
3. 当前无需先扩一个新的远端详情 API；基于现有 discover 列表数据就足够搭建预览页，相关作品也可先使用同源推荐集合。
4. 预览页收藏成功后必须留在预览页内反馈状态，否则会把用户心智重新拉回 library 管理页。

## Discover 模块/分类边界 关键发现

1. `discover` 顶部模块导航只能表达 IA 模块边界，不能被替换成 `日漫/国漫/剧场/特摄` 这种内容分类，否则会把“模块”和“筛选”混成一层。
2. 正确做法是：
   - 第一层：模块导航（动画/漫画/小说/游戏/周边）
   - 第二层：来源切换（bangumi/anilist/...）
   - 第三层：来源内部筛选（tag/sort 等）
3. 按当前 Bangumi 接入链路，最稳妥可直接落地的真实筛选维度是 `tag` 与 `sort`；像“地区/频道”这类如果后端契约和来源字段没真支持，就不该先做假 UI。

## Bangumi 筛选能力 关键发现

1. Bangumi `GET /v0/subjects` 可稳定承接 browse 场景，且 `year` 是真实可用参数。
2. `platform` 字段会直接出现在 Bangumi 返回结果里，可用于后端做“形式”过滤：
   - anime 顶部样本里可见 `TV / OVA / 剧场版`
   - comic 顶部样本里可见 `漫画 / 小说`
3. `channel/播放电视台` 不适合当前列表页直接做筛选：
   - 这类信息主要在详细 infobox 中，不是稳定的列表级 query 能力
   - 所以当前不应先做“频道”假按钮

## Discover 预览页字段边界 关键发现

1. 参考 Bangumi 详情页时，不应该机械照搬整块 staff/infobox；对 discover preview 来说，保留“用户决策需要的字段”就够了。
2. 当前最合适的一组字段是：
   - 标题
   - 别名
   - 放送开始/出版开始
   - 形式
   - 评分
   - 标签
   - 简介
   - 排名/状态（有则显示）
3. 返回操作只保留一个即可；discover preview 不是 library detail，不需要双返回或管理型工具栏。

## Steam 接入 关键发现

1. Steam 在当前仓库里原先只有 `source=steam` 的占位名字，后端实际仍是 stub；如果不同时收紧前后端回退策略，页面会继续显示“像是真的”的本地假数据。
2. 现有 integration test 里的 `persona-${suffix}` 只适合 stub，不适合真实远端搜索；真实来源测试必须改用稳定可命中的关键词。
3. 仅接通搜索结果还不够；`game` 模块至少要把 `platforms/developers/publishers/playModes` 显示出来，否则 Steam 元数据虽然入 payload，但用户侧不可见。

## IGDB / VNDB 接入 关键发现

1. `IGDB` 与 `VNDB` 都应归入 `game` discover 链路，而不是 `novel`；这和规格里的 “VN is NOT in novel” 一致。
2. `IGDB` 不是公开免鉴权源，接入必须依赖 Twitch client-credentials；在没有 `IGDB_CLIENT_ID/IGDB_CLIENT_SECRET` 的环境里，正确行为应是 `UNCONFIGURED + 空结果`，而不是回退本地 mock。
3. `VNDB` 可直接提供真实 VN 搜索结果，适合作为 `game` 模块里的视觉小说来源；但它返回的结构更偏 VN 元数据，不像 Steam/IGDB 那样天然带完整平台/发行信息，所以当前 `platforms/publishers/playModes` 允许为空。

## VNDB 模块归属调整 关键发现

1. 虽然最初规格把 VN 放在 `game` discover 链路里，但当前产品决策优先于旧规格，因此已将 `VNDB` 实际挂载改回 `novel`。
2. 这类“规格与当前决策冲突”的场景，代码和默认配置必须一起改：
   - discover adapter 支持模块
   - 前端来源列表
   - settings 默认 priority / enabled
   - 回退策略与单测

## IGDB Windows 联调 关键发现

1. 当前这台 Windows 机器上，Twitch/IGDB 的问题不在凭证，而在 Node 网络栈：
   - `fetch` 会报 `UND_ERR_CONNECT_TIMEOUT`
   - `node:https` 也会在 token 阶段超时
   - 但 `PowerShell Invoke-RestMethod` 与 `curl.exe` 可以稳定成功
2. 因此 `IGDB` 接入不能只验证“同一台机器 curl 可用”，必须验证“后端 Node 进程内可用”；两者在这个环境里并不等价。
3. 对当前仓库，最务实的修复是让 `igdb-adapter` 在 Windows 下走 `curl.exe`，绕开 Node HTTP/TLS/代理兼容问题；其他平台仍可保留 `node:https` 兜底。
4. 修复后应以这两个信号作为完成标准：
   - `GET /api/v1/discover/game?source=igdb&q=persona` 返回真实结果
   - `GET /api/v1/settings` 中 `discoverSources.health.igdb` 刷新为 `healthy: true`

## Discover / Album 页面收敛 关键发现

1. `discover` 列表的大屏问题不只是“卡片本身太大”，还包括网格列数偏少；只缩字体不够，必须同时把列表节奏收成 6 列，卡片才会真正显得轻。
2. `album` 当前首页的主要问题不是缺接口，而是页面语义还停留在“动作验证台”；在不改后端的前提下，先重组为“概览 + 入口 + 资产池”能明显提升可用性。
3. `album` 的 `trash/restore/purge/ref/verify/refs` 现阶段仍然很多，但它们更适合被保留在资产卡片内部，而不是散落成全页级按钮区。
4. 对这类正在 API 接线中的页面，先做“结构收敛”比继续加新功能更值钱：用户能先看懂入口和层级，后续再替换细节数据不会反复推翻布局。

## Album Google Photos 改版 关键发现

1. 相册页要接近 Google Photos，首页就不该先落在“单张素材”，而应该先落在“相册集合”；你给的两张参考图本质上就是“总览页 -> 单相册页”的双层结构。
2. 在当前 API 条件下，最合理的做法是：
   - 首页用 `folders + virtual system albums` 组织成相册卡片；
   - 子页先复用统一素材流；
   - 等后端补 `folder contents` 再把系统/自定义相册切成真实内容查询。
3. 系统相册入口不需要等后端先建库；前端可以直接显式生成 `anime/comic/novel/game/goods` 这组系统目录，先把 IA 和交互建立起来。
4. “保留 API 入口” 不等于把页面做回调试台；更好的方式是把这些入口沉到底部工具区，让它们继续可测，但不抢相册主视觉。

## Album 视觉继续收敛 关键发现

1. 真正接近 Google Photos，不只是“黑底 + 图片”，而是头部信息层级要极弱、相册卡片要以大封面为主、按钮要退居辅助位。
2. 单相册页的关键不是额外面板，而是：
   - 极大的标题
   - 一行日期范围
   - 下面直接进入图片流
3. 当前后端还没有真实 `folder contents` 读模型时，先把详情页做成统一瀑布流是合理过渡；这样后面切真实数据时不用重做布局。
4. Playwright MCP 在这个会话里多次出现快照/文本串页，说明它更适合验证“关键可见文本和点击落点”，不适合把整个视觉结果完全依赖为唯一证据。

## Album UI 重构（2026-05-11）关键发现

1. 当前相册页视觉已接近产品形态，但系统/自定义/详情的数据仍存在大量占位映射，真实后端语义不足。
2. 相册写入入口目前存在 query action 与表单 action 混用，交互模型不统一，影响可理解性和可测性。
3. 若要支持系统相册“模块级 + 条目级”真实展示，必须新增后端查询接口，而不是由前端继续假聚合。
4. 相册改造最稳路径是后端先行（真实数据契约）再做视觉重排，最后补写入闭环与证据化验收。
5. 侧边栏已提供模块上下文时，默认页顶部重复模块标题/简介会造成视觉冗余，应统一移除，仅保留侧边栏高亮与页面内必要分节标题。
6. Settings 页面同样适用“默认页去重页头”规则：当侧边栏 active 已提供上下文时，顶部重复模块名/简介应移除。
7. Settings 改造应维护独立 spec 文档，避免与总 MVP 规范混写导致执行边界不清。

## Calendar 周表改造（2026-05-11）关键发现

1. 在不改变 Calendar 双轴 IA 的前提下，将“追番周表”作为 `future` 次级视图是最稳方案。
2. 周表数据应由后端聚合输出固定 7 天结构，避免前端长期承担假聚合逻辑。
3. 周几切换本地过滤、跨周切换后端请求，可以兼顾交互速度与数据准确性。
4. `adjust/reset` 在周表内应采用轻量菜单入口，避免卡片主视觉被写操作按钮打断。

## Album Real Data 改造（2026-05-11）关键发现

1. `apiRequest` 在前端已经自动解包 `{ data: ... }`，因此 album API 层不应再定义二次 `{ data: ... }` 包装类型；否则会造成类型与运行时不一致。
2. 从“mock fallback”切向“real-data + empty state”时，服务层失败回退应该返回空集合而不是伪数据，这样页面问题会被尽早暴露并可测试。
3. `system/:module/:itemId` 里存在 `all-assets/recent-imports` 这类虚拟 itemId，需要在 service 层短路，不应强行走 references 的 `itemId` 精确过滤。
4. 回收站 purge 交互必须做二次确认；直接 destructive 按钮会导致误删风险，且很难通过 E2E 证明“有防误触机制”。
5. Windows 下 backend integration 启动脚本直接 `spawn('npm')` 不稳定，使用 `cmd /c npm run start` 更可靠；否则测试会被环境问题误判为代码失败。
6. 本轮 integration 最后阶段报错来自本地 `DATABASE_URL` 缺失，属于环境配置阻塞而非 album 逻辑回归。

## Album 图片可见性修复（2026-05-11）关键发现

1. 后端返回的 `thumbnailUrl=/api/v1/storage/...` 如果前端没有同路径路由，会直接在 `3000` 上 404，导致“所有图片都看不到”。
2. 对开发环境最稳妥的补救是前端提供同路径 route handler，把 `storageKey` 映射到本地目录读取，并在缺图时返回占位图而不是 404。
3. 自定义相册页必须按 `folderId` 做后端 scoped 查询；用“active 全量列表”代替会产生明显的数据串页（看到别的相册的图）。

## Album system auto-sync（2026-05-11）关键发现

1. 仅有 `sourceType=detail_capture` 不足以自动归档到系统相册；必须同时提供明确的 `module + itemId` 才能建立可追踪的 system reference。
2. dedupe 场景下不能只返回“已有资产 id”就结束，否则旧资产会长期缺失 system reference；应在 dedupe 命中后继续执行“补引用”逻辑。
3. Playwright 中直接 `request.post('/api/v1/...')` 默认走前端 baseURL；对后端写接口校验应显式使用 `BACKEND_BASE_URL`，避免误判 404。

## Spec Gap + Mine Autosave（2026-05-12）关键发现

1. Mine 从 server action 表单切到“浏览器直连 backend PATCH”后，若未显式开启 CORS，会在浏览器端表现为 `net::ERR_FAILED`，并在 UI 上出现 `UNKNOWN_ERROR`；这不是业务逻辑错误，而是跨域链路中断。
2. `ModuleType` 扩展 `circle` 会触发前端大量 `Record<ModuleType, ...>` 类型连锁；最稳方案是：
   - 对真正支持 discover 的路径收窄为 `DiscoverModule`（anime/comic/novel/game/goods）；
   - 对通用映射补齐 `circle` 默认键，避免“隐式遗漏”。
3. Circle 结构化 media 改造后，`outbox payload` 不能继续沿用 `mediaUrls`；必须保留 `mode/assetId/tempUploadKey/...`，否则异步消费端无法精确区分 `upload` 与 `album_ref`。
4. Prisma migration 在 Windows 下用 PowerShell 写文件时，BOM 很容易导致 `P3006`（`syntax error at or near "﻿"`）；迁移 SQL 必须使用 UTF-8 无 BOM。
5. 本地 backend integration 现存 `PATCH /settings/section` 404 仍是独立历史问题，不属于本次 spec-gap/mine autosave 改动引入。
## Circle 交互与媒体链路（2026-05-12）关键发现

1. Circle 的“更多操作”如果做成卡片内部的普通绝对定位下拉层，在长信息流里会被后续卡片遮挡；更稳的做法是直接升格为 action sheet / modal layer。
2. `album_ref` 媒体不能把 `assetUrl` 存成抽象的 `reference/:assetId` 占位路径，否则前端没有真实文件解析能力时就会直接 404；写入时就应该落成真实可读的缩略图路径。
3. 就算后端修好了新写入路径，历史 Circle 帖子里已经写坏的 `album_ref` 地址也仍会继续坏；因此读取层必须带一层“按 assetId 反查 storageKey”的兼容修复。
4. Mine 当前后端实际支持 `displayName/avatarUrl/identityTags` 写入，但前端之前只暴露了 `displayName/headline/bio`；这会导致 Circle 即使想做身份同步，也拿不到真实头像和标签编辑入口。

## Mine 页面心智重构（2026-05-12）关键发现

1. `/mine` 最大的问题不是“样式旧”，而是信息层级错误：身份、偏好、范围、展示控制被平铺成了组件列表，用户看不出主次。
2. 英文标题如 `Persona Highlights` / `Favorites` / `Scope` / `Share Policy` 会立刻把页面拉回“开发中后台页”的感觉，即使功能是真的。
3. `External Showcase` 在当前后端能力下没有稳定编辑契约，不适合作为主页主区块；更合理的做法是降级为只读补充说明。
4. 对这个项目来说，`mine` 不是孤立资料页，而是 Circle 等页面的身份上游；因此页面文案必须明确“这里修改会同步到其他页面”。

## Mine 头像与布局修正（2026-05-12）关键发现

1. 头像作为 Circle 与公开资料的共同身份源，交互必须是“上传照片文件”，而不是要求用户手填 `avatarUrl`；URL 输入是实现视角，不是用户视角。
2. 在当前后端只接受字符串 `avatarUrl` 的情况下，前端最稳妥的过渡方案是：浏览器端先压缩图片，再以 data URL 写回现有字段；这样不需要额外引入新上传 API，也能把用户交互先做对。
3. `/mine` 与 `/circle` 同属侧边栏后的主内容页，布局策略应一致；如果 `/mine` 仍被限制在中间窄列，会直接让页面退化成“表单页”而不是“主页”。
4. `Mine` 更合理的版式是：主列承载身份/偏好主体内容，右侧承载公开预览与同步控制；这比把所有卡片串成一条长单列更符合用户理解顺序。
## Detail Phase3 Handoff（2026-05-17）关键发现

1. 交接文档状态可能过期，必须先以代码实况校验；本次发现 characters 管线已上线但文档仍写“未开始”。
2. Phase3 最稳执行顺序是 3.2 -> 3.3 -> 3.4，再补 3.1 尾项，这样能最快给用户看到价值并降低迁移风险。
3. Detail enrichment 的契约应继续保持 opportunistic：远端失败降级为空，而不是抛错阻断页面。
4. 对这类多子任务 handoff，验收清单比任务描述更关键，否则容易做完功能但无法证明完成度。

## Calendar 周表落地（2026-05-17）关键发现

1. 5/11 那份 `calendar-week-grid` spec 状态写的是 "Draft-Approved-in-Conversation"，但代码侧实际从未落地——文档状态不等于实现状态，重启工作前必须以代码为准而不是文档为准。
2. "心智模型" 比 "视觉重做" 更决定信息架构。本次最大的转向不是引入海报、而是废除 `past/future` 双轴；`past/future` 是开发视角，用户实际心智是 "本周追更"。
3. 把写操作（改时间 / 恢复）藏进 kebab popover 而不是直接铺在卡上，能让以浏览为主的页面回到浏览姿态；用 GET query (`?adjust=id`) 触发写更是反 REST 的，迁到 POST 是顺手清理。
4. 后端用的不是 Jest/Vitest，是 `node tests.{unit,integration,contract}.mjs` 自家 mjs runner——遇到 NestJS 项目不要默认假设它跟标准 NestJS 模板一样。
5. ISO 周字符串 `YYYY-Www` 作为绝对周键比 `prev|current|next` 相对枚举更稳：浏览器后退能逐步退、可直接收藏一周链接、跨 timezone 无歧义。
6. Episode 字段（`episodeNumber` / `episodeLabel`）暂时从 `payloadJson` JSON 列里取，避免 Prisma schema 迁移；这套路在字段刚出生、用法不稳的时候比加列更便宜。
7. Phase A→B 之间存在 "broken window"：后端路由改了名、前端旧文件还在调旧路径，typecheck 不会报但运行会 404。这是有意的 — checkpoint 让用户看见的"中间态"，不要试图同时改前后端来消除它，反而会引入隐蔽的 race。
8. e2e 改 IA 时 "selector 含义改变" 比 "selector 失效" 更危险：`getByRole("link", { name: "上周" })` 在多个组件都有相似 accessible name 时会匹配错对象；用 `data-testid` 是最稳的妥协。

## Mine 分享同步与 opencli 实测（2026-05-21）关键发现

1. `/mine` 右侧“完整预览”弹层此前仍是结果图占位渲染（`showcaseCards.slice(0,3)` + 文案），即使数据已落库也看不到真实上传结果；必须从 `uploadedResults` 聚合真实图片渲染。
2. `/mine/share` 的 `Taste Summary` 仅文字列举角色/IP 会削弱“真实数据感”；补上真实图片卡后，和 `/mine` 主页体验更一致，也能直接验证 Bangumi 搜索写入链路。
3. 人物图裁切使用 `object-top` 比默认 `object-center` 更稳，能减少头像和半身图被中间裁坏的体感问题。
4. `opencli` 当前版本（v1.7.22）在 `upload` 子命令存在工具级不稳定问题（`Identifier 'markerAttr' has already been declared` / `Not allowed`），该问题与项目前端逻辑无关；验证上传链路时需要以页面已有持久化数据和 API URL 回显作为旁证。
5. `opencli state` 对 modal 遮罩层有时不完整，遇到“点击成功但 state 看不到弹层”的情况，优先用 `opencli eval` 直接读 DOM（如 `.fixed.inset-0.z-50`）更可靠。
# 2026-05-22 - Animeko 番剧域深度调研

1. Animeko 的核心不是播放器，而是一个完整的番剧域模型：`SubjectInfo`、`SubjectAiringInfo`、`SubjectCollectionInfo`、`EpisodeInfo`、`AnimeScheduleInfo` 分层很清楚。
2. 它把“条目本身”“用户收藏状态”“单集进度”“开播规律”拆开存，不让一个 JSON blob 同时承担所有职责。
3. `SubjectCollectionInfo` 把收藏类型、评分、剧集、airing、progress、recurrence、relations 放在一起，说明详情页其实是在消费一个“番剧知识卡”，不是单纯的内容条目。
4. `SubjectProgressInfo.compute(...)` 不是只看当前集数，它会结合是否已开播、剧集完成态、下一集、用户已看集数，判断 `Continue / Watched / Done / NotOnAir`，这比我们现在的 `current/total/unit` 强很多。
5. `AnimeScheduleHelper.buildAiringScheduleForDate(...)` 说明他们是先把 `recurrence` 和每集 `airDate` 合成“日期上的播出时刻”，再回填到日历页，这比直接把“导入时间”塞进 calendar 更靠谱。
6. `AnimeScheduleRepository` 的关键是“最近两季度时间表 + 单条 recurrence 查询 + 定时刷新”，这意味着 schedule 在 Animeko 里是持续维护的域，而不是一次性导入附属数据。
7. 详情页的 Bangumi enrich 只拿 summary / total episodes / episodes / characters / relations，且失败就静默降级，不阻断主页面。这个 best-effort 策略值得保留。
8. 它的收藏状态是 Bangumi 风格的 `wish/doing/done/on_hold/dropped`，而不是一个简化成 boolean favorite 的模型。
9. 播放、弹幕、缓存、媒体源选择是 Animeko 的大头，但对我们这次“日历 + 详情 + 追番”改造来说可以明确排除，不需要照搬。
10. 对我们的项目最有价值的借鉴是：把番剧域拆成 subject、episode、collection、airing、schedule 五层，别继续让 `metadata/payloadJson` 承担主语义。

## /library 首页参考图使用边界（2026-05-23）关键发现

1. 用户给参考图时，真正想借的是“模块入口排布方式”，不是把站内页面整体改成参考图的粉色审美；如果直接照搬配色，会和现有 `/calendar`、`/album`、`/dashboard` 的冷色系主界面冲突。
2. `/library` 首页当前更像“模块分发页”而不是“个人主页”：
   - 不需要顶部大标题
   - 不需要个人头像/昵称/社媒头部
   - 只需要清楚地给出五个模块入口
3. 右侧视觉图在这个页面里属于“可替换素材位”，不是“必须使用当前收藏封面拼出来的真实内容位”；当用户后续补图时，保留稳定的右侧画面容器比现在过度绑定真实收藏图更合适。
4. 同一轮需求如果用户明确说“风格契合其他页面”，优先级应高于最初参考图的视觉语言；参考图只保留布局启发，不保留颜色系统和品牌语气。
## Dashboard 首页与 Hero 生成边界（2026-05-24）

1. `/dashboard` 的主视觉不能再做白色/浅色参考图复刻；项目当前主壳是冷色深底，Hero 资产也必须生成同色背景，否则人物会像贴在一张外来海报里。
2. 用户更在意“人物像自然趴在页面上”的融合感，因此生成提示词需要明确：同色深蓝黑背景、清晰人物、手/袖口靠近下边缘、柔和投影和边缘光、不要文字和 Logo。
3. 首页不适合堆解释文案；已有侧边栏和模块入口时，Dashboard 应优先展示状态、时长、继续观看与模块入口，操作尽量图标化。
4. 观看时长当前只能基于现有 progress 最新记录估算，动画可按集数乘单集时长，后续若需要精确统计，应引入独立 watch session / event log，而不是继续从 content item 推断。
## Dashboard 首页调研与指标取舍（2026-05-24）

1. 项目 spec 对 `/dashboard` 的要求是 daily home：Hero、Stats、Collection snapshots、Recently watched anime、Today timeline；不应回到营销落地页或后台仪表盘。
2. AniList / MyAnimeList / Anime-Planet / Trakt 这类追踪产品首页共同强调：继续观看/收藏状态/近期动态/推荐或日历/统计。对 Nizigen 来说，“继续”和“今日”比新增装饰模块更重要。
3. 用户提出的“二次元浓度”和“最近关注度”比周集数更适合作为首页 stats：总观看时长表达累计投入，本月观看时长表达当前热度。
4. Hero 图如果本身包含品牌字，前端就不应再叠加标题或边框；保留图片完整性和页面留白会比额外装饰更稳定。

## 2026-05-24 - Venera 漫画Դ与搜索性能调研

1. venera 的核心漫画源模型不是硬编码少数 adapter，而是 JS 插件源：本体从本地 comic_source 目录加载 .js，官方源清单在 venera-configs/index.json，源脚本提供 search/category/explore/detail/chapter/settings 等能力。
2. 不能原样复制 venera 源脚本：venera 和 venera-configs 是 GPL-3.0 生态，本项目只能借鉴架构和公开 API 参数，不能把 GPL JS 实现直接搬进当前代码库。
3. venera 展示多源搜索不卡，关键不是一次性展示无限结果，而是分层模型：聚合搜索每个源只取第一页横向预览；进入单源后再分页/连续加载。列表用 SliverChildBuilderDelegate 按需构建，最后一个 item 构建时触发下一页。
4. 我们原先漫画 discover 的瓶颈是后端固定 page=1/pageSize=20，前端没有 page/pageSize 查询和下一页入口，而且只能选择一个 activeSource，不会把 Bangumi/AniList/其他源合并。
5. 最小可维护接入应先选公开 API 源：MangaDex、ComicWalker、Shonen Jump+。其他 venera 源里不少需要登录、Cookie、Cloudflare、NSFW 或站点逆向，不适合默认接入成看似稳定的产品能力。
6. 本轮采用 venera 的搜索分层思想：新增 comic/all 聚合源并发跑 Bangumi、AniList、MangaDex、ComicWalker、Shonen Jump+ 首页小批量结果；单源页保留分页，避免一次性把所有远端结果和图片都铺进页面。

## 2026-05-24 - Venera Comick 源接入调研

- Venera 的 `comick.js` 搜索入口使用 `https://comick.art/search?q={keyword}&page={page}` 解析页面内 `sv-data`；实测 `https://comick.art/api/search?q=one&page=1` 可直接返回同一类 JSON 数据，更适合本项目后端 adapter。
- Comick 搜索不需要用户登录或移动端 token，比 ComicWalker / Shonen Jump+ 当前授权端点更稳定，适合作为 MangaDex 之后的第二个新增真实漫画元数据源。
- 本项目仅实现 Comick 元数据搜索，不复制 GPL 源脚本，不接入章节阅读与图片加载逻辑。

## 2026-05-25 - Venera-style 源配置边界

1. Venera 的源配置可以借鉴为 `源目录 + 源配置 + 源账号` 三层，但不能复制 GPL 源脚本；本项目只保存配置与账号状态，具体 adapter 仍需逐源用公开 API 或自有实现接线。
2. Discover 页应展示全部用户可管理的漫画源，但只有真实 adapter 的源能返回结果；待接入源必须诚实显示“已配置待接入”，不能回退 mock/stub 假装可搜。
3. 聚合搜索不应该只支持第一页；`all` 源的下一页应继续向每个真实源请求同一 page，再合并去重，这样保持每次只加载几十条，也保留继续探索能力。
4. 源账号配置不能在前端回显 Cookie/Token/密码明文；页面只显示是否已保存和登录方式，后续 adapter 读取时再走后端安全路径。

2026-05-25 cloud-sync-research: Local-first apps commonly avoid mandatory central servers. Joplin/Zotero-style sync uses provider adapters such as WebDAV/Dropbox/OneDrive with user authorization or endpoint credentials; Obsidian Sync is a paid hosted option; browser-only Google Drive should use Google Identity Services token flow and Drive appDataFolder for app-private backups. For Nizigen self-deploy, simplest path is built-in NEXT_PUBLIC_GOOGLE_DRIVE_CLIENT_ID when distributing a build, plus local fallback where self-host users paste a public OAuth Client ID once. No client secret or backend server is required for this browser token flow.

## 2026-05-27 - Discover source adaptation findings

1. Anime sources `bangumi-moe`, `nyaa`, and `acg-rip` are not merely configured sources. Each has a usable RSS search endpoint, so they can be real metadata-lite search adapters and belong in `anime/all` aggregation.
2. In the current Windows dev environment, `HTTP_PROXY` and `HTTPS_PROXY` point to `127.0.0.1:10808`. PowerShell uses that proxy, but Node fetch does not by default. RSS adapters need a proxy-aware fallback to avoid the confusing state where direct shell checks work but backend API calls return empty.
3. RSS sources return release/resource entries, not canonical Bangumi/AniList subject records. Discover can show and import them as source-led results, but future detail/episode semantics must not treat RSS items as canonical anime subjects.
4. Comic source capability should stay aligned with the backend Venera-style `SEARCHERS` table. Otherwise users see sources as “configured only” when the backend can already search them, or see “searchable” for sources with no real adapter.
5. For brittle HTML parsing sources such as Hitomi, the safe product behavior is real result or honest empty state. Do not use mock/stub fallback to make a source look more complete than it is.
## 2026-05-28 - Comic Discover source UX findings

1. Copy Manga's no-keyword category endpoint does not behave like a useful “all” lane in this product. The reliable default is the ranking lane, so the UI should not present “主题 / 全部” as a meaningful tab for Copy Manga.
2. Baozi public search is usable without login, but it is Chinese-title oriented. English keyword misses should be empty states, not replaced with hot/trending cards.
3. Baozi search pages include popular cards on the same document. The adapter must filter cards against keyword tokens to avoid showing unrelated hot manga as search results.
4. Source labels should match user language where the source has a stable Chinese name, but romanized/source-brand names should stay unchanged when no clear Chinese name exists.
## 2026-05-28 - Baozi Discover duplicate-key and recommendation findings

1. Baozi pages can repeat the same `/comic/...` card across sections, so the adapter must dedupe by `sourceItemId` before returning results. Otherwise React list rendering reports duplicate keys.
2. Discover should also dedupe just before display as a UI safety net, because source adapters are HTML/API integrations and can occasionally emit duplicate identifiers.
3. Baozi no-keyword browsing is not the same as keyword search. The useful source-tab behavior is to fetch the real home/recommendation page and parse visible cards, while keyword searches should continue filtering unrelated recommendation cards out.

## 2026-05-28 - Venera comic source contract findings

1. Venera does not use one universal scraper that magically extracts all fields for every site. It uses a unified source contract and normalized models, while each source script implements hooks such as search.load/search.loadNext, categoryComics.load, comic.loadInfo, comic.loadEp, favorites, and settings.
2. The shared fields users see come from normalization into ComicDetails and ComicChapters. ComicDetails carries title, subtitle, cover, description, tags, chapters, recommendations, favorite state, upload/update time, url, stars, and comments; ComicChapters accepts either flat chapter maps or grouped chapter maps.
3. The maintainable Nizigen equivalent is not copying GPL source scripts. It is to keep a backend adapter contract where each source maps its own HTML/API into our normalized DiscoverHit + SourceChapter shape, then the UI/library/detail pages consume only those normalized fields.
4. Baozi detail fields are available on the real detail page through page metadata and DOM content, so it should have a source-specific detail adapter. Card search alone is intentionally sparse and should be enriched before favorite/import.
5. Very long chapter lists should be paginated at the source adapter boundary. The current product-safe page size is 500, appending/deduping into cached chapter metadata and letting the user request the next page.
## 2026-05-28 - Anime and comic source adapter findings

1. Venera's useful pattern for this project is the normalized source contract, not direct GPL source-script copying. Nizigen should keep adding source-specific adapters that return the shared DiscoverHit/SourceChapter shape.
2. The comic catalog already had backend Venera-style searchers for most listed comic sources. The bigger product bug was capability/default-state drift: all sources were visible and marked searchable, but default settings also enabled login/local/brittle sources, making all-source aggregation noisy and slow.
3. Discover source defaults should respect catalog enabledByDefault. Sources can stay visible and configurable while only stable public/default sources participate automatically.
4. Aniyomi-style anime sources are best added as metadata-search adapters first. Streaming/playback extraction should remain separate because it carries different stability and legal/availability risks.
5. Current live network behavior: AniList and RSS anime sources are stable; AnimePahe/AllAnime failed from this machine, HiAnime timed out, and GogoAnime/Anitaku domains are unstable. The correct product behavior is honest empty/error state, not mock fallback.
## 2026-05-28 - Discover source UI/adapter alignment findings

1. Venera-style source integration needs two separate states: catalog visibility and runnable adapter availability. A source can stay visible/configurable without participating in default aggregation.
2. ss-search is a real searchable capability, not a config placeholder. Settings UI must label it as searchable and show RSS/search badges.
3. Feature badges should infer 搜索 from ggregate / metadata-search / ss-search; otherwise catalog entries with sparse feature maps look visually unimplemented even when the backend adapter exists.
4. comic/all should aggregate only stable default public adapters. Direct single-source search can still expose brittle/login/local Venera adapters, but all-source browsing should not silently fan out to everything.
5. Discover empty states should distinguish real searchable adapters with upstream/network misses from true config-only sources. This prevents users from reading an honest upstream miss as “adapter not implemented”.
## 2026-05-28 - Comic source visibility correction

1. Default-enabled source settings should not control whether a source exists in Discover navigation. They should control automatic/default participation, while the catalog remains visible.
2. comic/all aggregation and source tab visibility are separate concepts: aggregation should stay stable and conservative, but direct source tabs should expose every catalog source with honest empty/error/login states.
3. A disabled-by-default comic source can still be directly runnable when requested by URL/tab. Hiding it makes users think the adapter was removed, which is worse than showing a clear upstream/login limitation.
## 2026-05-28 15:47
- Node direct `fetch` to `api.bgm.tv` can resolve to blocked addresses and may hang until Abort in this environment, while the system HTTP proxy succeeds. Discover sources should use fetch-first/proxy-fallback instead of returning an empty source result on network timeout.
- Bangumi's default browse endpoint returns real ranked data when called through the proxy and with `limit/offset`; UI emptiness was a backend network-path issue, not an upstream content issue.
## 2026-05-28 16:39
- Baozi homepage `/` is not a paginated listing; using it for no-filter discover made every page render the same cards. Use `/classify` with `type=all&region=all&state=all&filter=*&page=N` for browse pagination.## 2026-05-28 17:12
- Discover pagination has three valid integration patterns: pass `page`, pass `offset/limit`, or local-slice a finite upstream batch. Returning `slice(0, pageSize)` from a batch is fake pagination and must be avoided.
- Frontend Discover pagination already preserves filters/source/pageSize through href generation; repeated pages were backend adapter issues, not the page link builder.
- Live verification covered Baozi comic, Bangumi anime, and Steam game pagination after restart. AnimePahe did not return live results from this network, so its pagination is covered by unit tests instead.
## 2026-05-28 18:03
- Venera JM does not rely on a single fixed API host. It refreshes domains and falls back to built-ins: cdntwice, cdnsha, cdnaspa, cdnntr. Our JM login should mirror that behavior instead of only posting to one default host.
- Comic source login cards need per-card feedback; otherwise a server-side source login failure looks like a dead button.
- Source settings such as `base_url` and `apiDomain` should be editable where login/search depends on them, not only shown as badges.
## 2026-05-28 18:50
- Picacg default discovery should mirror Venera's Latest explore page (`GET /comics?page=N&s=dd`), not an empty-keyword advanced search request.
- Picacg keyword search remains `POST /comics/advanced-search?page=N` with `{ keyword, sort }`.
- For login-required sources, a visible `logged-in` settings state still needs a source-specific default browse endpoint; otherwise users see an empty page despite valid credentials.

2026-05-28 - Animeko-style split: treat Bangumi/AniList as metadata sources and Mikan/DMHY/Bangumi.moe/Nyaa/ACG.RIP as update/feed sources. RSS entries can drive calendar updates through existing nextAiringEpisode metadata. Live check: gogoanime/animepahe/hianime/allanime remain upstream/network-blocked in this environment, so discover health records NETWORK_ERROR instead of silently hiding them.

# 2026-05-31 - Calendar update center findings

1. Calendar already had most week-grid mechanics, so the correct Phase 1.2 slice was not a refactor; it was a small wording/IA pass: title, unread metric, empty-state routing, and card action clarity.
2. The first Playwright run failed because frontend port 3000 was not actually serving, not because of Calendar assertions. Manual frontend startup plus health probe should precede reruns when webServer auto-start is flaky.
3. Calendar E2E depends on live backend import/calendar endpoints, so backend `/api/v1/health` must be checked before interpreting failures in `calendar-week-grid.spec.ts`.
4. `karpathy-guidelines` maps well to this plan: each UI line should directly serve a named Phase 1.2 acceptance criterion, and broader Discover/Detail changes should wait for their own slices.

# 2026-05-31 - Discover route smoke findings

1. `getByRole("link", { name: "追番中" })` is too broad on the library anime page because item cards include the status in their accessible names. Use `exact: true` when asserting the status filter chip.
2. Discover source groups are intentionally omitted when empty. A route smoke test should not require the anime page to render `高级 / 实验来源`; group composition is data/settings dependent and belongs in unit coverage.
3. Navigating to `source=anilist` during a generic route smoke test can trigger live upstream SSR loading and exceed the Playwright test timeout. The route suite should assert local source href/control reachability; live search/import behavior should stay in focused integration/E2E tests.
4. `/mine/share` currently labels public taste sections as `Characters / 角色` and `IP / 作品`, so tests should match the public profile copy rather than older private-edit wording.
5. When ports are already occupied by orphaned Nest watchers, `Get-NetTCPConnection` plus `Win32_Process.CommandLine` is the fastest way to distinguish stable project listeners from watcher clutter before restarting services.

# 2026-05-31 - UTF-8 cleanup findings

1. `progress.md` and `findings.md` were mixed-encoding files: most content was UTF-8, but old Venera research sections contained GBK-like byte runs that made `apply_patch` fail with invalid UTF-8.
2. The project can recover these logs by parsing valid UTF-8 sequences first and decoding invalid byte pairs as GBK, then writing the whole file as UTF-8 no BOM.
3. The Latin-1 mojibake marker in `src/app/api/mine/bangumi-search/route.ts` was intentional detection logic, not corruption; using Unicode escapes keeps behavior while avoiding future visible-marker scans.
4. Future PowerShell-based text operations in this workspace should dot-source `C:\GitHub\thinkweave\scripts\enable_utf8_io.ps1` at the start of the command.

# 2026-05-31 - Full product optimization Phase 0 findings

1. The full-product optimization plan is executable, but the repository was missing several hard-block docs (`PRD.md`, `APP_FLOW.md`, `TECH_STACK.md`, `FRONTEND_GUIDELINES.md`, `BACKEND_STRUCTURE.md`) and `task_plan.md`; the safest first execution slice is documentation restoration, not business-code editing.
2. Current package manifests confirm the allowed stack: Next 16.0.1, React 19.2.0, Tailwind 3.4.17, Zod 4.4.3, Nest 11.1.8, Prisma 6.8.2, Vitest 4.1.5, and Playwright 1.59.1.
3. Phase 1 should continue from the existing draft plan order: review the already-started Dashboard work, then implement Calendar update-center improvements and Discover source layering.
4. The worktree is already heavily dirty on `main`; future coding slices must read touched files before editing and avoid reverting unrelated existing changes.

# 2026-05-31 - Detail first-screen recording findings

1. Detail 首屏的进度心智必须拆开：状态是首屏轻量修改，进度数字只属于集数/章节导航。把 `+1`、手动进度输入和保存按钮放在首屏会挤掉简介，也会制造重复记录入口。
2. React 受控 `select` 的自动保存应在状态更新后的 effect 里提交，而不是在 `change` 事件里立即 `requestSubmit`；否则表单可能读到旧值。测试也应通过 `input/change` 事件验证自动保存链路，而不是直接调用表单提交。
3. 自动保存成功后需要刷新详情数据，尤其是 `expectedUpdatedAt`。否则第一次保存成功后，第二次状态切换可能因为旧版本号触发冲突。
4. 详情页底部感想列表的“去边界化”不是把边框调浅，而是让每条感想回到文本流：无外框、无卡片背景，只保留轻量的更多操作入口。
5. Bangumi 图片在本地代理路径下会被 Next/Node 请求拖慢；`lain.bgm.tv` 这类可直接访问的图片源应直连，只有确实需要 referer/代理的来源再走 `/api/v1/image`。

# 2026-05-31 - Mobile navigation findings

1. 移动端底部导航不能简单复用桌面全量 IA，也不能把 `朋友圈` 放进四入口优先级；当前阶段更高频的是 `首页 / 日历 / 发现 / 我的`。
2. 桌面和移动导航应该在同一个 `TOP_LEVEL_NAV` 源上取不同切片，这样文案和路径不会分叉，同时桌面仍能保留全部入口。
3. Fixed bottom nav 的问题不只在导航本身，页面主内容也要留足底部 padding；否则 390px 下最后一行卡片或按钮会被半透明导航压住。
4. opencli browser 需要先 `bind` 到已打开的 Chrome/页面；初次 `open` 报 bridge 未连接时，先尝试 `opencli browser <session> bind`，不要直接判断工具不可用。

# 2026-05-31 - Calendar to Detail recording findings

1. Calendar 的“记录进度”入口应该落到 Detail 的集数/章节导航，而不是普通 Detail 首屏；否则用户仍然要二次寻找记录位置。
2. Next/React streaming 场景下，直接打开带 hash 的详情页不一定会在原生浏览器时机滚到锚点；需要一个很小的客户端 hydration 后滚动 helper 来兜住。
3. Calendar 卡片的 fallback 也要有产品语义：有 Detail 目标时是“记录进度”，没有收藏目标时是“先收藏到内容库”，不要把不可用目标写成 `#`。
4. Discover 首屏 SSR 不应无限等待远端来源。列表请求需要边界超时，让页面先渲染入口、来源和空/错误态；真实 live search/import 再交给更聚焦的集成验证。

# 2026-05-31 - Detail moment to Circle sync findings

1. Detail 感想和 Circle 动态是两个不同心智：默认仍应保存为私人感想，只有用户明确勾选时才同步到朋友圈。
2. 最小闭环不需要新后端契约；Detail action 可以复用现有 `createCirclePost`，并把当前作品作为 `boundItem` 写入动态。
3. 图片不应重复上传或复制；Detail moment 已经拿到的 album asset ids 可以直接作为 Circle `album_ref` media，继续复用 Circle 的相册引用同步逻辑。
4. 如果 Detail moment 已保存但 Circle 同步失败，应把结果作为“感想已保存，朋友圈同步失败”反馈，而不是让用户误以为私人感想也丢了。

# 2026-05-31 - Image album pipeline findings

1. Detail and Circle have different asset semantics: Detail creates new `detail_capture` assets and should auto-link to the content item's system album; Circle should usually reuse an existing asset id with `album_ref` and add a `circle/postId` system reference.
2. Mine showcase images do not have a `module/itemId` target, so they should enter the general Album asset stream with a distinct source marker. `mine_showcase` is enough for provenance without inventing a fake `mine` ModuleType.
3. The most stable regression proof for this slice is cross-surface asset identity: upload once through Mine, verify the same asset appears in active Album, then post it through Circle and verify the same id appears in the circle system album.

# 2026-05-31 - Dashboard record summary findings

1. Dashboard weekly/monthly summaries can be generated from existing tables; no AI or new persistence model is required for the first report slice.
2. Current progress data is a latest-state record per item, not an event ledger. Therefore weekly/monthly progress counts mean "items whose progress row changed in the period"; watch duration is an estimate from current progress and metadata, not a historical delta.
3. Highest-rating summary should use `ItemRating.updatedAt` and the related item title so the UI can display a human-readable highlight without exposing IDs.
4. Calendar update counts are useful as context, but they count events by `occurAt`; they should not be described as user actions.

# 2026-05-31 - Settings layering findings

1. Settings 的第一层 IA 不应该把日常偏好和来源/云/安全放成同一排平级 tab；用户更容易先处理语言、外观、通知、备份，再进入高级连接能力。
2. “高级能力”不等于隐藏功能。发现来源、账号安全、云存储仍要一眼可达，只是需要视觉上与日常设置分区，降低误触高影响设置的概率。
3. 390px 下分组说明必须允许换行；否则看起来只是轻微文案，但会制造横向溢出，破坏 Settings 作为控制中心的安定感。

# 2026-05-31 - Library organization center findings

1. Library heavy organization 的最小有效产品改动不是新增目录模型，而是让已有目录入口在本地书架里始终可见；否则空筛选态会把整理能力一起隐藏掉。
2. 整理中心应该描述当前筛选数量和本地总量的关系，这比只显示目录列表更能帮助用户判断“现在整理的是哪一批收藏”。
3. 批量移动可以先沿用现有选择态，不需要在这一刀新增管理页或后端字段；入口层级先立住，复杂组织能力后续再切小片补齐。

# 2026-05-31 - Mine public identity findings

1. `/mine` 的身份资料不是普通表单资料；头像、昵称、headline 和简介会成为 Circle 与公开资料页的身份上游，所以文案必须在编辑处直接说明同步关系。
2. 右栏的“分享卡”更像工具命名，容易让用户以为只是生成链接；“公开身份预览”更准确，因为它展示的是对外身份会怎样出现。
3. Mine 这刀不需要改头像上传方式或后端字段。当前已有文件上传、预览和 autosave，产品缺口主要是身份同步心智没有被第一屏说清楚。

# 2026-05-31 - Title normalization findings

1. Title normalization should start as metadata capture, not automatic renaming. The primary `content_items.title` remains the source/import title, while alternate names are stored in metadata for later matching and user-facing merge decisions.
2. Bangumi and AniList already expose multilingual title fields, so the smallest useful slice is to preserve those fields as `meta.titleCandidates` and normalize them into `metadata.aliases` during import.
3. Duplicate import refresh must run through the same title-normalization path as first import; otherwise a refreshed item can lose aliases even though the initial import stored them.

# 2026-05-31 - Moment tag suggestion findings

1. The current `item_moments` table has `moodTag` but no confirmed tags field. The safest first slice is therefore response-only suggestions, not automatic persistence.
2. A local rules fallback is useful even before an AI provider exists, but it must not pretend to be authoritative. It should produce editable candidates and leave the user's saved text untouched.
3. Attachment-aware suggestions can add a screenshot/material tag from existing request context without reading image contents. OCR belongs to the next slice.

# 2026-05-31 - Screenshot OCR findings

1. The current stack has no declared OCR engine or AI vision provider, so the safe first slice is an explicit OCR contract and honest unavailable state, not fake extracted text.
2. Screenshot saving and OCR are separate reliability domains. Detail moments must persist images through the existing Album pipeline even when OCR is unavailable.
3. OCR text should only be archived when it comes from a trusted extractor path. For this slice, provided `ocrText` metadata is normalized and stored under `anchor.screenshotOcr`; plain image captions are not treated as OCR.
4. Episode/chapter binding already exists in the Detail moment anchor, so OCR results should attach to that anchor instead of creating a separate AI workspace or standalone OCR page.

# 2026-05-31 - Chapter title normalization findings

1. Chapter/section normalization should be additive metadata, not a rewrite of the source chapter title. Raw `title` values remain useful for source debugging and existing UI behavior.
2. The smallest safe metadata shape is `number`, `label`, `normalizedTitle`, and `aliases`; this supports later matching/search without introducing merge behavior now.
3. Existing comic chapter sync already rewrites the whole cached `metadata.chapters.items[]` batch on each sync, so adding normalization at that boundary keeps page-2 syncs and cached rows consistent.
4. Keep Chinese labels in source files as Unicode escapes when touching this workspace's long-lived logs/helpers; it avoids reintroducing visible mojibake after the UTF-8 cleanup.

# 2026-05-31 - Library backup preflight findings

1. The existing library backup export already includes album asset/folder/reference metadata, but the current backend import path restores only items, progress, ratings, and moments. Settings must say this honestly before import.
2. File selection should not immediately mutate the library. A local preflight summary creates a safer Local First recovery step without adding a new backend endpoint.
3. Cloud/WebDAV restore should validate the downloaded JSON shape before calling import; otherwise a wrong file at the configured path can look like a partial restore failure.
4. `opencli browser eval` is fragile with non-ASCII string literals passed through PowerShell arguments. For reusable smoke scripts, construct expected Chinese strings with `String.fromCodePoint(...)`.

# 2026-05-31 - Restore result clarity findings

1. A backup preview and a restore result are different states. Preview should describe what is inside the file; final feedback should describe what the backend actually wrote back.
2. Cloud and WebDAV restore must use the same recovery language as local import; otherwise users can trust the local path but still misread remote restore as a full Album restore.
3. Album metadata counts should stay visible after a successful restore, not only before confirmation. Success copy that omits retained album metadata makes a partial restore look complete.

# 2026-05-31 - Backup operation status findings

1. A latest successful operation snapshot is more useful than a full noisy log for the current Settings surface. It answers "what did I last do successfully?" without inventing an audit-history product.
2. The status snapshot belongs in the existing `dataBackup` settings section because it is UI recovery context, not content-library domain data and not a new sync provider model.
3. Browser-direct Google Drive sync needs the same status affordance as server-side cloud/WebDAV actions; otherwise the app gives different trust feedback depending on which cloud path the user chose.
4. Failed restore attempts should not overwrite the last successful backup state. Failure messages can remain immediate action feedback until there is a real attempt history.

# 2026-05-31 - Unsupported backup feedback findings

1. "文件不完整或版本不支持" is too broad for recovery. A user needs to know whether they selected the wrong JSON, an older/newer backup format, or a damaged file.
2. Validation should happen before import across every restore path, including browser-direct Google Drive restore; otherwise remote restore can still feel riskier than local import.
3. Unsupported backup feedback should not update the latest successful operation snapshot. That snapshot is a trust signal for completed recovery, not a failed-attempt log.

# 2026-05-31 - Older backup warning findings

1. Local-first import safety does not need a full merge UI as the first step. Comparing `exportedAt` to the latest successful operation gives a cheap and explainable stale-backup warning.
2. The warning should be informational, not blocking. The user may intentionally restore an older snapshot, but they should know it can write older progress, ratings, and moments over current records.
3. This stale-backup warning depends on the latest successful operation status; failed attempts should not affect it.

# 2026-05-31 - Remote restore metadata findings

1. Remote restore has no local file picker preview, so the success state should include the backup's schema version and export time.
2. The latest successful operation status should retain the same metadata as the immediate success message; otherwise the status snapshot cannot answer which remote backup was restored.
3. opencli failures after a frontend restart can be Browser Bridge connection failures rather than page regressions. `opencli doctor` distinguishes daemon, extension, and connectivity state; opening Chrome can reconnect the extension.

# 2026-05-31 - Remote restore invalid JSON findings

1. Remote restore can fail after a successful download because the remote path contains a non-JSON file. That should be reported separately from unsupported backup schema.
2. Invalid JSON should return before calling the library import API; otherwise the failure looks like a backend restore problem instead of a wrong remote file.
3. A failed remote restore should not overwrite the latest successful backup status, because the status snapshot is a completion record rather than an attempt log.

# 2026-05-31 - Remote restore access failure findings

1. Remote restore failures should be classified at the download boundary. Missing files, expired authorization, and permission denial happen before JSON parsing and should not be mixed with backup schema validation.
2. The same access classifier can serve server-side cloud restore, WebDAV restore, and browser-direct Google Drive restore as long as unknown errors fall back to the original code/message.
3. Missing-file and permission failures should remain immediate action feedback only. They should not overwrite the latest successful backup operation snapshot.

# 2026-05-31 - Failed restore attempt visibility findings

1. A latest successful backup operation and a latest failed restore attempt answer different user questions, so they should be stored separately instead of overloading one status field.
2. Failed attempts are useful even without a full history table. The first safe slice only needs the latest failed pull target, time, and message.
3. Browser-direct Google Drive restore needs a server action to record failed attempts; otherwise failed browser-only restore paths remain invisible after page reload.

# 2026-05-31 - Failed restore attempt acknowledgement findings

1. A failed restore attempt panel can become stale after the user reads it, so a lightweight acknowledgement action is enough before building any full attempt-history product.
2. Acknowledging a failed attempt must remove only the failed-attempt field. It should not mutate the latest successful backup operation, because that remains the trust anchor for the last completed recovery/sync action.
3. The client can optimistically hide the acknowledgement panel after the server action succeeds, avoiding an extra page reload for a simple status cleanup.

# 2026-06-01 - Backup status display copy findings

1. The success and failed-attempt backup panels need different nouns, not just different colors. `已完成操作` and `未完成恢复尝试` make the status semantics clearer on small screens.
2. Remote backup targets can be long, so truncating target text hides useful recovery context. Breaking long paths is safer than keeping a single-line target.
3. OpenCLI can fail because the Browser Bridge extension is disconnected even when the page and dev server are healthy; record this separately from page regressions and keep a Playwright route check as automated fallback evidence.

# 2026-06-01 - Backup status verification findings

1. The backup status UI is easier to verify when the display decision is a pure view model: success and failed-attempt panels can be tested without booting Settings or mocking cloud providers.
2. Failed-attempt acknowledgement is a local visibility rule in the component plus a server clear action. Unit coverage should protect the local hide behavior separately from backend mutation semantics.
3. Long remote targets are trust context, not decoration. Tests should assert the full target survives the view-model layer, while CSS handles wrapping.

# 2026-06-01 - Backup status recording validation findings

1. Browser-direct cloud restore calls server actions with client-supplied status text, so target/message trimming and kind allowlists should live in a shared pure helper instead of only inside server action bodies.
2. Successful operation status and failed-attempt status have overlapping but different kind scopes: `cloud_pull` is valid for both, `cloud_push` is only a completed operation, and `webdav_pull` is only recorded internally as a failed attempt.
3. Length bounds are display safety, not data recovery logic. Trimming status text before persistence protects Settings UI without changing backup files or provider behavior.

# 2026-06-01 - Settings backup route smoke findings

1. Route-level backup status smoke should avoid seeding remote `dataBackup` state unless the test also restores it. A deterministic tab deep-link covers backup-control reachability without mutating user data.
2. Settings did not previously honor `?tab=...` even though provider OAuth callbacks already return to `/settings?tab=cloudStorage`; initial-tab support makes those routes more predictable without adding URL synchronization complexity.
3. Backup status panel content still belongs in unit coverage because it depends on optional backend state. E2E should cover the route and stable controls, not whether a previous operation happened.

# 2026-06-01 - Settings dataBackup backend coverage findings

1. The backend Settings patch endpoint replaces only the requested section while carrying the other sections forward. Backup status trust should verify this with a readback after writing another section first.
2. `dataBackup` is just another Settings section at the API boundary; frontend backup-status helpers should not require a special backend endpoint for the latest status snapshot.
3. Integration coverage is a better fit than route E2E for backend section preservation because it can assert the exact JSON readback without relying on optional UI panels.

# 2026-06-01 - Settings data-location explanation findings

1. The Local First promise needs a plain data-location explanation before larger offline work: users should know what stays in the browser, what is the backend source of truth, and what the exported/cloud backup file is for.
2. This explanation belongs on the backup tab, not a separate docs page, because import/export/restore are where users make recovery decisions.
3. A route smoke assertion is enough for this copy slice; it should not require cloud state or actual backup files.

# 2026-06-01 - Settings offline/recovery boundary findings

1. Until a full offline snapshot layer exists, Settings should not let users infer that browser-local cache is a complete content-library backup.
2. The backup tab can carry this boundary without introducing a new docs surface: users see it next to export/import/restore actions.
3. OpenCLI smoke coverage is useful for this page because it checks the real rendered copy and viewport overflow separately from Playwright route assertions.

# 2026-06-01 - Detail conflict recovery findings

1. The Detail page already has a conflict guide keyed on `OPTIMISTIC_LOCK_CONFLICT`, so the smallest useful slice is better error text and styling, not a new conflict UI.
2. Optimistic-lock failures should not render in success green. They are recoverable warnings: refresh the current detail, then retry the intended progress/rating write.
3. The E2E failure route should assert the recovery copy, not only the raw code, otherwise future changes can regress back to a generic save failure.

# 2026-06-01 - Browser local-store persistence findings

1. `src/storage/local/local-store.ts` was a pure process-memory map, so Settings migration snapshots could not survive a browser reload even when the plan expected browser-local persistence.
2. The smallest safe persistence step is a managed-key `localStorage` adapter with the existing in-memory fallback for server and test execution.
3. Keep the managed key list separate from unrelated browser storage so `clearLocalStore()` does not erase provider tokens or other storage owned by different modules.

# 2026-06-01 - Recent detail visits persistence findings

1. Recent visits are a safer first browser-persistent local-first slice than a full offline snapshot because they do not change server data or write semantics.
2. The existing client-side `DetailAnchorScroll` component is the right hook point for silent visit recording; it avoids converting the server detail page to a client component.
3. Repeated visits should update recency rather than duplicate rows, so later offline snapshot UI can present a clean recent-history list.

# 2026-06-01 - Detail moment draft persistence findings

1. Text-form drafts are a practical browser-local step toward Local First because they prevent accidental composer close/reopen loss without inventing an offline submission queue.
2. File uploads should not be persisted in this slice; browser file handles and data URLs have different security and size concerns from text draft state.
3. Draft clearing should happen only after successful publish. Closing the modal should preserve the text draft so users can resume.

# 2026-06-01 - Detail offline snapshot findings

1. A compact Detail snapshot should store only fields needed to recognize and review a record offline: identity, title, optional visual/summary context, status, progress, rating, favorite state, and freshness.
2. Snapshot recording belongs in the existing client hydration hook because the server-rendered Detail VM already contains the trusted core data and the browser local store only exists client-side.
3. This slice intentionally does not create an offline Detail route or queue writes; those require separate stale-data and conflict-resolution UI.

# 2026-06-01 - Settings browser-local summary findings

1. Settings can inspect browser-local state only after client hydration, so the backup tab needs a client-side summary rather than a server VM field.
2. The summary should aggregate counts, not expose raw localStorage payloads, because the trust task is to explain boundaries rather than create a debugging console.
3. Empty browser state needs explicit copy so first-time users understand that absence of local snapshots is normal before they visit Detail or draft a moment.

# 2026-06-01 - Library backup entity merge findings

1. Restore should not treat the entire content library as one last-write-wins blob; item, progress, rating, and moment rows can be compared independently by their exported `updatedAt`.
2. Existing rows with newer timestamps should survive older backup imports, while new rows should still be created so restore remains useful after device migration.
3. Backup rows without usable `updatedAt` are safe for creates but too weak to overwrite an existing row with a known freshness timestamp.

# 2026-06-01 - Cloud provider token storage findings

1. Cloud provider tokens need to be decrypted at repository boundaries so Baidu and Google provider services can continue to use plain bearer strings without spreading crypto logic.
2. A versioned encrypted envelope lets new writes stop storing raw secrets while still allowing legacy plaintext rows to be read until a migration is added.
3. Browser-direct Google Drive tokens remain a separate local-browser concern; this slice hardens backend-stored provider accounts.

# 2026-06-01 - Restore skipped entity feedback findings

1. Entity-level merge protection is only trustworthy if the restore result exposes what it skipped; otherwise a safe restore can look like a silent partial failure.
2. Skipped-fresh-entity counts belong in the import result, not the backup file, because they are about the target library state at restore time.
3. The same restore-result formatter is reused by local import, cloud restore, Google Drive browser restore, and WebDAV restore, so one copy test protects all restore surfaces.

# 2026-06-01 - Album metadata restore findings

1. Album backup recovery can start with database metadata before image-file recovery; asset, folder, and reference rows are enough to preserve organization and reveal missing storage honestly.
2. Restoring album metadata must not imply JSON contains image binaries. The UI needs to say file availability still depends on the original `storageKey` or cloud object.
3. Album references must be restored after assets and folders so restored asset/folder ID mappings can handle owner conflicts, hash dedupe, and generated IDs.
4. Backup UUIDs are globally unique in the database, not owner-scoped. Restore must generate a new UUID when the backup ID already belongs to another owner, while preserving source-to-target maps for references.
5. Album system folder/reference `itemId` fields need to follow restored content item remaps; otherwise a cross-owner restore can recreate album organization that points back at the imported backup's old item IDs.

# 2026-06-01 - Google Drive browser auth findings

1. Browser-direct Google Drive auth and backend provider binding are separate trust domains. A browser token can be valid while backend provider tests still fail because no server-side OAuth account exists.
2. Settings should not infer Google Drive connection from transient feedback text. It needs explicit state for client ID readiness and current-browser token readiness.
3. "Check connection" is misleading for browser-direct Drive if it calls the backend provider route. The honest check is whether the current browser still has a non-expired token cache.

# 2026-06-01 - Google Drive image probe findings

1. Google Drive `appDataFolder` can store browser-direct binary files through the same OAuth token used for JSON backups; a tiny PNG round-trip is enough to prove the image-file channel without changing backup payload semantics.
2. Text backup helpers should be implemented on top of Blob upload/download helpers so JSON and image probes share lookup, multipart upload, and media-download behavior.
3. A probe button is safer than claiming full image backup: it gives concrete evidence that bytes can be written and read back while leaving album image restore drills as a separate product slice.

# 2026-06-01 - Restore drill visibility findings

1. A successful export or cloud sync is not the same trust signal as a successful restore. Settings needs to say when the app has only generated a backup versus when it has actually restored from one.
2. Failed restore attempts should outrank older successful sync/export records in the drill-status panel, because they are the user's most recent evidence about recovery reliability.
3. The restore-drill status can stay as a pure view model over `dataBackup` snapshots; it does not need a new backend table until the product stores multi-step drill history.

# 2026-06-01 - Browser-local Detail snapshot visibility findings

1. Counting offline Detail snapshots is not enough for user trust; Settings should show a small preview so users can recognize which records are actually present in the current browser.
2. The preview should stay scoped to module, title, progress, and saved time. Showing raw localStorage payloads would turn the trust panel into a debugging console.
3. Client state can survive Fast Refresh with an older object shape, so Settings render code should tolerate optional arrays from newly extended view models.

# 2026-06-01 - Album image file-scope preflight findings

1. Album metadata restore is more trustworthy when import preflight says how many asset records actually carry `storageKey`; otherwise users cannot judge whether restored image records can point back to files.
2. `localFileDeletedAt` is a migration-risk signal, not a restore blocker. It should be visible in preflight copy while preserving the current metadata-only restore behavior.
3. The backup summary helper is the right place for file-scope counts because local import, cloud restore, Google Drive restore, and WebDAV restore all use the same summary path.

# 2026-06-01 - Production auth boundary findings

1. The current `x-user-id` path is useful for local development and tests, but it must not be silently accepted in production. A production deny-by-default guard is a safer bridge before full auth is built.
2. An explicit `ALLOW_DEV_AUTH_HEADER=true` override keeps self-hosted/dev deployments unblocked while making the unsafe path visible in environment configuration.
3. Settings should name this boundary because "reset other sessions" is misleading if the current identity is still a development header rather than a real session-backed login.

# 2026-06-01 - Circle share card projection findings

1. The existing `/share/circle/:shareId` route is the smallest useful Phase 6 wedge because it already resolves a public Circle projection and can carry share-card/raw modes without inventing a new sharing backend.
2. Public Raw data should be generated from a whitelist view model instead of reusing the backend row payload directly; this keeps internal IDs out even when backend payloads evolve.
3. Backend share projection creation should avoid storing unnecessary internal identifiers in the public payload at all. Dropping `post.id`, `boundItem.itemId`, and media ordering internals reduces the blast radius of every public share link.

# 2026-06-01 - Mine public identity scope findings

1. `/mine/share` already has the public identity surface, so the smallest Phase 6 trust improvement is making the selected public modules visible on the page instead of building a new token route first.
2. Public identity copy needs to name what is not exposed: account data, storage paths, and editing state. This is a trust boundary, not a marketing line.
3. Route tests should not assume the seed display name because resident backend state can carry an edited Mine profile; asserting the public-page title semantics is more stable.

# 2026-06-01 - Share card system share findings

1. The honest version of "export to apps" in a browser app is Web Share API first, copy-link fallback second. It can hand the card to installed apps without pretending to own WeChat/QQ/Xiaohongshu-specific SDK flows.
2. Share actions should use the canonical card URL even from Raw mode because external recipients should land on the user-facing card by default.
3. E2E coverage should assert the controls exist, while OpenCLI checks the real rendered card page for overflow and console errors; invoking native share dialogs is environment-dependent and should not be a hard automated requirement.

# 2026-06-01 - Dashboard monthly report findings

1. The Dashboard already has enough real monthly summary inputs for a non-AI report MVP, so the next useful Phase 6 report step does not need a new backend endpoint.
2. A report card should label itself as non-AI until there is an editable AI layer; otherwise users may infer generated prose or fabricated insight.
3. The shareable report line should be deterministic from counts and watch time so it remains testable and does not drift from the underlying record summary.

# 2026-06-01 - Dashboard annual review preview findings

1. The current Dashboard has `totalWatchDuration` but not a complete year-scoped activity ledger, so the honest annual slice is a review-material preview rather than a finished annual report.
2. Annual review copy should name the boundary explicitly: accumulated watch time, current-month momentum, and highest-rating evidence are real inputs, while AI prose, generated images, and full-year conclusions remain future work.
3. The same deterministic report-builder pattern used for the monthly card keeps the annual preview testable and avoids fabricated narrative.

# 2026-06-01 - Mine public identity readiness findings

1. `/mine/share` can become more trustworthy without a new public-token route by showing a share-precheck over the fields already rendered on the public identity page.
2. The readiness check must stay tied to public sections and profile fields; it should not inspect account IDs, storage paths, internal share IDs, or editing state.
3. A pure readiness helper keeps the public-page copy testable and prevents future UI changes from drifting into private-field exposure.

# 2026-06-01 - Settings migration readiness findings

1. A migration tool can start as an evidence checklist before adding any new backend task runner: users need to know whether they have a migration package, a restore drill, and browser-only state to account for.
2. Browser-local state should be a migration warning, not an export promise. The checklist should keep pointing users back to content-library JSON and verified restore evidence.
3. Computing the checklist from existing backup status keeps it honest; it does not imply that cloud providers or browser caches are automatically included in a complete migration.

# 2026-06-01 - Share card copy variants findings

1. Share-card copy polishing can be deterministic before introducing AI: short and long variants are useful as long as they only reuse the public projection.
2. Copy variants should not include share IDs, post IDs, item IDs, owner IDs, or storage details; those belong to raw/debug surfaces only when explicitly public-safe.
3. A client copy component is enough for the current browser surface and avoids claiming platform-specific app editing integrations.

# 2026-06-01 - Mine public taste summary findings

1. Mine taste summary can start as deterministic public material before AI. Public identity tags, scope tags, favorite characters, and favorite works are enough to make the page more expressive.
2. The summary must be derived from `publicSections` so disabling a public section also removes its evidence from the generated material.
3. Keeping the summary as evidence chips prevents it from looking like an opaque AI judgment and makes private-field leaks easier to test.

# 2026-06-01 - Share card template preset findings

1. Share-card templates can start as URL-addressable presentation presets before a template marketplace exists.
2. A text-only preset is useful for cross-app editing because it keeps the share material copy-forward without claiming a WeChat/QQ/Douyin/Xiaohongshu SDK integration.
3. Template selection should leave the public projection unchanged; raw/card safety and internal-field filtering stay in the share projection layer.

# 2026-06-01 - Settings Pro capability boundary findings

1. Pro planning needs a visible boundary before any billing system exists; otherwise advanced sync, AI organization, advanced stats, and template-market language can look like silently missing features.
2. The honest intermediate state is status visibility: planning, task-level AI, material-stage reports, and preset-stage templates.
3. A Pro boundary panel should not block current local-first backup, public share, or AI-assist task surfaces; it explains future scope without becoming a paywall.

# 2026-06-01 - Dashboard next watch candidate findings

1. Dashboard can suggest the next action without becoming a recommendation engine: today's updates and recent watching records are enough to produce a useful, evidence-labeled candidate list.
2. Matching today's update title against recent watching title should be treated as a bonus signal, not a required state. Real backend data can legitimately have recent watching records while today's update list is empty.
3. The UI needs to say this is not AI recommendation or "guess you like" behavior, because the value is operational continuity: open the detail or calendar path from data the user already owns.

# 2026-06-01 - Share card app edit material findings

1. The honest browser implementation of "export to WeChat/QQ/Douyin/Xiaohongshu for editing" is copy-forward material plus Web Share handoff. Anything beyond that would need platform-specific SDKs or installed-app behavior outside the current app.
2. Platform-specific material should be treated as formatting presets, not a publishing integration. The share projection remains the public whitelist boundary.
3. The material text must avoid shareId/postId/itemId/owner fields, because users may paste it directly into external apps where privacy mistakes are hard to recall.

# 2026-06-01 - Dashboard report cadence correction findings

1. Monthly and annual records are lifecycle pushes, not daily homepage modules. Showing report bodies on Dashboard makes a periodic artifact compete with the daily "what should I do now" surface.
2. The correct cadence is monthly report generation/push on each month's first day and annual report generation/push on each year's first day.
3. Until a real notification/report inbox exists, the safe correction is to keep deterministic report builders available for scheduled generation but stop rendering their report bodies on the homepage.

# 2026-06-01 - Settings report push cadence findings

1. The notification settings page is the right place to make report cadence visible because it already owns in-app notification expectations.
2. Showing monthly and annual first-day cadence is useful without implying a fake scheduler, as long as the copy says it is cadence visibility rather than a completed background push system.
3. The Dashboard boundary should appear near notification settings too, so future report work does not drift back into always-visible homepage cards.

# 2026-06-01 - Share card expiry visibility findings

1. Public share trust needs expiry visibility on the share landing itself; hiding expiry in backend rows makes users unable to distinguish an active card from a stale link.
2. `expiresAt` is safe to expose as public link metadata, but revoked timestamps, owner IDs, post IDs, item IDs, and storage internals must stay out of the public Raw projection.
3. Test seed links need a far-future expiry when route smoke depends on them; otherwise a valid test can start failing purely because calendar time moved past a hard-coded date.
4. Expiry copy should be state visibility, not a platform capability: it should explain active/expired/revoked access without implying scheduled pushes, platform SDK export, or private audit history.

# 2026-06-02 - Share card public identifier cleanup findings

1. `shareId` is necessary in the URL for routing, but it should not be copied into the public Raw projection because Raw data is likely to be pasted into other tools.
2. Share-card footer copy should read like a public artifact, not a debug panel. Labels such as `template` and `generated` make the surface feel internal even when the data is safe.
3. Public-field safety tests should check both the pure Raw projection and rendered page text, because a field can be removed from JSON while still leaking through visible UI chrome.

# 2026-06-02 - Detail linked album materials findings

1. Detail is the right place to make Album references visible, but it should stay a read surface: upload and sync behavior already belongs to the moment composer and Album pipeline.
2. A system-album link plus recent thumbnails is enough to prove the reference relation without turning Detail into another album management page.
3. The empty state must say no material has been synced yet, not imply the app can recover missing image binaries or generate material on demand.

# 2026-06-02 - Library ranking sample gate findings

1. Library ranking is an organization signal, not a decoration. It should only show high/low lists after enough scored records exist.
2. When the scored sample is too small, the honest state is a sample-size note, not hiding the whole ranking area or pretending two records establish a useful low-score cleanup list.
3. Ranking helpers should sort derived arrays and leave incoming card order untouched, because Library pages reuse the same card data for visible shelves and organization controls.

# 2026-06-02 - Library mobile filter disclosure findings

1. Library mobile filtering should first reduce visible button noise before adding any new filter dimensions.
2. A disclosure works better than another card on 390px screens because it keeps the shelf focus and organization center near the top while still preserving all existing filter links.
3. Tests for responsive disclosure content should scope assertions to the mobile container; hidden desktop controls remain in the DOM and can make unscoped text assertions ambiguous.

# 2026-06-02 - Library folder delete boundary findings

1. Folder deletion is a Library organization operation, not a content deletion operation. The UI must say that works stay in the content library while only folder/archive relations are removed.
2. The delete entry belongs on the folder detail page rather than the main shelf chip list, because default Library browsing should stay focused on finding and organizing works, not presenting destructive controls.
3. Route coverage should create a temporary real backend folder before checking the UI delete path, because seed data may legitimately have zero user-created Library folders.
4. Server actions should not trust hidden `returnTo` fields for post-delete redirects; keep the redirect on the current module shelf unless the submitted path exactly matches that shelf.

# 2026-05-31 - Import dedupe findings

1. Discover 后端当前的重复导入语义已经不是 409 冲突，而是刷新已有 `contentItem` 和 `discoverImportRecord`；前端如果仍显示“导入成功”，用户会分不清新入库和更新旧条目。
2. 这刀不需要做跨来源标题相似度匹配。最小安全闭环是先把精确 source/sourceItemId 重复导入的反馈说清楚，避免误导用户以为产生了第二条收藏。
3. `api-write-coverage.spec.ts` 的 Discover 导入步骤必须跟随当前 IA：列表卡进入 preview，导入可以通过 `action=import` 路由触发；继续等待列表卡上的“导入”链接会卡死。
4. 后端 integration 当前被 `/discover/anime` 无关键词基线空结果阻断，不能用它判断 dedupe 这刀失败；dedupe 场景需要等这个上游/基线问题修复后再恢复完整集成验证。

# 2026-06-03 - Album homepage demo entry findings

1. Album 首页不能再提供 `create-demo-asset` 这类看似上传、实际只造素材记录的入口；真实图片来源目前是 Detail/Circle/Mine 的上传链路。
2. 自定义目录创建是当前首页可公开的真实写能力，适合放在 Album 首页；素材上传本身应继续留在产生素材的记录场景里，直到有完整文件上传链路。
3. FAB 适合做低频操作收纳，但菜单项必须落到真实页面锚点或真实路由；demo query action 链接会把素材库重新拉回调试台心智。

# 2026-06-03 - Circle demo query action findings

1. Circle 的真实发布入口已经是 composer 表单；保留 `/circle?action=create-demo-post` 会让用户或测试绕过真实交互，继续制造“自动化/phase3”历史帖子。
2. 对 query action 清理的测试不能全页否定旧 demo 文案，因为数据库里可能已有历史帖子；应断言本次 action feedback 是否出现，或者直接检查写入前后计数。
3. 分享和撤销分享 query action 与 demo 创建不同：它们来自帖子菜单真实入口，当前可以保留，但测试需要继续防止公开分享泄露内部字段。

# 2026-06-03 - Album query action cleanup findings

1. 页面上没有 demo 链接还不够；如果 service 里仍保留 `create-demo-asset` / `create-folder-demo` query action，用户或旧测试仍可绕过真实 UI 触发假写入。
2. Album 资产记录不能通过“只造 metadata + 伪 storageKey”的未挂载表单恢复到首页。没有真实文件上传链路时，Album 首页只应提供目录整理和素材来源说明。
3. 旧的综合 E2E 容易把已下线的 debug 链接、旧 Calendar URL、旧 Mine label 当成验收标准；维护这类测试时应把它们改成当前真实可见入口，而不是为了测试通过重新暴露 debug UI。

# 2026-06-03 - Album single-asset debug form findings

1. `AlbumAssetForms` 已经没有挂载到系统相册或自定义相册页面，继续保留只会留下“表单…”调试语言和未用 server actions。
2. Album 资产操作的真实产品心智是批量选择：长按/选择图片后在底部操作栏移动、恢复、永久删除或加入相册；单图旁边常驻调试表单会破坏相册浏览感。
3. 清理未挂载调试组件时必须先确认真实批量操作仍在用对应 action，避免把产品能力和旧表单一起删掉。

# 2026-06-03 - Settings phase/debug form cleanup findings

1. `SettingsWriteForms` 已经没有被 `/settings` 挂载，但它保留的 `Phase 5.1`、`module/source/mode` 和 Cloud Provider 英文按钮会继续污染测试与后续实现判断。
2. Settings 的真实来源管理已经在 `SectionControls` 的 `discoverSources` tab；删除旧 `submitDiscoverSourceAction` 比维护两个写入口更安全。
3. 清理 Settings debug 表面时必须保留真实 `submitCloudProviderAction`，因为它仍被当前云存储上传去向控件使用。
4. 旧 Phase E2E 应改成验证真实 UI 与旧文案缺席，而不是为了覆盖写入反馈重新挂回调试表单。

# 2026-06-03 - Settings query-action cleanup findings

1. `runSettingsWriteAction` 已经没有页面调用，继续保留会让 `/settings?action=...` 成为绕过真实 Settings UI 的旧写入口。
2. `backup-import-demo` 这种 query action 特别容易把备份恢复演练误导成 demo 自导自演；当前真实导出/导入应只通过备份页控件和 server actions。
3. 综合写覆盖不应为了覆盖 Settings PATCH 而保留旧 query URL；更稳妥的是让 focused Settings 测试覆盖真实控件，让综合用例确认当前入口仍可达。

# 2026-06-03 - Circle delete copy cleanup findings

1. Circle 删除入口即使真实能力已接通，只要按钮还写 `表单删除`，用户仍会把它理解成测试表单而不是动态菜单。
2. 删除成功反馈不应暴露帖子 ID；公开/手帐类页面的反馈只需要说明动作结果，内部标识留在 API 和日志层。
3. 这类文案收口适合用路由测试锁住旧文案缺席，防止后续为了调试重新把实现语言带回信息流。

# 2026-06-03 - Discover backend no-mock fallback findings

1. Discover 的默认后端主路径不能在远端为空或失败时回退本地 mock adapter；这会让用户把假搜索结果误认为真实来源结果。
2. 本地 adapter 仍可保留在显式 `USE_BACKEND_MAIN_PATH=false` 的开发路径里，但页面默认路径必须使用诚实空态或错误态。
3. 对 Discover 这种外部源页面，最重要的自动化证据是“后端路径空响应不会生成 mock item”，而不是只断言页面有卡片。

# 2026-06-03 - Discover local preview copy findings

1. 即使本地 adapter 只在显式开发模式使用，也不应该输出 `Mock discover item` 或 `phase` 文案；这些词会在截图、测试和手工验证里污染产品心智。
2. 本地预览数据可以保留，但必须说明它是本地开发预览，不是远端来源结果。
3. 对本地 preview/fallback 这类边界，函数命名也会影响后续实现判断；从 `buildMockItems` 改成 `buildLocalPreviewItems` 更能约束后续不把它接回默认路径。

# 2026-06-03 - Library source favorites copy findings

1. Library 的账号收藏入口不应叫 `Cloud`，因为用户要理解的是“这些来自来源账号收藏，还没进入我的本地内容库”，不是技术存储位置。
2. `tab=cloud` 这类内部路由兼容字段可以保留，但按钮、标题、空态、批量导入弹层和错误反馈都应该使用 `来源收藏` / `来源条目` 这类用户任务语言。
3. 来源收藏区必须同时说清边界：只读取已连接来源账号，不伪造账号数据；保存动作的目标是本地内容库，不是自动完整云同步。

# 2026-06-03 - Detail rating feedback copy findings

1. Detail 首屏已经使用 `我的评分` / `保存评分`，提交反馈如果继续写 `Rating 已写入`，会把用户从记录心智拉回实现心智。
2. 对同一动作，按钮、成功态、失败态应该使用同一组用户语言；这里统一为 `评分已保存` / `评分保存失败`。
3. 这类反馈文案可以独立收口，不需要顺手改评分控件、离线提示或 optimistic conflict 流程，避免小文案切片膨胀成行为变更。

# 2026-06-03 - Circle publish feedback copy findings

1. Circle 页面主语已经是 `动态`，发布成功反馈继续写 `帖子已创建` 会和删除/更新反馈不一致。
2. 发布成功更像用户完成了一次手帐外放动作，因此 `动态已发布` 比 `帖子已创建` 更贴近当前 Circle 心智。
3. 同类反馈文案可以先统一成功态，不必在同一切片里重开分享/撤销分享 query action 的行为审计。

# 2026-06-03 - Aggregate source label localization findings

1. `source: "all"` 是稳定内部标识，可以继续保留；用户看到的聚合来源标签不应继续写 `All sources`。
2. Anime、Comic 两套 source catalog 都会被 Discover 和 Library 复用，因此聚合来源展示名应在 catalog 层统一本地化，而不是在页面里逐处特殊映射。
3. 本地化展示标签后，测试要断言可见链接而不是裸文本；同一个标签可能同时出现在当前来源徽标和来源卡片里。

# 2026-06-03 - Circle delete query action cleanup findings

1. Circle 删除的真实入口应是动态菜单里的表单动作，而不是 `/circle?action=delete-post&id=...` 这种可复制的直达 URL 写入口。
2. 为了保留 404 覆盖而保留旧 delete query action 会让测试需求反过来污染产品边界；失败路径可以改测仍来自真实菜单的分享 query action。
3. 删除反馈不应暴露内部帖子 ID，旧 query action 同时带来了直达写入和内部标识可见两类风险，清掉比继续改文案更稳。

# 2026-06-03 - Circle revoke-share feedback coverage findings

1. 撤销分享的用户心智是“公开链接不再可访问”，不是“帖子分享”这个偏内部对象组合。
2. 产品代码已经使用 `已撤销公开分享`，但测试若继续接受旧文案，就无法防止未来回退到帖子/实现语言。
3. 覆盖类切片也要保持窄范围：只锁现有正确反馈，不顺手重做分享菜单、撤销语义或公开链接生命周期。

# 2026-06-03 - Settings source config copy findings

1. Settings 的来源配置可以保留 Venera 导入能力，但区块标题不应让用户先理解具体工具名；`漫画来源配置` 更贴近用户任务。
2. 地址输入的占位文案应该说“来源站点/服务地址”，不该混用 `API 域名`、`Base URL` 或 `demo` 示例，这些词会把页面拉回控制台心智。
3. OpenCLI 抽取暴露出后续残留：来源卡片里的设置 key 会连成 `apiapiKey`、`refreshDomains...` 这类技术串，适合下一刀单独做可读化。

# 2026-06-03 - Settings source badge readability findings

1. 来源配置的真实 key 必须继续留在 catalog 和提交字段里，但用户看到的徽标应该是任务语言，而不是 `apiKey`、`image_quality` 这类字段名。
2. 多个 setting key 连在同一行时尤其容易变成 `apiapiKey` 这种不可读文本；显示前先映射并去重，比改 catalog 更安全。
3. 登录提示也需要同样处理：`需填 账号 / 密码 / 访问密钥` 能保留配置边界，同时避免把表单变成接口文档。

# 2026-06-03 - Settings source order summary findings

1. Settings 中展示来源顺序时，用 raw source id 会让 OpenCLI、屏幕阅读和普通文本阅读都退化成一串拼接标识。
2. 顺序摘要可以只做展示名映射，不需要改 priority 数据；这样既可读，也不会误导用户以为新增了排序编辑能力。
3. 模块标题同样应使用产品语言：`动画 / 漫画 / 小说 / 游戏 / 周边` 比 `anime / comic / novel / game / goods` 更符合 Settings 的偏好中心心智。

# 2026-06-03 - Settings source provenance copy findings

1. `Venera: manga_dex / 1.1.0` 和 `animeko: mikan` 这类谱系说明对维护者有用，但放在用户卡片正文里会把来源管理拉回脚本目录心智。
2. source catalog 里的原始 key、版本和 upstream 字段应保留给 adapter 和提交逻辑；展示层只需要说明用户能理解的能力类型。
3. OpenCLI 抽取比视觉截图更容易暴露这类文本问题：同一卡片里如果同时出现标题、source id、谱系和能力徽标，普通阅读会先看到实现语言。

# 2026-06-03 - Settings source card id copy findings

1. 来源卡片标题下重复展示裸 source id 没有增加用户决策信息，反而让 Settings 像配置表；内部 id 应留给隐藏字段、路由和 adapter。
2. 没有 catalog 的来源不能直接 fallback 到 raw id；至少应在展示层给出保守的名称映射，避免 `image_search` 这类字段名进入普通文本。
3. 这类“去边界化”适合先改展示函数和 focused E2E，不需要重做 source catalog 或 Settings 保存结构。

# 2026-06-03 - Settings source badge list findings

1. 视觉上分开的徽标在文本抽取和辅助技术里仍可能被拼成连续字符串；“看起来分开”不等于“文本层可读”。
2. 对 Settings 这类密集配置页，徽标组应用语义列表或明确分隔，让 OpenCLI、屏幕阅读和人工复制都能保留条目边界。
3. 这类可读性修复不应改变能力数据本身；只需换渲染结构和补 focused E2E 锁住旧连读文本。

# 2026-06-03 - Settings source status copy findings

1. `已可搜` 这类缩写适合开发者内部备注，不适合作为 Settings 状态徽标；`可搜索` 更直接。
2. `内置源配置` 容易让用户以为自己需要理解源脚本配置；`使用内置配置` 更准确地表达当前来源已由产品预置。
3. 来源状态文案可以独立收口，不应顺手改变 capability 或把待接入来源标成可用。

# 2026-06-03 - Settings upload target copy findings

1. 上传位置的真实 provider value 必须保留给提交逻辑，但可见 UI 不应直接展示 `quark`、`baidu` 或 `nsfw-dedicated`。
2. OpenCLI 抽取会暴露相邻按钮文本连读问题；即使视觉上有卡片间距，文本层也需要分隔符或语义结构。
3. `NSFW` 这种分类词在设置页可以收口为 `敏感内容`，既保留边界又减少内部/英文标签感。

# 2026-06-03 - Settings cloud provider support copy findings

1. 云存储支持卡片是面向能力理解的区域，不应把 `OAuth`、`token`、`API` 当成主要说明；这些词可以留在代码和具体配置输入里。
2. Google Drive 的浏览器直连边界需要说清“当前浏览器授权状态”，但不必把用户先拉进 token 语境。
3. 未接入 provider 的说明应保持诚实：可以说接入生态/文件接口成熟，但不能暗示已经完成绑定或同步。

# 2026-06-03 - Settings Google authorization number copy findings

1. Google Drive 自部署配置确实需要一个 client id，但 Settings 的可见输入可以先称为 `Google 授权编号`，把 OAuth 术语留在实现层。
2. 反馈文案使用 `授权编号` 能延续同一用户语言，避免保存成功后又跳回 `Client ID`。
3. 这类改名不能改变本地保存和连接逻辑；测试只锁旧占位缺席，不强制某个环境一定展示输入框。

# 2026-06-07 - Android app prototype v3 taste findings

1. Nizigen 的 App 原型不能从 Web 页面结构直接缩小。Web 的主功能可以保留，但移动端入口必须按日常任务重排：今日、内容库、追更、发现、我的。
2. 看板娘应该成为移动端信息架构的一部分，而不是装饰图。启动页、首页 Hero、搜索导入、空态、手帐反馈和个人资料都需要预留角色承载位。
3. 用户给的角色资产把视觉方向从多彩 ACGN token 收窄到银白、冰蓝、深蓝灰。粉色适合情绪和收藏，不能再作为普通组件色到处出现。
4. Android App 版本应更接近黑底媒体 App 和漫画阅读器：大图、弱边界、底部导航、sheet、mini reader controls，而不是一组 Web 卡片。
5. Font Awesome 图标适合这次原型，但要保持单一 solid 风格。图标优先不等于完全无文字，主动作仍需要短中文标签保证可理解。
6. `design/refs/android-app-prototype-reference-board.md` 里的参考必须用于提炼组件模式，不用于照抄任何单个 App 的品牌皮肤。

# 2026-06-07 - Android app prototype mascot expression findings

1. 首页 Hero 使用 `mq3rnqfr-dashboard-hero-brand.jpg` 时应尊重图本身的品牌构图；额外叠字和按钮会破坏主视觉，也会让 App 回到 Web 首屏心智。
2. 看板娘表情不是装饰贴纸，应按动作语义分配：导入成功用开心，保存手帐用眨眼，头像上传用自信，搜索/整理用疑问或认真。
3. 一张统一的 3×7 表情板比多张零散头像更适合原型阶段：能保证角色一致性，也便于用 CSS 裁切快速替换状态。

# 2026-06-07 - MangaDex reader parity findings

1. MangaDex 搜索结果不等于一定有可读章节；例如 `Sousou no Frieren` 当前 feed 对 `en` 返回 0，详情页必须诚实显示未同步到真实章节，而不是用总数或搜索结果伪造章节。
2. MangaDex 图片阅读的最小稳定入口是 at-home manifest：优先 `chapter.data`，只有 full data 缺失时才退到 `chapter.dataSaver`，再统一交给 `/api/v1/comic/image` 代理。
3. opencli 抽取能确认 reader manifest 页数和代理 URL，但图片自然尺寸需要滚动触发视口加载后再检查；这次滚动后 MangaDex reader 图像自然尺寸非 0，代理首图 200。

# 2026-06-07 - Venera source capability parity findings

1. Venera source capability should not be copied into visible UI as an aspirational list. In this project, Settings badges must be driven by implemented catalog flags, so unsupported comments, ratings, and archive downloads stay hidden.
2. `loadChapterImages` is the reliable signal for a source being wired to the current online reader/download proxy. Today that is MangaDex plus CopyManga, not every source that Venera can theoretically image-load.
3. The download subsystem is partly real now: queue, page store, local page serving, manager UI, and local shelf exist. The remaining honest gaps are selected-chapter UI, pure-local reader manifest, CBZ import/export, and single-page image favorites.

# 2026-06-09 - Common aggregate source findings

1. A source can be "connected" to Discover before it is reader-capable, but only through the capabilities already implemented: for Komiic、再漫画、漫画柜 and YKMH that currently means keyword search; for Manwaba that means keyword search, detail preview, and chapter sync.
2. Keyword/filter aggregate search is a safer surface for newly connected common sources than no-keyword recommendations, because it avoids adding latency and noisy adult/long-tail sources to the default Discover page.
3. Catalog badges must stay implementation-driven after source surfacing: Manwaba should only show image-reading after `loadChapterImages` is wired, and source favorites must stay hidden until list/mutation contracts exist.

# 2026-06-09 - Common aggregate source slice 2 findings

1. Hot Manga, Hitomi, WNACG, jcomic, ManhuaRen, MH1234, H-Comic, and Happy already had implemented Venera searchers, so the lowest-risk parity move is aggregate keyword search rather than new UI capability claims.
2. These sources should still stay out of no-keyword recommendations: several are adult/long-tail or HTML-scraped sources, and default Discover should remain bounded to predictable sources.
3. For searcher-only parity, focused tests should prove parser shape per source family: CopyManga-like API, HTML card pages, and JSON search APIs each need at least one source-specific assertion.

# 2026-06-09 - Common aggregate source slice 3 findings

1. IKMMH, MXS, GoDa, MH18, and CCC are implemented searchers that can be safely exposed through keyword/filter aggregation, but they still should not become default recommendations.
2. Komga, Kavita, and Lanraragi are qualitatively different from public Venera web sources: they depend on a user-provided local/server instance, so adding them to `source=all` would create misleading aggregate failures.
3. Some source parsers paginate locally after parsing, like IKMMH with `slicePage`; parser tests for those sources should use page 1 unless the fixture includes enough cards to cover later pages.

# 2026-06-09 - Hitomi reader parity findings

1. Hitomi is a single-gallery source in this app: detail, chapters, and reader manifest should all anchor on the numeric gallery id instead of inventing per-chapter ids.
2. Hitomi image URLs are not simple static paths; the reader path must derive hash folders and the current `gg.js` base before exposing the source as image-capable.
3. The `图片` catalog badge should follow the tested `loadChapterImages` implementation only. Hitomi source favorites/comments/ratings remain hidden because those contracts are still not wired.

# 2026-06-09 - YKMH reader parity findings

1. YKMH search result `data-key` is not enough for durable source identity; the mobile detail and reader paths need the `/manhua/{slug}/` URL slug.
2. For sources where search returns both a numeric key and a real detail URL, store the routeable slug as the source item id and keep the numeric key only as metadata/fallback.
3. YKMH should expose `图片` only after the mobile chapter `chapterImages` parser and Detail reader whitelist are wired; source favorites remain hidden because no list/mutation contract is implemented.

# 2026-06-09 - ZaiManhua reader parity findings

1. ZaiManhua detail and chapter sync are best driven by the app detail API, not by scraping the public web page, because the API already carries grouped chapter data and update metadata.
2. ZaiManhua image reading should prefer `page_url_hd` and only fall back to `page_url`, matching Venera's reader contract without inventing image hosts.
3. ZaiManhua login exists upstream, and the follow-up source-favorite slice now exposes favorite-list capability only after list and mutation adapters are implemented.

# 2026-06-09 - jcomic reader parity findings

1. jcomic uses one routeable work id across search, `/eps/{id}`, and `/page/{id}/{ep}`, so source identity can stay as the slug parsed from card links.
2. jcomic detail pages can contain page links for multiple works; chapter sync must keep only links whose `/page/{id}/...` id matches the current comic.
3. jcomic reader pages expose actual pages as `img.comic-thumb`, not a JSON manifest, so image capability should be tied to that parser and not imply source favorites/comments.

# 2026-06-09 - MH1234 reader parity findings

1. MH1234 keeps the same routeable numeric comic id across search and detail, while chapter ids need both comic id and chapter number to reopen `/comic/{comicId}/{chapterNo}.html` without guessing.
2. MH1234 image pages are not embedded as final `<img>` tags; the stable reader path is the Venera-style `chapterImages` array plus `chapterPath` prefix and the `gmh1234.wszwhg.net` image host.
3. The `图片` capability belongs to MH1234 only after detail, chapter sync, and image manifest tests pass; source favorites, comments, ratings, and archive download stay hidden because those contracts are still not implemented.

# 2026-06-09 - H-Comic reader parity findings

1. H-Comic's public page is a SvelteKit HTML page carrying `data: [null, ...]`, not a raw JSON API. Search/detail tests should fixture that page-data shape so the adapter does not drift back to `fetchJson`.
2. H-Comic is a single-chapter source in the current Venera contract: the chapter id should preserve `comic_source`, `media_id`, and `num_pages`, because that is enough to build every page image URL.
3. H-Comic image reading does not imply remote favorites, comments, ratings, or archive download. The catalog should expose only `图片` until separate list/mutation contracts are implemented.

# 2026-06-09 - Happy reader parity findings

1. Happy search and detail use different upstream shapes: search returns `data.items`, while detail is mobile HTML with embedded `mip-data`. Tests should cover both so the adapter does not collapse them into one guessed JSON shape.
2. Happy chapters are paged by `chapterByPage` and the first page's item count determines how many follow-up pages are needed. The adapter should keep ascending order and bound pagination.
3. Happy reading API includes next-chapter preload scans; image manifests must keep only `n === 0` scans before exposing the source as `图片` capable.

# 2026-06-09 - ManhuaRen reader parity findings

1. ManhuaRen source chapter ids should stay as source chapter URLs, because the reader needs to reopen the packed chapter page directly and URL-derived numeric ids are not enough for every path shape.
2. ManhuaRen image extraction should unpack the Dean Edwards-style dictionary replacement payload and extract URL strings, not evaluate the remote script.
3. ManhuaRen can expose `图片` after detail, chapter sync, and packed-script image tests pass, but comments, chapter comments, ratings, and favorites still need separate contracts before showing UI capability badges.
