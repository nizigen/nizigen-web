# Nizigen Frontend Guidelines

Date: 2026-05-31
Status: Active baseline for full-product optimization

## 1. Design Direction

Nizigen should feel like a private ACGN record space, not a generic dark dashboard.

Keywords:

```text
private collection space
update notebook
cover-first
light ACGN identity
night display shelf
personal archive
```

Do not use:

- Marketing landing-page composition.
- Debug/API console language as visible main UI.
- Large decorative blobs/orbs.
- Fake completion states or mock source results.
- Single-hue blue/purple domination.

## 2. Color Tokens

Keep the dark shell and existing background direction. Use semantic accents sparingly:

```css
--bg-0: #07080b;
--bg-1: #0b0d12;
--acgn-sakura: #ff7aa8;
--acgn-sky: #75d8ff;
--acgn-violet: #a78bfa;
--acgn-lemon: #fde68a;
--acgn-mint: #7dd3a7;
--acgn-danger: #fb7185;
```

Usage:

| Meaning | Accent |
|---|---|
| Continue/update | sky |
| Favorite/moment | sakura |
| Rating/highlight | lemon |
| Mine/identity | violet |
| Success/sync | mint |
| Delete/error | danger |

## 3. Typography

- Use the current font stack; do not add a new font dependency.
- Do not use negative letter spacing.
- Do not scale font size directly with viewport width.
- Page titles: clear and purposeful, not marketing slogans.
- Compact panels/cards: use compact headings, not hero-sized type.
- Replace implementation labels with user-language labels.

Examples:

| Avoid | Prefer |
|---|---|
| `content source config` | `从哪里找作品` |
| `axis=future` | `接下来要更新` |
| `media asset` | `截图素材` |

## 4. Components

- Use cover-first cards for works.
- Use stable aspect ratios for covers, grids, boards, and toolbars.
- No broken images. If no cover exists, render a module-colored placeholder with source initials or concise text.
- Use chips for status/source/rating, but keep them short.
- Use progress bars plus numbers for progress.
- Main action: one obvious primary action per surface.
- Secondary actions: menu, drawer, popover, or action sheet.
- Do not nest cards inside cards.
- Cards should generally keep radius at 8px or less unless existing local pattern requires otherwise.

## 5. Page Rules

Dashboard:

- Daily entry, not product hero.
- Show continuation, updates, recent moments, and quick routes.

Discover:

- Users should see works before source complexity.
- Default source groups: recommended, logged-in, more, advanced/experimental.
- Empty states must distinguish no result, login required, upstream failure, and unavailable capability.

Calendar:

- Update center, not a generic date picker.
- Week grid should read like an anime/comic update schedule.
- Empty state routes users to import trackable works.

Detail:

- Work archive plus private notebook.
- Cover/title/status and progress/rating/moment actions belong in the first screen.

Circle:

- Personal ACGN journal/share cards, not a social square.

Album:

- Material gallery, not a file list.

Mine:

- ACGN identity card.
- Avatar is file upload + preview.
- Copy must state Circle/public profile sync.

Settings:

- Quiet and controllable.
- Common settings first; advanced source/cloud/security controls separated.

## 6. Responsive Requirements

- Check 390x844 mobile for changed pages.
- Minimum important tap target: 44px height where practical.
- Text must not overflow buttons/cards; wrap or use constrained sizing.
- Mobile bottom nav must not overlap primary floating actions.
- Desktop and mobile must preserve the same product meaning even when layout changes.

## 7. Comic Download UI (Wave 4)

Extends §1-6 for the download manager, local bookshelf, and delete. Product/management UI inside
the locked dark shell — no landing-page composition. Reference: `design/refs/wave4-*.md`.

Status → accent + 中文 label (chips per §4; derive purely from task data):

| status | accent | chip | progress |
|---|---|---|---|
| queued | muted slate (no accent) | 排队中 | track only |
| running | sky | 下载中 | sky fill + `已下载/总页` |
| paused | lemon | 已暂停 | held fill + number |
| completed | mint | 已下载 | full or hidden |
| failed | danger | 失败 | friendly reason + 重试 |
| canceled | muted slate | 已取消 | — |

- **Download manager**: rows grouped by comic; row = chapter title + status chip + thin progress bar (with numbers, per §4) + icon actions. De-bordered, `divide-y` between rows; toolbar like `LibrarySelectionControls`. One primary action ("下载") per detail surface; row actions are icon buttons.
- **Row actions (icons over text, FaIcon)**: `pause` 暂停 · `play` 继续 · `xmark` 取消 · `arrows-rotate` 重试 · `grip-lines`/move 移到最前 · `trash` 删除. New FaIcon glyphs to add: `pause`, `play`, `trash`, `grip-lines`, `book`.
- **Local bookshelf**: cover-first grid (reuse `LibraryCard` aspect/placeholder rules), `已下载` mint chip + downloaded-chapter count. Empty state: "还没有下载的章节" routing to a comic's detail.
- **Delete**: danger-accented, **safe-by-default** — removes local pages/tasks only. Cascade to favorites/history requires an explicit, unchecked opt-in ("同时移除收藏和阅读历史").
- **States**: loading = skeleton rows (not spinner); error = inline friendly text + 重试; never a fake "completed".
- **Motion**: progress fill + subtle row entrance only; honor `prefers-reduced-motion`. No marquees/parallax.


