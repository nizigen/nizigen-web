# Wave 4 — Taste Direction (FE2 output, seeds FE3)

> Frontend-track Step 2. Tool: `design-taste-frontend`. **Compliance finding (logged):** that
> skill declares itself OUT OF SCOPE for dashboards / dense product UI / management surfaces
> (its top line + Section 13). Wave 4's core surfaces (download **queue manager**, **delete
> dialog**) are product/management UI. Per the skill's own Section 13 ("say so explicitly,
> apply only the parts that fit"), I inherit direction from the existing `FRONTEND_GUIDELINES.md`
> and apply only the skill's UNIVERSAL rules. This is faithful adherence, not a skip.

## Design Read (skill §0.B)

Reading this as: **in-app product / management UI** (comic download queue + offline bookshelf +
delete) for an existing logged-in user, inside a **LOCKED dark-ACGN design system** — **not** a
landing/portfolio page. Direction inherited from root `FRONTEND_GUIDELINES.md`; only the taste
skill's universal anti-slop / a11y / interactive-state rules apply.

## Dials (reasoned from the read, not baseline)

- **DESIGN_VARIANCE: 3** — conform to the app; symmetric list + cover grid. (Skill baseline 8 is for landing pages; explicitly overridden — product UI ≈ "trust-first/dense" preset.)
- **MOTION_INTENSITY: 2-3** — restrained: progress fill + subtle row entrance only; honor `prefers-reduced-motion`.
- **VISUAL_DENSITY: 5-6** — a manager with real per-item data (chapter, status, pages).

## 质感 / Material feel (inherited)

Matte dark (`--bg-0 #07080b` / `--bg-1 #0b0d12` surfaces), **soft** corners (`rounded-card`),
**low-chrome / de-bordered** (group with space + `divide-y`, not boxes), **cover-first** for the
shelf. Semantic accents only, per the existing map.

## Status → accent / badge / progress (derive from core data)

| status | accent | badge label (中文) | progress |
|---|---|---|---|
| queued | muted slate | 排队中 | track only |
| running | **sky** `#75d8ff` | 下载中 | sky fill, pagesDone/pagesTotal |
| paused | **lemon** `#fde68a` | 已暂停 | held fill |
| completed | **mint** `#7dd3a7` | 已下载 | full (or hidden) |
| failed | **danger** `#fb7185` | 失败 | + short reason + 重试 |
| canceled | muted slate | 已取消 | — |

## Per-surface treatment

1. **Download manager** — rows grouped by comic; each row = chapter title + status badge + thin
   real progress bar + icon actions (pause/resume/cancel/retry/move-to-front). De-bordered,
   `divide-y` between rows. Toolbar modeled on `LibrarySelectionControls`.
2. **Local bookshelf** — cover-first grid (reuse `LibraryCard`), `已下载` mint badge + chapter
   count; the existing "night display shelf" direction literally fits.
3. **Delete dialog** — danger-accented, **safe-by-default**: removes local pages/tasks only; an
   explicit unchecked opt-in "同时移除收藏和阅读历史" is required to cascade.

## Applicable taste-skill universal rules (enforced at build + FE7)

- Icons over text (FaIcon / Font Awesome); de-bordered; user-language 中文 labels.
- Full interactive states: loading (skeleton), empty ("还没有下载的章节"), error (friendly + retry), disabled.
- **ZERO em-dashes** anywhere; WCAG AA contrast on every badge/button/progress; tactile `:active`.
- Shape lock (one radius system), color lock (existing accents only), theme lock (dark only — app is dark).
- No fake completion states (already enforced by backend zero-page guard); decorative status dots only where they convey real state (status badges qualify).

## Not applicable (landing-page machinery — out of scope here)

Heroes, eyebrows, marquees, bento, scroll-hijack/pin, hand-rolled hero art, GPT-image-2 assets,
"trusted by" walls. None apply to an in-app manager/shelf.
