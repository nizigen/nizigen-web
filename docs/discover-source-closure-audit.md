# Discover Source Closure Audit

Last updated: 2026-05-29

Evidence:

- Full live audit after DB recovery: `output/discover-source-audit-20260529-f.json`.
- Copy Manga logged-in audit using the real logged-in audit user: `output/discover-source-audit-20260529-copy-login.json`.
- Copy Manga settings re-login failure on 2026-05-29 was first narrowed to the account-password login request shape. Follow-up comparison against the current Venera source showed Venera still uses a newline before `salt`, but posts to `https://api.copymanga.tv` and includes `platform/version/source/region/webp` in the form body. The backend now tries the Venera-style login body against `api.copymanga.tv` first and keeps the previous modern body as a fallback.
- Copy Manga re-login succeeded after the Venera-style login fix. The saved account now has token, `device`, `deviceInfo`, and `pseudoId`. A post-login live probe confirmed ranking recommendation, preview metadata, import/favorite, library progress total, detail total, and progress write as `2/150 chapter`. Chapter-list sync still returned `total=0/fetched=0`.
- Comic calendar update projection was added for source update metadata (`datetimeUpdated`/`updatedAt`/`uploadedAt` plus latest-chapter labels). Live probe of `/calendar/week-grid?module=comic&week=2026-W22` for owner `11111111-1111-4111-8111-111111111111` returned 4 calendar entries and 4 unread update notifications, including Copy Manga updates on 2026-05-25 and 2026-05-26 (`第28.5话`, `第1183话`, `番外28`) plus Hot Manga `第1183话`.
- The settings Notifications section now also surfaces update notifications and controls whether in-app notification strips appear. Verification temporarily set `notifications.inAppEnabled=false`: `/calendar?module=comic&week=2026-W22` hid `更新通知` while the calendar update entries such as `第1183话` still rendered, then the original settings payload was restored.
- Settings notification center refinement: the Notifications toggle no longer has a save button and auto-submits on change. The notification list is one row per update, prioritizes rows with `coverUrl`, dedupes same date/title/episode rows across sources, and shows source chips such as `前方高能 · copy-manga`. Browser verification on `/settings` confirmed `saveButtons=0`, four visible cover images at 48x64, and `notifications.inAppEnabled=true` restored after the toggle test.
- Settings notification pagination now shows 20 update rows per page instead of truncating at 6. Browser verification with the current 9 notification rows confirmed all 9 are visible on page 1 and no pager is shown until the list exceeds 20 rows.
- Calendar page no longer renders a separate update-notification strip because the week grid already shows update facts. Browser verification on `/calendar` confirmed `更新通知=false`, the old `前方高能` copy is absent, and RSS/feed items without covers now use source initials instead of the visible `NO COVER` placeholder.
- Pre-fix DB-recovered audit: `output/discover-source-audit-20260529-e.json`.
- Earlier baseline audit: `output/discover-source-audit-20260529-d.json`.
- Audit path: discover/search or recommendation -> preview -> import/favorite -> library -> detail -> chapter sync where supported -> progress write.
- Copy Manga login-state probe confirmed the existing account is `logged-in` and has a saved token. The detail API returned `is_login=true`, `groups.default.count=388`, and `last_chapter.name=第1183话`, proving the token is accepted by detail/update metadata. The chapter-list API still returned either an empty `results.list`/`total=0` with `in_mainland=true`, or HTTP 210 app/update restriction responses on other parameter/domain variants.
- Extra post-audit probes after the `f` audit:
  - Bangumi anime `bangumi-400602` preview returned title, cover, summary, tags, release date, and metadata.
  - Comick `comick-Hp59elN` search returned title, cover, summary, score, tags, `meta.chapterCount=2425`, and update metadata.
  - Komiic live adapter probe for `komiic-2861` returned title, author, cover, tags, source URL, `meta.updatedAt=2026-05-14T18:01:02Z`, and latest book/chapter markers.
  - Manwaba was aligned with the current Venera source endpoints (`/api/comic/{id}` and `/api/comic/chapter`) and now has unit-covered detail/update/chapter-sync mapping. Current live probe from this machine returned upstream 502 for search, while earlier audits reached `manwaba-6566`.
  - YKMH `ykmh-5640` search -> preview returned title, author, cover, source URL, and latest chapter text from preview cache.
  - ZaiManhua live adapter probe for `zaimanhua-56793` returned title, author, cover, latest chapter text, tags, and source URL from real search-card data. The upstream detail endpoint for the same id returned "漫画不存在或已被删除", so search-card preview cache is the reliable preview path for this hit.
