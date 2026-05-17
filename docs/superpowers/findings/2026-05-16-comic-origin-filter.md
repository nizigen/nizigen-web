# Comic Discover — "形式" → "来源地" Investigation

**Date:** 2026-05-16
**Source:** Direct Bangumi v0 API probe + FE/BE code inspection
**Status:** ❌ **DISPROVED on re-probe — recommended change abandoned. Final ship: just delete the `comic` entry from `bangumiFormOptions` (the form filter for comic was dead code after Phase F platform filter). Origin filter NOT added.**

## Disproof summary (2026-05-16 23:30 re-probe)

The original recommendation below claimed `POST /v0/search/subjects` with `filter.tag: ["国漫"]` returned 1000 hits. **That was wrong.** The actual Bangumi v0 behavior:

| Probe | Result |
|-------|--------|
| `POST /v0/search/subjects` body `{filter:{tag:["国漫"]}}` (no `keyword`) | `total: 0` — `keyword` is `required` per OpenAPI; missing it silently returns 0 |
| `POST /v0/search/subjects` body `{keyword:"漫", filter:{tag:["国漫"]}}` | `total: 0` — Chinese-character `keyword` also returns 0 (only ASCII matches like `keyword:"sing"` work) |
| `GET /v0/subjects?type=1&platform=漫画&tag=国漫` vs `?tag=日漫` vs `?tag=韩漫` | All three return **the exact same 10 rows** (`tag` query param is **silently ignored** — not in the GET `/v0/subjects` OpenAPI spec at all) |
| `POST /v0/search/subjects` body `{keyword:"漫", filter:{meta_tags:["日本"]}}` | `total: 0` — `meta_tags` filter also silently fails |
| `GET /v0/subjects` top 100 manga, count `meta_tags` origin values | 日本 32 / 中国 7 / 美国 1 / 韩国 **0** / no-origin 60 |

**Why the original probe was wrong:** likely conflated the `?total: 1000?` response from a *no-filter* call with the *with-filter* call. The number 1000 is also Bangumi's default cap when filters are ignored, which is misleading.

**Why no origin filter:** even client-side filtering by `meta_tags ∋ {日本|中国|韩国}` on a fetched batch is useless because 60% of top-ranked manga carry no origin meta_tag and 韩国 has 0 coverage in the top 100. The chip "韩漫" would always be empty.

## Final action

Just `bangumiFormOptions` lost its `comic: ["漫画","小说"]` entry. Anime keeps `["TV","OVA","剧场版"]`. No origin filter added. JSX form section now conditionally renders only when `currentFormOptions.length > 0`, so comic page shows 分类/年份/排序 (3 sections) instead of 4.

---

## Original (DISPROVED) recommendation below — kept for blame trail


## Current State

`src/app/discover/[module]/page.tsx` L23–26:

```ts
const bangumiFormOptions: Partial<Record<DiscoverModule, string[]>> = {
  anime: ["TV", "OVA", "剧场版"],
  comic: ["漫画", "小说"]   // ← obsolete; "小说" mixed into comic page makes no sense
};
```

- The comic page's "形式" filter currently lets the user pick between `漫画` and `小说`, which is now nonsensical because Phase F's BangumiAdapter platform filter already restricts `/discover/comic` to `platform=漫画`.
- "形式" maps via `?form=...` → `BangumiAdapter.matchesBangumiFilters` → `subject.platform === form`. For comic, platform is fixed to 漫画, so the form filter is effectively dead.

## Bangumi schema findings (live probe of `api.bgm.tv`)

A type=1+platform=漫画 subject response carries these top-level fields:

```
[ "date", "platform", "images", "image", "summary", "name", "name_cn",
  "tags", "infobox", "rating", "collection", "id", "eps", "total_episodes",
  "meta_tags", "volumes", "series", "locked", "nsfw", "type" ]
```

Two candidates for origin/country:

### Candidate 1 — `meta_tags`
- The field exists on every subject.
- **But it's empty for most manga**: top-ranked manga returned `meta_tags: []`.
- `POST /v0/search/subjects` with `filter.meta_tags: ["国漫"]` returned `total: 0`.
- Verdict: not a workable origin axis for comic.

### Candidate 2 — regular `tags` (RECOMMENDED)
- Bangumi's user-curated tags include `国漫`, `日漫`, `韩漫` as first-class category tags.
- `POST /v0/search/subjects` with `filter.tag: ["国漫"]` returns total=1000 results, e.g.:
  - 医生杜明, 塔希里亚故事集 IV, 一人之下 — all real Chinese manga.
- Same shape for `日漫` (犬夜叉, 零之地带, 狼之血族) and `韩漫` (公寓, 兄弟同体).
- Verdict: route origin filter through the existing `?tag=` query param.

## Recommended change

1. **Delete** `bangumiFormOptions.comic` entry (keep anime's TV/OVA/剧场版).
2. **Drop** the "形式" filter section for the comic module in `page.tsx`.
3. **Add** a new "来源地" section above the tag-chip list, with chips:
   - 国漫 / 日漫 / 韩漫
   - "其他" — clears the origin filter (functionally `?tag=` without an origin value)
4. Origin chips reuse the existing `?tag=<origin>` machinery. Selecting an origin replaces any prior genre tag (same single-tag limitation as today — Bangumi backend accepts `filter.tag: string[]` so multi-tag is a follow-up if needed).

## Backend touch — none required

The Bangumi adapter already plumbs `filter.tag` through via `requestBody.filter.tag`. The post-fetch `matchesBangumiFilters` already checks tags. No DTO change. No new validator. The whole change is FE-only.

## Risk

- "其他" can't be expressed as a Bangumi tag — it's the "no origin filter" state, not a fourth bucket. UI must render it as a clear-current-origin action, not a filter applied to the query.
- Mixing origin with genre in the same `?tag=` query param means users can only pick one at a time. Acceptable for v1; multi-select can come later.
- 国漫/日漫/韩漫 are user-curated tags, so coverage isn't 100%. Top-ranked recent manga that no Bangumi user tagged with an origin won't show up under any origin filter. Document this in the empty state.

## Smoke-verified API responses

```
filter.tag=[国漫]  → 1000 hits  e.g. 医生杜明 / 塔希里亚故事集 IV / 一人之下
filter.tag=[日漫]  → 1000 hits  e.g. 犬夜叉 (1) / 狼之血族 / 猿喰山疑獄事件
filter.tag=[韩漫]  → 1000 hits  e.g. 公寓 / 兄弟同体 / 看不见听不见的爱
filter.meta_tags=[国漫]  → 0 hits  (don't use this axis)
```

## Plan when you come back

1. Edit `src/app/discover/[module]/page.tsx`:
   - Remove `comic: ["漫画", "小说"]` from `bangumiFormOptions`
   - Add `bangumiOriginOptions: Partial<Record<DiscoverModule, string[]>> = { comic: ["国漫", "日漫", "韩漫"] }`
   - In the JSX, replace the `<span>形式</span>` block (only when module is comic) with `<span>来源地</span>` chips that link to `buildDiscoverListHref(activeModule, vm.source, query.q, { ...filters, tag: origin })`.
   - Render an active-origin indicator + "其他/清除" reset chip.
2. Update OpenCLI README "Discover" callout to mention the new comic origin filter.
3. Smoke via opencli: `discover comic` (no filter), `discover comic --tag 国漫`, `discover comic --tag 日漫`, `discover comic --tag 韩漫`.

Backend already supports `--tag`, so the OpenCLI smoke needs no adapter change either.
