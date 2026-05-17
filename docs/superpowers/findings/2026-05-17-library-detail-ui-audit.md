# Library + Content Detail — Visual Audit

**Date:** 2026-05-17
**Pages audited (live screenshots in `.audit/`):**
- `/library` → `.audit/library-home.png`
- `/library/anime` → `.audit/library-anime.png`
- `/detail/anime/cfe3a8be-2a79-450d-a181-3c9a5e6cc52c` → `.audit/detail-anime.png`

**Method:** gstack `design-review` style visual QA. No code change yet.

---

## Headline

The library and detail flows are **functional but design-incomplete**. Severity-1
issues fall into three buckets:

1. **Dev-artifact leakage** — placeholders like "写入表单（Phase 5.1）" and a
   bulleted "Anime 语义" technical doc render in production. Reads as AI slop.
2. **No visual identity** — pure gray-on-dark-slate. Zero accent color, zero
   illustration, zero typography flourish. Nothing on screen says "二次元/ACG app";
   could be a logistics dashboard.
3. **Mental-model gaps** — category names are bare English (`Anime` / `Comic`),
   detail page has no hero cover, ratings have 5 separate controls, and `circle`
   leaks into `/library` despite being timeline-only per Phase C decision.

Below: issue-by-issue, file-pointed, with proposed fix scope. Then a recommended
direction for the visual style.

---

## /library home — `src/app/library/page.tsx`

**Screenshot:** `.audit/library-home.png`

| # | Severity | Issue | Fix direction |
|---|----------|-------|---------------|
| L1 | P0 | Every card has **identical copy** "进去看看最近在追的、看完的，或者把高分作品翻出来重看。" repeated 6 times. Pure AI-template residue. | Replace per-module body with the actual top item in that module (cover thumb + title) OR drop the body and lean on count + cover collage. |
| L2 | P0 | `circle` shown as a library category (count 0). Per Phase C this should be excluded. | Filter out `circle` from the category list in `getCategoryCards`. |
| L3 | P1 | Module title cards say `Anime` / `Comic` / `Novel` (English, also uppercase initial) while page title says "内容库". Inconsistent. | Use `moduleLabels` map: anime → 动画, comic → 漫画, novel → 小说, game → 游戏, goods → 周边. |
| L4 | P1 | No covers / no thumbnails. Each card is plain text on a dark slate panel. Doesn't read as a content library. | Each category card should show a 3-up cover collage of recent items (or a stacked-fan illustration if 0–1 items). |
| L5 | P2 | Counts ("已收进来 X 项") rendered as small body text — easy to miss. | Promote to a chip/badge with the number in display font; explicit empty state when count = 0. |
| L6 | P2 | Bottom tab nav covers the last card (`circle`). Once L2 is fixed this disappears, but verify nav uses `safe-area-inset-bottom`. | Add `pb-[env(safe-area-inset-bottom)] mb-20` or equivalent footer offset. |

---

## /library/anime — `src/app/library/[category]/page.tsx`

**Screenshot:** `.audit/library-anime.png`