- Verification: `npm run typecheck:backend`, `npm run typecheck:frontend`, `npm --prefix backend run build`, `npm run test:backend:unit`, and `npm run test:frontend -- tests/unit/calendar-service-week-grid.test.ts` all passed. Backend unit tests passed 98/98; the focused frontend calendar unit passed 9/9. SSR probe of `http://127.0.0.1:3000/calendar?module=comic&week=2026-W22` contained `更新通知`, `第28.5话`, `第1183话`, and `番外28`; browser probe confirmed the same notification region.

## Closure Definition

| Status | Meaning |
| --- | --- |
| Closed | The source returns real discover rows, can be opened with useful fields, can be imported/favorited into the library, detail can read progress fields, and progress can be written back. |
| Update-source closed | The source is a feed/update source rather than a canonical metadata source. It closes import/detail/progress/update metadata, but does not claim canonical total episodes. |
| Metadata closed | The source closes discover/preview/import/library/detail/progress/update metadata, but no real chapter-list adapter exists or the source is intentionally metadata-only. |
| Partial | The main discover/import/detail/progress loop works, but a secondary capability such as chapter sync, canonical totals, or independent preview is incomplete. |
| Not closed | The live audit could not get a usable discover hit from this environment. |
| Config required | The adapter depends on a user-configured server/account, so the public unauthenticated audit cannot close it. |
| Login required | The source requires a valid source login/session before discovery can be closed. |

## Anime Sources

| Source | Status | What Works | Gap / Reason |
| --- | --- | --- | --- |
| Bangumi | Closed | Recommendation/search, preview, import, library, detail, total episodes, progress write, update metadata. Post-audit probe confirmed rich preview for `bangumi-400602`. | None in this audit. |
| AniList | Closed | Search, preview by `sourceItemId`, import, library/detail progress totals, progress write, update metadata. | None in this audit. |
| Mikan | Update-source closed | RSS search/recent feed, import, library, detail, progress write, update/feed metadata. | No canonical total episodes by design; preview can be sparse because RSS entries are release rows, not subject detail records. |
| DMHY | Update-source closed | RSS search/recent feed, import, library, detail, progress write, update/feed metadata. | No canonical total episodes by design. |
| Bangumi Moe | Update-source closed | RSS search/recent feed, import, library, detail, progress write, update/feed metadata. | No canonical total episodes by design; preview can be sparse because RSS entries are release rows. |
| Nyaa | Update-source closed | RSS search/recent feed, import, library, detail, progress write, update/feed metadata. | No canonical total episodes by design. |
| ACG.RIP | Update-source closed | RSS search/recent feed, import, library, detail, progress write, update/feed metadata. | No canonical total episodes by design; preview can be sparse because RSS entries are release rows. |
| GogoAnime | Not closed | Adapter and unit coverage exist for search/browse parsing. | Live audit returned no discover hit for `frieren`, `one piece`, and empty browse from this network/upstream path. |
| AnimePahe | Not closed | Adapter and unit coverage exist for search/browse parsing. | Live audit returned no discover hit for `frieren`, `one piece`, and empty browse from this network/upstream path. |
| HiAnime | Not closed | Adapter and unit coverage exist for search/browse parsing. | Live audit returned no discover hit; this source was slow/unreliable from this environment. |
| AllAnime | Not closed | Adapter and unit coverage exist for search/browse parsing. | Live audit returned no discover hit for tested queries/browse from this environment. |
| Jellyfin | Config required | Catalog/config path exists. | Requires a user-configured Jellyfin server/account; unauthenticated public audit cannot discover library items. |
| Emby | Config required | Catalog/config path exists. | Requires a user-configured Emby server/account; unauthenticated public audit cannot discover library items. |

## Comic Sources

