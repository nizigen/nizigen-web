# OpenCLI for nizigen-web

This directory wraps the nizigen-rebuild dev stack as an
[OpenCLI](https://github.com/jackwener/OpenCLI) adapter so agents and humans
can drive the backend through a uniform `opencli nizigen <command>` surface
instead of hand-rolling `curl` invocations.

## Layout

```
scripts/opencli/
├─ README.md           ← this file
├─ install.js          ← syncs adapter into ~/.opencli/clis/nizigen/
├─ api.sh / api.cmd    ← thin wrapper that injects env defaults
└─ clis/nizigen/       ← source of truth for all 44 adapter commands
   ├─ _lib.js          ← shared HTTP helper (proxy-safe localhost calls)
   ├─ health.js
   ├─ dashboard.js
   ├─ album*.js
   ├─ calendar*.js
   ├─ circle*.js
   ├─ detail*.js
   ├─ discover*.js
   ├─ library.js
   ├─ mine*.js
   ├─ providers*.js
   ├─ settings*.js
   ├─ share*.js
   ├─ thumb.js
   └─ metrics.js
```

## Install

1. Make sure OpenCLI itself is installed globally:
   ```bash
   npm install -g @jackwener/opencli
   opencli doctor    # only required if you also want browser-mode adapters
   ```
2. Sync the adapter into your OpenCLI home:
   ```bash
   node scripts/opencli/install.js          # copies clis/nizigen → ~/.opencli/clis/nizigen
   node scripts/opencli/install.js --link   # symlink (live edits) — uses junction on Windows
   node scripts/opencli/install.js --clean  # remove
   ```
3. Smoke-test (no servers needed for this — just registry validation):
   ```bash
   opencli validate nizigen
   opencli list | grep nizigen          # or: opencli list | findstr nizigen
   ```

## Environment

The adapter targets a local dev stack. Override via env vars when needed:

| Variable          | Default                  | Used for                                                                  |
|-------------------|--------------------------|---------------------------------------------------------------------------|
| `NIZIGEN_BACKEND` | `http://127.0.0.1:4000`  | NestJS backend base URL (all `/api/v1/...` requests).                     |
| `NIZIGEN_FRONTEND`| `http://127.0.0.1:3000`  | Next.js frontend base URL (used by `nizigen thumb`).                      |
| `NIZIGEN_USER_ID` | `test_user_a`            | Value injected as the `x-user-id` header on every backend request.        |

> The helper uses `node:http` directly so a global `HTTP_PROXY` / `HTTPS_PROXY`
> (e.g. `127.0.0.1:10808`) cannot reroute localhost traffic. You do **not**
> need to set `NO_PROXY=localhost,127.0.0.1` for this adapter.

Start the local stack before running write/read calls against the real backend:

```bash
# Backend (NestJS, port 4000)
cd backend && npm run dev

# Frontend (Next.js, port 3000) — only required for `nizigen thumb`
npm run dev
```

## Browser page smoke

Use `page-smoke.ps1` for repeatable opencli browser checks. Keep new visual/manual checks in the `$cases` array inside that script, so future runs do not require rewriting ad hoc `opencli browser ...` commands.

```powershell
# Run every stored page smoke case without screenshots
powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -NoScreenshot

# Run one case and save screenshots under C:\tmp\opencli-smoke
powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -Case mine-public-identity

# Override the frontend URL
powershell -ExecutionPolicy Bypass -File scripts\opencli\page-smoke.ps1 -BaseUrl http://127.0.0.1:3001
```

Current cases:

- `settings-layering`
- `library-organization`
- `mine-public-identity`

If the script reports `Browser Bridge extension not connected`, open Chrome with the OpenCLI Browser Bridge enabled, or run `opencli doctor` before retrying.

## Quick usage

```bash
# Pretty table (default in a TTY)
opencli nizigen health

# Machine-readable JSON — preferred for agents
opencli nizigen circle-list -f json

# YAML / CSV / Markdown
opencli nizigen settings -f yaml
opencli nizigen calendar -f csv > calendar.csv

# Discoverability
opencli nizigen --help
opencli nizigen album --help
opencli list -f json | jq '.[] | select(.site=="nizigen") | .command'

# Via the wrappers (sets env defaults for you)
./scripts/opencli/api.sh health
scripts\opencli\api.cmd circle-list -f json

# As a different dev user
NIZIGEN_USER_ID=test_user_b ./scripts/opencli/api.sh dashboard
```

## Command reference

> **Valid modules**: every `<module>` argument is one of `anime | comic | novel | game | goods | circle`.
> The backend stores `comic` (not `manga`); UI labels can localize freely to "漫画 / Manga / Comic".
> Visual novels live under `novel` — pass `--source vndb` to `discover novel` / `discover-import novel` to route through the VNDB adapter; default source for `novel` is `bangumi`.
> `circle` is a timeline module — accepted by `album-system` for the album↔circle-post linkage but rejected by `library`, `discover`, `discover-import`, `discover-imported`, and `detail`.

All 44 commands are LOCAL (strategy `local`, `browser: false`). All write
commands accept a `--data '<json>'` field for an arbitrary JSON payload
override when the typed positional arguments aren't enough.

### Health & meta

| Command                | Method | Path                       | Notes                                |
|------------------------|--------|----------------------------|--------------------------------------|
| `nizigen health`       | GET    | `/api/v1/health`           | Liveness probe. Public.              |
| `nizigen metrics`      | GET    | `/api/v1/health/metrics`   | Observability snapshot. Public.      |

```bash
opencli nizigen health -f json
opencli nizigen metrics -f json
```

### Dashboard

| Command            | Method | Path                  |
|--------------------|--------|-----------------------|
| `nizigen dashboard`| GET    | `/api/v1/dashboard`   |

```bash
opencli nizigen dashboard
opencli nizigen dashboard -f json
```

### Calendar

| Command                                    | Method | Path                                          |
|--------------------------------------------|--------|-----------------------------------------------|
| `nizigen calendar [--axis past\|future] [--date YYYY-MM-DD]` | GET  | `/api/v1/calendar`                            |
| `nizigen calendar-adjust <eventId> --occurAt <iso>`         | POST | `/api/v1/calendar/future/:eventId/adjust`     |
| `nizigen calendar-reset  <eventId>`                          | POST | `/api/v1/calendar/future/:eventId/reset`      |

```bash
opencli nizigen calendar --axis past --date 2026-05-16
opencli nizigen calendar-adjust 5dd1...uuid --occurAt 2026-06-01T09:00:00Z
opencli nizigen calendar-reset  5dd1...uuid
```

### Circle (timeline posts)

| Command                                                  | Method | Path                                       |
|----------------------------------------------------------|--------|--------------------------------------------|
| `nizigen circle-list`                                    | GET    | `/api/v1/circle/posts`                     |
| `nizigen circle-create <body> [--visibility v] [--data]` | POST   | `/api/v1/circle/posts`                     |
| `nizigen circle-delete <id>`                             | DELETE | `/api/v1/circle/posts/:id`                 |
| `nizigen circle-share  <id> [--data]`                    | POST   | `/api/v1/circle/posts/:id/share`           |

```bash
opencli nizigen circle-list -f json
opencli nizigen circle-create "hello world" --visibility public
opencli nizigen circle-create "advanced" --data '{"visibility":"public","tags":["a","b"]}'
opencli nizigen circle-delete post_123
opencli nizigen circle-share  post_123 --data '{"expiresInHours":24}'
```

### Share (public)

| Command                          | Method | Path                                         | Auth   |
|----------------------------------|--------|----------------------------------------------|--------|
| `nizigen share-get    <shareId>` | GET    | `/api/v1/share/circle/:shareId`              | Public |
| `nizigen share-revoke <postId>`  | POST   | `/api/v1/share/circle/post/:postId/revoke`   | User   |

```bash
opencli nizigen share-get demo-token
opencli nizigen share-revoke post_123
```

### Cloud providers (Baidu Netdisk / Quark)

| Command                                                         | Method | Path                                            |
|-----------------------------------------------------------------|--------|-------------------------------------------------|
| `nizigen providers`                                             | GET    | `/api/v1/providers/accounts`                    |
| `nizigen providers-auth   <providerType>`                       | POST   | `/api/v1/providers/auth/start`                  |
| `nizigen providers-poll   <providerType> <deviceCode>`          | POST   | `/api/v1/providers/auth/poll`                   |
| `nizigen providers-unlink <providerType>`                       | DELETE | `/api/v1/providers/accounts/:providerType`      |
| `nizigen providers-test   <providerType>`                       | POST   | `/api/v1/providers/accounts/:providerType/test` |
| `nizigen providers-files  <providerType> [--dir /]`             | GET    | `/api/v1/providers/accounts/:providerType/files`|

```bash
opencli nizigen providers
opencli nizigen providers-auth baidu -f json
opencli nizigen providers-poll baidu <device-code>
opencli nizigen providers-test baidu
opencli nizigen providers-files baidu --dir /apps/nizigen
opencli nizigen providers-unlink baidu
```

### Library

| Command                     | Method | Path                          |
|-----------------------------|--------|-------------------------------|
| `nizigen library <module>`  | GET    | `/api/v1/library/:module`     |

```bash
opencli nizigen library anime -f json
```

### Discover

| Command                                                            | Method | Path                                       |
|--------------------------------------------------------------------|--------|--------------------------------------------|
| `nizigen discover <module> [--q] [--source]`                       | GET    | `/api/v1/discover/:module`                 |
| `nizigen discover-imported <module> --source <s> --sourceItemId <i>` | GET  | `/api/v1/discover/:module/imported-item`   |
| `nizigen discover-import <module> <source> <sourceItemId> --payload <json>` | POST | `/api/v1/discover/import`              |

```bash
opencli nizigen discover anime --q "Steins;Gate" --source bangumi
opencli nizigen discover-imported anime --source bangumi --sourceItemId 9912
opencli nizigen discover-import anime bangumi 10380 --payload '{"title":"Steins;Gate","coverUrl":"https://..."}'
```

**Full import workflow** (end-to-end recipe):

1. **Search** — get a candidate `sourceItemId`:
   ```bash
   opencli nizigen discover anime --q "Steins;Gate" --source bangumi -f json
   ```
2. **Check** — confirm it's not already imported (`importedItemId: null`):
   ```bash
   opencli nizigen discover-imported anime --source bangumi --sourceItemId 10380 -f json
   ```
3. **Import** — POST the payload:
   ```bash
   opencli nizigen discover-import anime bangumi 10380 --payload '{"title":"Steins;Gate"}' -f json
   # → returns importedItemId + importRecordId
   ```
4. **Verify** — the new item shows up in your library:
   ```bash
   opencli nizigen library anime -f json
   ```

A duplicate `discover-import` of the same `(module, source, sourceItemId)` returns `HTTP_409 / DISCOVER_IMPORT_DUPLICATE` — this is intentional. Importing `circle` is rejected at the CLI layer (no HTTP roundtrip) — circle is a timeline-only module.

### Album

| Command                                                                 | Method | Path                                                          |
|-------------------------------------------------------------------------|--------|---------------------------------------------------------------|
| `nizigen album [--status active\|trashed\|all] [--cursor] [--limit]`   | GET    | `/api/v1/album/assets`                                        |
| `nizigen album-system <module> [itemId] [--limit]`                      | GET    | `/api/v1/album/assets/system/:module[/:itemId]`               |
| `nizigen album-overview`                                                | GET    | `/api/v1/album/assets/overview`                               |
| `nizigen album-folders`                                                 | GET    | `/api/v1/album/assets/folders`                                |
| `nizigen album-create  <storageKey> [--kind] [--data]`                  | POST   | `/api/v1/album/assets`                                        |
| `nizigen album-trash   <id>`                                            | POST   | `/api/v1/album/assets/:id/trash`                              |
| `nizigen album-restore <id>`                                            | POST   | `/api/v1/album/assets/:id/restore`                            |
| `nizigen album-purge   <id>`                                            | DELETE | `/api/v1/album/assets/:id/purge`                              |

```bash
opencli nizigen album --status active --limit 50 -f json
opencli nizigen album-system anime --limit 20
opencli nizigen album-system anime 9912
opencli nizigen album-overview
opencli nizigen album-create photos/2026/05/a.jpg --kind photo
opencli nizigen album-trash   asset_abc
opencli nizigen album-restore asset_abc
opencli nizigen album-purge   asset_abc
```

### Detail

| Command                                                       | Method | Path                                          |
|---------------------------------------------------------------|--------|-----------------------------------------------|
| `nizigen detail          <module> <id>`                       | GET    | `/api/v1/detail/:module/:id`                  |
| `nizigen detail-progress <module> <id> --data <json>`         | PATCH  | `/api/v1/detail/:module/:id/progress`         |
| `nizigen detail-rating   <module> <id> --rating <0-10> [--data]` | PATCH  | `/api/v1/detail/:module/:id/rating`         |
| `nizigen detail-favorite <module> <id> --favorite <true\|false>` | PATCH  | `/api/v1/detail/:module/:id/favorite`        |
| `nizigen detail-moment   <module> <id> --data <json>`         | POST   | `/api/v1/detail/:module/:id/moments`          |

```bash
opencli nizigen detail anime 9912
opencli nizigen detail-progress anime 9912 --data '{"episode":12}'
opencli nizigen detail-rating   anime 9912 --rating 9.5
opencli nizigen detail-favorite anime 9912 --favorite true
opencli nizigen detail-moment   anime 9912 --data '{"text":"finally watched ep 22"}'
```

### Mine (current user profile)

| Command                                       | Method | Path                            |
|-----------------------------------------------|--------|---------------------------------|
| `nizigen mine`                                | GET    | `/api/v1/mine/profile`          |
| `nizigen mine-patch          --data <json>`   | PATCH  | `/api/v1/mine/profile`          |
| `nizigen mine-share-policy   --data <json>`   | PATCH  | `/api/v1/mine/share-policy`     |
| `nizigen mine-favorites      --data <json>`   | PATCH  | `/api/v1/mine/favorites`        |
| `nizigen mine-scope          --data <json>`   | PATCH  | `/api/v1/mine/scope`            |
| `nizigen mine-share-preview`                  | GET    | `/api/v1/mine/share`            |

```bash
opencli nizigen mine -f json
opencli nizigen mine-patch        '{"nickname":"alice","bio":"hi"}'
opencli nizigen mine-share-policy '{"defaultVisibility":"private"}'
opencli nizigen mine-favorites    '{"modules":["anime","manga"]}'
opencli nizigen mine-scope        '{"discover":["bangumi"]}'
opencli nizigen mine-share-preview
```

### Settings

| Command                                            | Method | Path                  |
|----------------------------------------------------|--------|-----------------------|
| `nizigen settings`                                 | GET    | `/api/v1/settings`    |
| `nizigen settings-patch <section> <payloadJson>`   | PATCH  | `/api/v1/settings`    |

Sections: `general`, `appearance`, `notifications`, `dataBackup`,
`discoverSources`, `accountSecurity`, `cloudStorage`. The payload must contain
the **full** section state — the backend replaces, not deep-merges.

```bash
opencli nizigen settings -f json
opencli nizigen settings-patch general    '{"language":"zh-CN"}'
opencli nizigen settings-patch appearance '{"theme":"dark"}'
opencli nizigen settings-patch cloudStorage '{"defaultUploadLane":"normal","nsfwProvider":"baidu"}'
```

### Storage (frontend)

| Command                                  | Method | Path                                  |
|------------------------------------------|--------|---------------------------------------|
| `nizigen thumb <storageKey> [--out p]`   | GET    | `/api/v1/storage/<key>/thumbnail`     |

Hits the Next.js route in `src/app/api/v1/storage/[...parts]/route.ts`. Returns
metadata only by default; pass `--out path/to/file.jpg` to save the bytes.

```bash
opencli nizigen thumb photos/2026/05/a.jpg
opencli nizigen thumb photos/2026/05/a.jpg --out /tmp/a.jpg -f json
```

## Common flags (every command)

| Flag                | Effect                                                              |
|---------------------|---------------------------------------------------------------------|
| `-f, --format <fmt>`| `table` (TTY default), `yaml`, `json`, `plain`, `md`, `csv`         |
| `--trace <mode>`    | `off`, `on`, `retain-on-failure` — capture trace artifacts          |
| `-v, --verbose`     | Debug output and stack traces                                       |
| `-h, --help`        | Per-command help                                                    |

For agents, always pass `-f json` so output is machine-readable.

## Adding a new command

1. Pick a single endpoint to wrap.
2. Drop a `<command>.js` file in `scripts/opencli/clis/nizigen/`. Follow the
   shape of the closest existing command (e.g. `settings-patch.js` for a
   PATCH-with-section, `album.js` for a paginated list).
3. Re-run:
   ```bash
   node scripts/opencli/install.js
   opencli validate nizigen
   opencli nizigen <command> --help
   ```

Adapter contract (enforced by `opencli validate`):
- `columns` array must be **1:1** with the keys of each row returned by `func`.
- Strategy is always `Strategy.LOCAL`; `browser: false`.
- Only import from `@jackwener/opencli/registry`, `@jackwener/opencli/errors`,
  and the sibling `./_lib.js`. No third-party deps.

## Troubleshooting

| Symptom                                                            | Fix                                                                                              |
|--------------------------------------------------------------------|--------------------------------------------------------------------------------------------------|
| `code: NETWORK ... Backend unreachable`                            | Backend isn't running on port 4000. `cd backend && npm run dev`.                                 |
| `code: NETWORK ... connect ECONNREFUSED`                           | Same as above — clean error from `node:http`, proxy bypass is working.                            |
| `code: HTTP_401`                                                   | `x-user-id` header missing. Set `NIZIGEN_USER_ID` or check the dev auth guard.                    |
| `opencli list` doesn't show nizigen                                | Run `node scripts/opencli/install.js` again. Confirm `~/.opencli/clis/nizigen/` exists.           |
| Output goes through corporate proxy (HTTP_PROXY set)               | No action needed — `_lib.js` uses `node:http` directly to avoid the global undici proxy agent.    |
| `opencli validate` fails after editing a command                   | `columns` must match the keys of the row objects exactly, in the same order.                      |

## How this was wired

- All 12 backend NestJS controllers (`backend/src/modules/*/controllers/*.controller.ts`) live behind the global `api/v1` prefix configured in `backend/src/main.ts`.
- The auth guard reads `x-user-id` from request headers (`backend/src/common/guards/auth.guard.ts`); the adapter injects `NIZIGEN_USER_ID` (default `test_user_a`) on every call.
- The only frontend API route is `src/app/api/v1/storage/[...parts]/route.ts`; that's what `nizigen thumb` hits.
