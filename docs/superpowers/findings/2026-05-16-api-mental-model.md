# API Mental-Model Fixes — Findings Baseline

**Date:** 2026-05-16
**Plan:** [`docs/superpowers/plans/2026-05-16-api-mental-model-fixes.md`](../plans/2026-05-16-api-mental-model-fixes.md)
**Status:** Phases A–D shipped on `main`. Recorded post-fix OpenCLI sweep below.

## Sweep — before vs after

All probes via the local OpenCLI adapter against a dev backend on `:4205`, dev user `test_user_a`.

### Validation hardening (Phase A)

| Probe                                                          | Before                        | After                          |
|----------------------------------------------------------------|-------------------------------|--------------------------------|
| `GET /library/manga`                                           | 500 `INTERNAL_ERROR`          | 400 `INVALID_MODULE: …`        |
| `GET /library/book` / `tv` / `movie` / `vn` (pre-vn)           | 500 + backend listener wedges | 400 `INVALID_MODULE`           |
| `POST /discover/import` with `module: "manga"`                 | 500                           | 400 `VALIDATION_FAILED`        |
| `PrismaClientValidationError` propagation                       | opaque `INTERNAL_ERROR`       | 400 `VALIDATION_FAILED`        |
| `PrismaClientKnownRequestError P2002` propagation              | opaque 500                    | 409 `CONFLICT`                 |
| `PrismaClientKnownRequestError P2025` propagation              | opaque 500                    | 404 `NOT_FOUND`                |

### OpenCLI adapter gaps (Phase B)

| Gap                                                               | Resolution                                                                                       |
|-------------------------------------------------------------------|--------------------------------------------------------------------------------------------------|
| `POST /api/v1/discover/import` had no `opencli` command            | added `nizigen discover-import <module> <source> <sourceItemId> --payload <json>`              |
| `discover-imported` returned `{itemId, imported, title}` (lossy)   | now returns the backend shape: `{module, source, sourceItemId, importedItemId: string\|null}`   |
| `:module` args were free-form strings                              | every command got `choices: [anime,comic,novel,game,goods,vn,(circle for album-system only)]`    |
| `library manga` produced 500 from backend                          | rejected at OpenCLI before any HTTP, with `Argument "module" must be one of: …` ARGUMENT error  |

### `ModuleType` semantic cleanup (Phase C)

| Concern                                              | Resolution                                                                                                                  |
|------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------|
| `circle` accepted by `library` / `discover` / `detail` | New `ParseContentModulePipe` rejects `circle` with `UNSUPPORTED_MODULE_FOR_DISCOVERY` while base `ParseModulePipe` still lets `album/assets/system/circle/:postId` through (album↔post FK linkage). |
| `defaultSourceForModule(goods) === "bangumi"` (wrong) | Changed to `"image-search"` (the actual goods source).                                                                       |
| `VndbAdapter` injected but `vn` not in `ModuleType`   | `vn` added to the enum via migration `add_vn_to_module_type`, mapped to source `"vndb"`.                                     |
| `comic` vs `manga` naming                            | Kept `comic`; documented as "Comic / Manga / 漫画" in OpenCLI README. UI labels can localize freely.                          |

### Discover empty-query consistency (Phase D)

| Module     | Before (no `q`) | After (Policy A — image-search stub baseline) |
|------------|----------------|------------------------------------------------|
| `anime`    | 0 rows          | 30 (real Bangumi trending; baseline if empty) |
| `comic`    | 0 rows          | 30                                              |
| `novel`    | 30 rows         | 30                                              |
| `game`     | 0 rows          | 12 (Steam) / image-search fallback             |
| `goods`    | 30 rows (wrong source) | 6 (image-search baseline)                |
| `vn`       | n/a            | 1 (VNDB or image-search fallback)              |

Net: opening any Discover module tab in the UI now always sees ≥1 row, regardless of which adapter is configured.

## Locked design decisions

- `ModuleType` is **closed**: `anime | comic | novel | game | goods | circle`. New content types require a migration plus an audit of every hardcoded `IsIn`/literal-union list (see commit `feat(module-type): add vn to enum, wire VNDB as default source` and the follow-up `feat(module-type): fold vn into novel + VNDB as opt-in source` for the full list).
- Visual novels are **part of `novel`**, not a separate module. The Discover UI surfaces them by passing `--source vndb` (`opencli nizigen discover novel --source vndb` → routes to the VNDB adapter). Default source for `novel` is `bangumi`.
- `circle` stays in the enum because `album_references.module` / `album_folders.module` / `circle_media.module` can FK to it; but it is **not** a content-discoverable module. Adding any future content surface that needs an enum value must also decide whether to use `ParseModulePipe` (allows circle) or `ParseContentModulePipe` (rejects circle).
- Empty Discover queries return the image-search stub baseline by design (Policy A). If/when the UI gates the request behind explicit user input, this can be flipped to Policy B (`return []`) by removing the `fallbackTrending` call sites.

## How to reproduce

```bash
# 1. bring up the stack
docker compose -f backend/docker-compose.yml up -d
cd backend && PORT=4205 npm run dev &

# 2. install + validate the OpenCLI adapter
node scripts/opencli/install.js
opencli validate nizigen

# 3. sweep
NIZIGEN_BACKEND=http://127.0.0.1:4205 opencli nizigen health -f json
NIZIGEN_BACKEND=http://127.0.0.1:4205 opencli nizigen library vn -f json
NIZIGEN_BACKEND=http://127.0.0.1:4205 opencli nizigen discover-import vn vndb test-1 \
  --payload '{"title":"Smoke"}' -f json
NIZIGEN_BACKEND=http://127.0.0.1:4205 opencli nizigen library vn -f json   # expect 1 row

# 4. integration tests
cd backend && PORT=4205 node tests.unit.mjs
# 11 tests pass; ParseModulePipe / ParseContentModulePipe / defaultSourceForModule covered.
```

## Known follow-ups (not blockers)

- `runDiscoverScenario` in `tests.integration.mjs` requires reachable Steam (api.steam* via the dev network). In environments behind a corporate `HTTP_PROXY` it returns empty hits; the scenario then throws `discover search failed: 200 {"data":[]}`. The OpenCLI adapter's `_lib.js` already bypasses `HTTP_PROXY` for localhost via `node:http`; the backend's adapter `fetch()` calls do not. Fix by either (a) unsetting `HTTP_PROXY` for the integration runner, or (b) wiring the adapters through an `undici.Agent` that bypasses proxy for selected hosts.
- Frontend pages (`src/app/library/[category]/page.tsx`, `src/app/discover/[module]/page.tsx`, etc.) still hardcode the old 5-module list. They render anime/comic/novel/game/goods as nav tabs but won't expose `vn` until updated. Backend is ready; this is a UI rollout task.