| Source | Status | What Works | Gap / Reason |
| --- | --- | --- | --- |
| Bangumi | Metadata closed | Search, preview, import, library, detail, progress write. | No source chapter-sync adapter; Bangumi is used here as metadata, not chapter list authority. |
| AniList | Metadata closed | Search, preview by `sourceItemId`, import, library, detail, chapter count metadata where available, progress write. | No source chapter-sync adapter; AniList is metadata only. |
| MangaDex | Closed | Search, preview, import, library, detail, real chapter sync, progress write, update metadata. | None in this audit. |
| Comick | Metadata closed | Search, import, library, detail, `chapterCount` progress totals, progress write, update metadata. Post-audit probe confirmed search cards expose title/cover/summary/chapter count/update metadata. | No chapter-sync adapter yet; current integration is metadata/progress, not chapter listing. |
| Copy Manga | Partial | Search and no-keyword ranking recommendation, preview, import, library, detail, progress totals, progress write, update metadata, comic-calendar update projection, and week-grid update notifications. Real logged-in audit confirmed accepted token-backed detail metadata. After re-login, the account stores token plus `device`/`deviceInfo`/`pseudoId`; a live probe confirmed preview `chapterCount=150`, library progress total 150, detail total 150, progress write `2/150 chapter`, calendar entries for updated chapters, and unread update notifications. Parser supports `results.groups`, `results.comic.groups`, embedded `chapters`, and retries alternate API bases. | Still returns `CHAPTER_SYNC_EMPTY` even with the refreshed logged-in device envelope. Direct probes show detail is authenticated, but `group/default/chapters` returns empty rows with `in_mainland=true` and HTTP 210 app/update restrictions on other variants. Treat the remaining gap as upstream app-gating/domain/request-id behavior unless a new Copy Manga chapter endpoint is identified. |
| Komiic | Metadata closed | Search, preview via real search-card cache, import, library, detail, progress write, update/source metadata. Live adapter probe confirmed `updatedAt`, latest book/chapter markers, author, cover, tags, and source URL for `komiic-2861`. | No chapter-sync adapter is implemented. Current integration is metadata/progress rather than chapter listing. |
| Baozi | Closed | Recommendation/search, preview/detail enrichment, import, library, detail, real chapter sync, progress write, update metadata. | None in this audit. |
| E-Hentai | Metadata closed | Search, source-specific preview, import, library, detail, progress write, update/source metadata. Preview parser maps gallery title, author/category block, cover, tags, and source URL. | No chapter-sync adapter is implemented. |
| YKMH | Partial | Search now reads real result cards before keyword suggestions; manual post-audit search -> preview returned title, author, cover, source URL, and latest chapter text. Import, library, detail, progress write, and update metadata worked in audit. | No chapter-sync adapter is implemented. The full audit still marked preview sparse once, but the same `sourceItemId` passed the post-audit probe via preview cache. |
| ZaiManhua | Partial | Search, preview via real search-card cache, import, library, detail, progress write, latest-chapter/source metadata. Live adapter probe confirmed author, cover, latest chapter, tags, and source URL for `zaimanhua-56793`. | No chapter-sync adapter is implemented. The probed upstream detail endpoint returned "漫画不存在或已被删除" for the current search hit, so preview enrichment relies on real search-card data rather than a separate detail call. |
| ManhuaGui | Metadata closed | Search, source-specific preview/detail enrichment, import, library, detail, progress totals, progress write, update metadata. Live audit confirmed preview and `total=658`. | No chapter-sync adapter is implemented. |
| Manwaba | Partial | Search, preview, import, library, detail, progress write. Adapter now implements source-specific detail/update metadata and chapter sync via the current Venera endpoints, with unit coverage for `editTime` and chapter rows. | Current live probe from this machine returned upstream HTTP 502 for search, so full live closure must be rerun when the upstream is reachable. Earlier audits reached `manwaba-6566`, but update/chapter sync need a fresh live pass. |
| Hot Manga | Metadata closed | Search, source-specific preview via `comic2/{path_word}`, import, library, detail, progress totals, progress write, update metadata. Live audit confirmed `total=388`. | No chapter-sync adapter is implemented. |
| ComicWalker | Not closed | Public adapter exists. | Live audit returned no discover hit for tested Japanese/English queries. Likely upstream/API/page-shape or regional availability issue. |
| Shonen Jump Plus | Not closed | Public adapter exists. | Live audit returned no discover hit for tested queries. Likely upstream/API/page-shape or regional availability issue. |
| Picacg | Login required | Login/session implementation and default browse unit coverage exist. | Full closure requires a valid Picacg login for the audit user. |
| nHentai | Not closed | Public adapter exists. | Live audit returned no discover hit from this network/upstream path. |
| Wnacg | Not closed | Public adapter exists. | Live audit returned no discover hit from this network/upstream path. |
| JM | Not closed | Login/domain fallback code exists. | Public audit returned no discover hit; practical use usually depends on working domain/session conditions. |
| IKMMH | Not closed | Public adapter exists. | Live audit returned no discover hit from this network/upstream path. |
| Hitomi | Not closed | Public adapter exists. | Live audit returned no discover hit from this network/upstream path. |
| MH1234 | Not closed | Public adapter exists. | Live audit returned no discover hit from this network/upstream path. |
| CCC | Not closed | Public adapter exists. | Live audit returned no discover hit for tested queries/browse. |
| Goda | Not closed | Public adapter exists. | Live audit returned no discover hit from this network/upstream path. |
| MH18 | Not closed | Public adapter exists. | Live audit returned no discover hit from this network/upstream path. |
| MXS | Not closed | Public adapter exists. | Live audit returned no discover hit from this network/upstream path. |
| Manhuaren | Not closed | Public adapter exists. | Live audit returned no discover hit from this network/upstream path. |
| HComic | Not closed | Public adapter exists. | Live audit returned no discover hit from this network/upstream path. |
| JComic | Not closed | Public adapter exists. | Live audit returned no discover hit from this network/upstream path. |
| Happy | Not closed | Public adapter exists. | Live audit returned no discover hit from this network/upstream path. |
| Lanraragi | Config required | Catalog/config path exists. | Requires a configured Lanraragi server/API key. |
| Komga | Config required | Catalog/config path exists. | Requires a configured Komga server/account. |
| Kavita | Config required | Catalog/config path exists. | Requires a configured Kavita server/token. |