| # | Severity | Issue | Fix direction |
|---|----------|-------|---------------|
| C1 | P0 | Filter chips packed into 5 rows at the very top (sort / status / 风格 / 评分 / 年份) before any content. ~ 50% of mobile viewport spent on chips before user sees a single cover. | Collapse all filters behind a single "筛选" pill that opens a bottom sheet (or sticky chip strip that's one row tall + horizontal scroll). |
| C2 | P0 | Empty bottom sections rendered: "这类里我最喜欢的 10 项" + "这类里评分靠后的 10 项" with bare `list` and no content. | Hide these sections when the underlying list is empty. Render the "evidence" only when there's enough data (e.g. ≥3 rated items). |
| C3 | P1 | Last card (`鬼人 #1`) has **no cover image** — leaves a tall blank panel above the meta text. | Add a graceful no-cover state: monochrome gradient placeholder with the title's first character + module emoji. |
| C4 | P1 | Cards are full-width single-column. On 414×896 viewport this wastes half the screen and feels like a list, not a gallery. | 2-up grid for mobile (`grid-cols-2`), 3-up for tablet, with `aspect-[3/4]` covers (anime poster ratio). Use the existing pattern from `DiscoverResultCard`. |
| C5 | P1 | Meta text below cards is 3 separate lines: 「看到这里：未开始 / 当前状态：planned / 我的评分：--」. All gray, no hierarchy. | Compress: status icon + progress bar (or `0/--` chip) on first line; rating star + value on second; drop the labels. |
| C6 | P2 | No filter chip "active" state visible — every chip is the same border style whether selected or not. Hard to tell what's filtered. | Active chip uses rose-500 background (already a token in discover page); inactive uses `bg-white/6`. |
| C7 | P2 | Two title rows in each card (heading + img alt text both rendered as text under the cover). | Remove the duplicated title `<p>` under the heading. |

---

## /detail/anime/[id] — `src/app/detail/[module]/[id]/page.tsx`

**Screenshot:** `.audit/detail-anime.png`

| # | Severity | Issue | Fix direction |
|---|----------|-------|---------------|
| D1 | **P0** | **No hero cover.** Page opens with text title + Japanese subtitle on a gray panel. This is the #1 thing breaking the "二次元 app" mental model — Bilibili / Bangumi / Anilist / MAL all lead with a full-bleed cover. | Add `<section>` with backdrop-blur cover (16:9 portrait crop), title overlaid bottom-left, score chip top-right. |
| D2 | **P0** | **"写入表单（Phase 5.1）"** section title visible in production. Below it `current` / `total` / `unit` / `status` rendered as bare HTML form fields. | Delete the entire `<section>`. The proper progress and rating editors are already above. This is dev scaffolding that never got removed. |
| D3 | **P0** | **"Anime 语义"** bullet list ("进度单位: episode，支持 -1/+1 与手动输入" etc.) — internal documentation visible to end users. | Delete this `<section>`. Spec belongs in docs, not UI. |
| D4 | P0 | **5 controls for "set my rating"**: slider + spinbutton + `进度加一` link + `评分加 0.1` link + 保存 Rating button. User can't tell what's the primary action. | Keep one: a 0–10 slider with live preview, autosave on release. Drop the "+0.1" button and the form-style "保存 Rating". |
| D5 | P1 | "加入收藏" and "回到这一类" are visually identical gray chips top-right. Primary action (favorite) looks the same as nav (back). | Favorite → rose-500 filled heart with state toggle; back → top-left chevron in the standard place (or remove if a global back bar exists). |
| D6 | P1 | "这一刻的感想" section has only a "记下一句" button + empty `<ul>`. No empty-state copy, no example. | Empty state: gray rounded box with "还没有想法记录" + clear CTA, then plus-icon button. |
| D7 | P2 | Meta row "当前状态: planned 看到这里: 未开始 我的评分: -- 还没收进收藏 来源: bangumi" is comma-soup. | Pill row: status chip · progress chip · rating chip · source chip. Use icons. |
| D8 | P2 | URL-encoded query-string actions like `?action=set-favorite-true` are React-Server-Action workarounds, but they make Back-button behavior weird. | Already a server-action design choice; document the trade-off but no immediate change. |

---

## Cross-cutting

| # | Issue | Fix direction |
|---|-------|---------------|
| X1 | **No accent color** anywhere outside the discover page's rose-500 active chips. Everything is `slate-*` and `white/N`. | Pick a 2-color accent system: rose-500 + a soft violet (e.g. `#a78bfa`) and apply consistently to active states, primary CTAs, and hero highlights. |
| X2 | **Single font** (system sans). No display font for headings. Headings just bumped to `text-2xl/3xl font-semibold`. | Add a display font for h1 (e.g. `Zhi Mang Xing` for Chinese cursive feel, or `Klee` for school-notebook feel). Keep body as system sans. |
| X3 | **Zero illustrations / stickers / emoji** in empty states and category cards. ACG apps lean heavily on illustrated empty states ("no items" → cute character with speech bubble). | Add 4–6 SVG illustrations for: empty library category, empty moments, no cover fallback, no rating yet, no friends yet, no provider linked. |
| X4 | **No rounded-corner consistency** — cards use `rounded-2xl`, chips use `rounded-full`, buttons use mixed. | Pick one scale: `rounded-2xl` for cards, `rounded-xl` for inputs, `rounded-full` for chips. Document in a `tokens.md`. |
| X5 | **No skeleton loaders** — pages render with text + cover-less placeholders for missing items. | Add `<Skeleton>` component for cover, title, meta rows; use during SSR-streaming. |
| X6 | **No motion / transitions** — links and chips snap on click. ACG audience expects micro-interactions (hover lift, tap scale, cover parallax). | Wire up `transition-transform hover:scale-[1.02] active:scale-[0.98]` on cards; consider `framer-motion` for hero. |

---

## Direction proposal: "modern 二次元 reader"

Not vaporwave, not chibi, not k-on cute — a clean **modern 二次元 reader** aesthetic
inspired by Bilibili Anime / WAVE / Bookwalker JP:

- **Color**
  - Bg: deep ink `#0f0a1a` (current `slate-950` ≈ OK)
  - Surface: violet-tinted `#1a1330`
  - Primary accent: rose-500 `#f43f5e` (already in use, keep)
  - Secondary accent: soft violet `#a78bfa`
  - Highlight: lemon-yellow `#fde68a` for ratings ≥ 9.0
- **Typography**
  - h1 / hero: `font-display` — `Klee One` or `Zhi Mang Xing` for Chinese display feel
  - h2/h3: system sans semibold
  - Body: system sans
- **Imagery**
  - Cover-first everywhere. Every list item, every detail page, every category card.
  - Soft `backdrop-blur-xl` + `bg-gradient-to-b from-transparent via-black/40 to-black/80` overlays over hero covers for readable text.
- **Components**
  - Cards: `rounded-2xl border-white/8 bg-surface shadow-[0_8px_30px_-12px_rgba(244,63,94,0.25)]` (subtle rose shadow)
  - Chips: filled rose for active, ghost for inactive
  - Stickers: 4–6 reusable SVG illustrations for empty states (kawaii but minimal, not aggressively cute)

This direction does **not** require a font license — Google Fonts has `Klee One`
free. The SVGs need either commissioning or using a CC0 set like
[ouch.pics](https://icons8.com/illustrations) (commercial license — verify).

---

## Recommended fix order

**P0 (do this week, no design system overhaul needed):**
1. D2 + D3 — delete dev-artifact sections in detail page (`写入表单` + `Anime 语义`). 10-line delete each.
2. D1 — add hero cover section. Reuse existing cover URL from item meta.
3. L1 + L2 — drop the repeated copy + filter circle out of `/library`.
4. C2 — hide empty bottom sections in `/library/[category]`.

**P1 (visual identity sprint, ~3 days):**
5. X1 — accent color system + apply to detail/library
6. C4 + C5 — 2-up grid + compact meta for category pages
7. D4 — collapse rating controls to one slider
8. L3 + L4 — localize module names + add cover collage to library cards

**P2 (polish, post-P1):**
9. X2 — display font for h1
10. X3 — empty-state illustrations
11. X6 — micro-interactions

---

## Open Design integration

Open Design is installed at `C:\GitHub\open-design`. Use it as a **reference
generator**, not an auditor (the `design-review` skill there is a stub pointing
to gstack — which we already used above).

Workflow when ready:
1. `cd C:\GitHub\open-design && pnpm tools-dev run web` → daemon spawns, web UI opens.
2. In the picker, select skill `mobile-app` + design system `expressive` (or
   `xiaohongshu` for warm-feed feel).
3. Brief: "二次元 ACG 内容库 / 内容详情页 — 中文界面 ..." (paste 1–2 of these audit issues as constraints).
4. The agent generates a single-page HTML reference. Save to `.audit/reference-*.html`.
5. **Don't auto-port the HTML to TSX.** Use it as visual target only — pick tokens, layouts, motion cues, then re-write in our existing component library.

There is no anime-themed `DESIGN.md` shipped with Open Design (verified: 0 hits
on anime/manga/kawaii/sakura/otaku in 148 entries). If we want a strict 二次元
preset, the next step is to author `design-systems/nizigen/DESIGN.md` ourselves
using the 9-section schema, then commit it back.
