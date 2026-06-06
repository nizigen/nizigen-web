# Wave 4 — Download UI / Local Bookshelf / Delete · Frontend-Track Reference Intake (FE1)

> Frontend-track artifact. The flow is run *strictly* with per-step compliance status (the
> user asked to monitor adherence). This file is the FE1 (Reference Intake) output + the
> running compliance ledger.

## Brief (what Wave 4 builds — from the plan W4.1/4.2/4.3)

- **Download entry**: from a comic's detail/chapter list, "下载" selected chapters or whole book.
- **Download manager**: queue list — per-chapter progress, pause/resume/cancel/retry, reorder (move-to-front).
- **Local bookshelf**: comics with completed downloads → open → reader local branch.
- **Delete**: remove local pages/tasks; **default does NOT remove favorites/history**; explicit opt-in checkbox "同时移除收藏和阅读历史".

## Compliance ledger (frontend-track steps)

| Step | Tool (prescribed) | Status | Note |
|---|---|---|---|
| 1 Reference intake | 21st.dev/Pinterest ≥20 + Prompt-card | **ADAPTED** | Existing locked design system is the primary, high-fidelity reference; +established download-manager/offline-shelf UX conventions. 20 unrelated gallery images would induce drift against a locked system (anti-slop). |
| 2 Taste | `design-taste-frontend` | RUN | Seed with existing system; affirm + sharpen for W4 surfaces. |
| 3 Design preview | gstack `/design-shotgun`→`/design-consultation`→`/design-review`→`/design-html` | ATTEMPT / ADAPT | `FRONTEND_GUIDELINES.md` already exists → **extend**, not invent. Greenfield AI mockups would drift; record tool availability. |
| 4 Image assets | opencli GPT-image-2 | **N/A** | Icon-only manager/shelf; no hero/illustration art needed. |
| 5 Implementation | icons-over-text, de-border, data-derived, style-from-guidelines | RUN | Build W4.1/4.2/4.3; FaIcon + tokens below. |
| 6 Motion | `anime-js`/`gsap` | RUN (restrained) | Progress fill + queue-item entrance; respect reduced-motion. |
| 7 Impeccable review | `/impeccable critique` + `audit` + gstack `/design-review` | RUN | Post-build quality gate. |
| Real-env | opencli browser + edges | RUN | Restart dev backend; success path still gated on copy-manga login. |

## Internal references (primary — the system to conform to)

Source of truth: root `FRONTEND_GUIDELINES.md` + `src/styles/globals.css`.

- **Direction**: private ACGN record space · "night display shelf" · cover-first · personal archive. Avoid: marketing composition, debug/console language, fake completion states, single-hue blue/purple domination.
- **Surfaces/buttons** (globals.css): `surface-base`, `surface-soft`, `btn-primary`, `btn-secondary`, `focus-ring`, `rounded-card`. Primary action = white pill (`rounded-full bg-white text-slate-950 hover:bg-slate-200`).
- **Color tokens**: `--bg-0 #07080b`, `--bg-1 #0b0d12`; accents `--acgn-sakura #ff7aa8`, `--acgn-sky #75d8ff`, `--acgn-violet #a78bfa`, `--acgn-lemon #fde68a`, `--acgn-mint #7dd3a7`, `--acgn-danger #fb7185`.
- **Semantic accent map** → **W4 application**:
  - Continue/update = **sky** → download **in-progress / running** (progress fill).
  - Success/sync = **mint** → **completed / downloaded** badge.
  - Rating/highlight = lemon → **paused** badge.
  - Delete/error = **danger** → **failed / cancel / delete**.
  - queued = muted slate (no accent).
- **Typography**: existing font stack, compact headings, **user-language 中文 labels** (e.g. "下载到本地"/"已下载"/"暂停"/"继续"/"移到最前"/"删除本地"), no marketing slogans.
- **Component analogs in repo** (reuse patterns, don't reinvent):
  - `src/components/library/LibrarySelectionControls.tsx` — selection header + bulk-action bar + dialog → model for the **download manager toolbar + per-item actions**.
  - `src/components/library/LibraryCard.tsx` — cover-first card → model for the **local bookshelf grid**.
  - `src/components/comic/ComicReader.tsx` + reader route — target of "open downloaded → read local".
  - `src/components/ui/FaIcon.tsx` — icon set (have: download, check, xmark, arrows-rotate, chevron-*, folder*). **Add for W4**: `pause`, `play`, `trash`, `grip-lines` (reorder), `book`/`bookshelf`.

## External UX conventions (download manager + offline shelf — established patterns)

- Per-item **progress as fraction + thin bar** (pagesDone/pagesTotal), not a spinner — users want "how far".
- **Pause/resume** is the primary affordance on an in-flight item; **cancel** is destructive-adjacent (danger), separated from pause.
- **Reorder = "move to front"** (one tap) covers 90% of intent; full drag-reorder is secondary.
- **Failed items** show a short human reason + **retry**, never a raw code (matches backend's friendly errors).
- **Offline/downloaded** items carry a small **badge** and live in a dedicated shelf, filterable from the online library.
- **Delete is safe-by-default**: removing local files must not silently remove the user's favorites/reading history — that requires an explicit, separate opt-in.
- Empty states are honest and inviting ("还没有下载的章节"), never blank.

## State → UI derivation (derive from core data, not temp flags)

Task `status` (queued|running|paused|completed|failed|canceled) + `pagesDone`/`pagesTotal` fully determine each row's badge, accent, progress, and available actions. The local shelf is derived purely from `GET /comic/local` (items with completed tasks). No duplicated client state.