## Implementation Notes

- Preview now falls back to cached real search-card data if a source-specific `getBySourceItemId` request fails, so a transient upstream detail failure no longer blocks opening a discovered item.
- Komiic search now maps `dateUpdated`, `lastBookUpdate`, `lastChapterUpdate`, and source URL from the real GraphQL search response, so favorite/import detail can retain update/source metadata through the cache path.
- YKMH search now prioritizes real result cards with cover/author/latest chapter instead of top keyword-suggestion links.
- ZaiManhua search now maps author, alias, latest chapter, source URL, and update metadata from the real search response. For hits whose detail endpoint is unavailable/deleted upstream, preview uses the cached search-card data.
- ManhuaGui now has a source-specific detail parser for preview fields, update date, latest chapter, and chapter-count metadata.
- Manwaba now follows the current Venera endpoint shape: `/api/comic/{id}` for detail/update fields and `/api/comic/chapter?comicId=...` for chapter rows. The implementation remains subject to upstream reachability; current local probe returned HTTP 502.
- The project should keep treating Bangumi/AniList/Comick-style sources as metadata sources unless a real chapter-list adapter exists.
- RSS anime sources are useful update/feed sources. They should not be forced to provide canonical subject totals.
- Empty live results must stay honest empty states. Do not replace upstream failures with mock/stub cards.
- For sources that only have search-card fields and no reliable detail endpoint, search-result preview cache is allowed because it reuses real source data from the immediately preceding search.
- Copy Manga remains the main follow-up only if full chapter-list closure is required: public search, preview, import/favorite, library/detail progress totals, update metadata, and progress writes work after refreshed login, but the live source still returned empty chapters.
- Copy Manga login now persists the generated `device`, `deviceInfo`, and `pseudoId` envelope and reuses it for search, favorites, detail, and chapter calls. These fields are preserved across settings edits and redacted from settings responses. Settings re-login now tries the current Venera-style `api.copymanga.tv` request body before the previous modern request body.
- Empty Copy Manga chapter-sync cache no longer overrides known `chapterCount`/`totalChapters` metadata in detail progress totals, so a failed chapter-list sync cannot degrade detail from `2/150 chapter` to a zero-total state.
- Comic calendar now treats source update metadata as one-time calendar entries. It does not invent weekly recurrence for comic sources; it places each imported comic on the real update date and labels the entry with `lastChapter`/`latestChapterName` when available.
- Week-grid now also returns a generated update-notification summary (`notifications.total`, `notifications.unread`, and notification rows). This follows the Venera-style update-stat idea at the product layer: count favorite/source updates from update metadata, keep unread/update rows visible, and avoid pretending irregular comic sources have weekly recurrence.
- Comic source update metadata is only consumed by calendar when explicitly requested for comic source updates. Anime/library/detail callers still read `nextAiringEpisode` only, so generic `updatedAt` metadata cannot accidentally create anime schedule rows.
- Settings now owns notification preferences and a compact notification center. Calendar entries remain visible because they are schedule/update facts; the calendar page itself no longer renders separate notification chrome. The settings-center list now favors real cover-backed update rows first so RSS/feed rows are still honest but no longer visually dominate the notification center.

## Next Follow-Ups

1. Rerun Manwaba live closure when the upstream stops returning HTTP 502 from this environment; the adapter-side detail/update/chapter implementation is now present.
2. If full Copy Manga chapter-list closure is still required, investigate a newer chapter endpoint or request-id/domain behavior. The refreshed account now has the device envelope, but live chapter sync still returns empty/210 while detail/progress metadata remains closed.
3. Revisit AnimePahe/GogoAnime/HiAnime/AllAnime from an environment where their upstream domains are reachable.
4. Test configured sources with real credentials: Jellyfin, Emby, Lanraragi, Komga, Kavita, Picacg.
