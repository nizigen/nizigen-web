# Detail Page Phase 3 — Handoff

**Date:** 2026-05-17
**Status:** Phase 1 + Phase 2 shipped on `main`. Phase 3 is **partially shipped** (3.1 mostly done), 3.2/3.3/3.4 pending.
**Goal of Phase 3:** Bring the detail page to feature parity with Bangumi's subject page (characters + related + image attachments on moments), then cache enrichment so each detail open stops costing 2× Bangumi roundtrips.

## Reality check (as of 2026-05-17)

- [x] 3.1 Characters basic pipeline already exists:
  - `backend/src/modules/detail/services/bangumi-detail-fetcher.ts` has `fetchBangumiCharacters()` and `fetchBangumiSubjectExtract()` (already pulling characters).
  - `backend/src/modules/detail/services/detail.service.ts` already returns `characters`.
  - `src/modules/detail/shared/api/detail-api.ts` + `src/modules/detail/shared/services/detail-service.ts` already carry `characters`.
  - `src/components/detail/DetailSharedFrame.tsx` already renders a `角色介绍` grid.
- [ ] 3.1 is not fully closed:
  - no “更多角色” outbound link to Bangumi subject page.
  - current cap/selection logic exists, but no explicit test coverage for role-priority + cap behavior.
- [ ] 3.2 Related subjects is still placeholder UI and no backend fetch.
- [ ] 3.3 Metadata cache enrichment not implemented (`ContentItem.metadata` still unused for detail enrichment).
- [ ] 3.4 Moment image attachments not implemented (schema/dto/repo/service/frontend all missing).

## What already shipped (don't redo)

| Commit | Scope |
|--------|-------|
| `90d5323` | Drop dead `形式` filter on comic discover page. Disproof of origin filter via Bangumi v0 (tag silently ignored). |
| `6c6f350` | Library home + category pages + DetailSharedFrame Bangumi-style layout, AppIcon unify (`public/icon.png` + `src/components/ui/AppIcon.tsx`). |
| `dad74fb` | DetailService enrichment: Bangumi `summary` + `episodes[]` rendered. Helper at `backend/src/modules/detail/services/bangumi-detail-fetcher.ts`. |

Audit & findings live in `docs/superpowers/findings/2026-05-17-library-detail-ui-audit.md` (P0/P1/P2 plan), `docs/superpowers/findings/2026-05-16-comic-origin-filter.md` (disproof).

## Phase 3 task list (updated)

### 3.1 Characters (real data) — finish remaining 20%

- Keep current extraction logic, but add the missing user-facing affordance:
  - show “更多角色” link in `角色介绍` section to `https://bgm.tv/subject/<subjectId>/characters`.
- Add targeted test(s) for:
  - “主角优先，最多 12 个”
  - fallback name / cv / avatar fields when missing.
- Preserve current best-effort contract (Bangumi failure must not break detail render).

### 3.2 Related subjects (real data)

- Backend: `fetchBangumiRelations(subjectId)` calling `GET /v0/subjects/{id}/subjects`.
- Response is an array of related subjects with a `relation` Chinese label
  (`主题歌`, `角色出演`, `前传`, `续集`, etc.) + small subject preview.
- Group by `relation`. Render as horizontal scrolling cards under `相关条目` placeholder.
- Frontend should degrade to hidden/empty section when no relations available (no fake rows).

### 3.3 Cache enrichment to `ContentItem.metadata`

Right now every detail open fires 2 Bangumi calls (~600ms–1s + risk of
rate-limit). Once 3.1/3.2 land that's 4 calls.

- Use existing `ContentItem.metadata Json?` column — no migration.
- On import (`POST /api/v1/discover/import`): when source=bangumi, attempt
  to fetch subject + episodes + characters + relations once and store as
  `{ bangumi: { fetchedAt, summary, totalEpisodes, episodes, characters, relations } }`.
- On `getDetail`: prefer cached payload when fetchedAt < 7 days. Fall through
  to live fetch only when stale or absent. Don't refresh inline — that
  re-introduces the slow path. Refresh policy can be a follow-up.
- Suggested shape (single key, forward compatible):
  - `metadata.bangumi = { fetchedAt, summary, totalEpisodes, episodes, characters, relations }`
- Guardrail:
  - cache write failure should not fail import; detail should still work with live fetch fallback.

### 3.4 Image attachments on moments

User wants notes that include captioned images. DB has `AlbumAsset` (already
storing user-uploaded images) and `AlbumReference` (asset ↔ folder/module).
Missing: a way to attach assets to a specific `ItemMoment` with caption + order.

- Add Prisma model:
  ```prisma
  model ItemMomentAttachment {
    id            String     @id @default(uuid()) @db.Uuid
    momentId      String     @map("moment_id") @db.Uuid
    assetId       String     @map("asset_id") @db.Uuid
    caption       String?
    order         Int        @default(0)
    createdAt     DateTime   @default(now()) @map("created_at") @db.Timestamptz(6)

    moment ItemMoment @relation(fields: [momentId], references: [id], onDelete: Cascade)
    asset  AlbumAsset @relation(fields: [assetId], references: [id], onDelete: Cascade)

    @@unique([momentId, assetId])
    @@map("item_moment_attachments")
  }
  ```
  And add inverse relations on `ItemMoment` + `AlbumAsset`.
- Migration: `prisma migrate dev --name add_item_moment_attachment`.
- Extend `CreateDetailMomentDto` with `attachments?: { assetId: string; caption?: string }[]`.
- Detail service creates `ItemMoment` + `ItemMomentAttachment[]` in a single
  `prisma.$transaction`.
- DetailVm.moments[i] gains `attachments?: { url, caption }[]`. SharedFrame
  renders a grid of thumbnails under each moment.
- Frontend moment editor (next step): a `<AlbumAssetPicker>` reusing
  existing `src/components/circle/CircleAlbumPicker.tsx` patterns.

## Recommended execution order

1. 3.2 relations first (smallest isolated delta, fastest value).
2. 3.3 cache second (largest perf/rate-limit gain, no schema migration).
3. 3.4 attachments last (migration + multi-layer writes).
4. 3.1 tail work (more-link + tests) can be batched with 3.2 UI pass.

## Acceptance checklist (must all pass)

- [ ] `角色介绍` shows real rows for Bangumi items and keeps working when Bangumi is down.
- [ ] `相关条目` shows grouped relation cards from `/v0/subjects/{id}/subjects`.
- [ ] Re-open the same detail page and verify enrichment reads cache first (no repeated full live roundtrips when cache fresh).
- [ ] Moment creation supports `attachments[]` and persists `caption + order`.
- [ ] Detail moments render thumbnail grid with captions.
- [ ] Existing detail writes (`progress/rating/moment/favorite`) remain green.

## File map for the next agent

| Phase 3 step | Files to touch |
|---|---|
| 3.1 characters | `backend/src/modules/detail/services/bangumi-detail-fetcher.ts` (tail polish/tests), `backend/src/modules/detail/services/detail.service.ts` (subject id passthrough if needed), `src/modules/detail/shared/api/detail-api.ts` (optional link field), `src/modules/detail/shared/services/detail-service.ts` (pipe through), `src/components/detail/DetailSharedFrame.tsx` (more-link render) |
| 3.2 relations | `backend/src/modules/detail/services/bangumi-detail-fetcher.ts`, `backend/src/modules/detail/services/detail.service.ts`, `src/modules/detail/shared/api/detail-api.ts`, `src/modules/detail/shared/services/detail-service.ts`, `src/components/detail/DetailSharedFrame.tsx` |
| 3.3 cache | `backend/src/modules/discover/services/discover.service.ts` (write on import), `backend/src/modules/detail/services/detail.service.ts` (read-with-staleness) |
| 3.4 attachments | `backend/prisma/schema.prisma` (model + relations), new migration, `backend/src/modules/detail/dto/detail-write.dto.ts`, `backend/src/modules/detail/repositories/detail.repository.ts`, `backend/src/modules/detail/services/detail.service.ts`, `src/components/detail/DetailSharedFrame.tsx`, new picker component |

> Note: This handoff previously said “Phase 3 not started”; that is outdated. Characters pipeline is already live, so avoid re-implementing it.

## How to bring the stack up fresh

```bash
# 1. Postgres (Docker Desktop must be running on Windows; pipe error means it isn't)
cd backend && docker compose up -d

# 2. Backend on :4000 — note: build first if schema/source changed
cd backend && npm run build && PORT=4000 node dist/main.js   # background

# 3. Frontend on :3000
npm run dev   # background, in repo root

# 4. opencli browser bridge — Chrome extension must be installed/connected
opencli doctor   # expect [OK] Extension: connected

# 5. Import a real Bangumi anime for the detail page to have something interesting
#    (the dev fallback UUID is what frontend SSR uses — see below)
NIZIGEN_USER_ID=11111111-1111-4111-8111-111111111111 \
opencli nizigen discover-import anime bangumi 10380 \
  --payload '{"title":"Steins;Gate","coverUrl":"https://lain.bgm.tv/r/400/pic/cover/l/d8/de/10380_VPCEm.jpg"}' -f json

# 6. Screenshot via opencli (replaces Playwright in this project)
opencli browser audit open "http://127.0.0.1:3000/detail/anime/<importedItemId>"
opencli browser audit screenshot --full-page --width 414 --height 896 .audit/<name>.png
```

## Known gotchas

- **Frontend SSR dev user UUID.** `src/lib/api/client.ts:getDevUserId()` falls
  back to `11111111-1111-4111-8111-111111111111` when `BACKEND_DEV_USER_ID`
  isn't a UUID. The opencli adapter's default `NIZIGEN_USER_ID=test_user_a`
  becomes a *different* user on the backend, so items imported via opencli
  with default settings aren't visible from the frontend. **Always import
  via `NIZIGEN_USER_ID=11111111-1111-4111-8111-111111111111`** or set
  `BACKEND_DEV_USER_ID` to match on the frontend.
- **HTTP_PROXY=10808 + localhost.** `curl` uses the proxy and gets 503/000
  on 127.0.0.1. Always pass `--noproxy '127.0.0.1'` or use the
  `mcp__plugin_context-mode_context-mode__ctx_execute` sandbox. opencli's
  `_lib.js` already bypasses for localhost.
- **Bangumi v0 silent-fail.** See
  `~/.claude/skills/bangumi-v0-api-pitfalls/SKILL.md`. POST search requires
  `keyword`; GET subjects ignores `tag`; `meta_tags` covers 60% of top
  manga. For characters/relations, the `GET /v0/subjects/{id}/{characters,subjects}`
  endpoints DO work — they're not the broken POST search path.
- **Open Design install.** `C:\GitHub\open-design` `pnpm install` died on
  the electron postinstall (200MB binary download timed out). Workaround:
  `ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/ npx pnpm@10.33.2 rebuild electron`.
  Not required for Phase 3 — Open Design is a reference-design generator,
  not an audit tool.
- **`detail.service.ts` enrichment is opportunistic.** Don't make it throw
  on Bangumi failure — silent fallback is the contract. Add the same
  pattern (try/catch around the new fetcher calls) for characters/relations.

## Suggested commit boundaries

- One commit per 3.1, 3.2, 3.3, 3.4 (small, atomic, easy to revert).
- For 3.4, split the migration commit from the dto/service/frontend
  commit so the migration is reviewable on its own.
