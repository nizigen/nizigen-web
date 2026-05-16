# API Mental-Model Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the gap between the backend `/api/v1/*` surface and what a real user expects when discovering, importing, and managing content modules (anime/comic/novel/game/goods/circle).

**Architecture:** Four-phase incremental fix. Phase A stops the backend from crashing on bad input (controller-level enum validation + Prisma error mapping). Phase B fills holes in the local OpenCLI adapter (`scripts/opencli/clis/nizigen/`) so the same surface is fully drivable from the CLI. Phase C cleans up `ModuleType` design ambiguity (`circle`/`goods` semantics, missing `vn`, default-source mapping). Phase D unifies the Discover endpoint's empty-query behavior so it returns predictable "trending" output across modules instead of 0 rows on some and 30 on others.

**Tech Stack:** NestJS 11 (controllers + DI + filters), Prisma 6 (`ModuleType` enum + repository), class-validator (`ParseEnumPipe`), node:test (`backend/tests/unit/*.mjs`), node-based integration scenarios (`backend/tests/integration/*.mjs`), OpenCLI 1.7 (LOCAL strategy adapters in `~/.opencli/clis/nizigen/`).

---

## Findings: What the OpenCLI sweep uncovered

Live sweep against backend on `:4100` (`opencli nizigen <command> -f json`):

| # | Severity | Where                                                                   | Symptom                                                                                                                                | Expected                                                                                |
|---|----------|-------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------|
| 1 | 🔴 CRITICAL | `LibraryController.listByModule` + `DiscoverController.search`         | `GET /library/manga` (or `book`, `tv`, `movie`, `vn`) → **500 INTERNAL_ERROR** because Prisma rejects the unknown enum value mid-query | Should return **400 BAD_REQUEST** with a clean message naming the invalid value         |
| 2 | 🔴 CRITICAL | NestJS process                                                          | After ~5 INTERNAL_ERROR responses the backend stops responding (TCP listener wedges, port becomes "ghost")                            | Single bad request must not propagate beyond the request lifecycle                      |
| 3 | 🟠 HIGH    | `HttpErrorFilter`                                                       | Any non-`HttpException` thrown by Prisma / adapters becomes opaque `INTERNAL_ERROR` with no hint about the real cause                  | At minimum `PrismaClientValidationError` → 400; `PrismaClientKnownRequestError` → 409/404 |
| 4 | 🟠 HIGH    | `ModuleType` enum                                                       | `circle` and `goods` sit alongside content modules but behave differently in every endpoint                                            | Either remove from enum or document semantics explicitly                                |
| 5 | 🟠 HIGH    | `DiscoverService.adaptersBySource`                                      | `VndbAdapter` is injected and registered (`source: "vndb"`) but no `ModuleType.vn` exists, so the adapter is unreachable               | Add `vn` to the enum OR remove the adapter                                              |
| 6 | 🟡 MEDIUM  | `defaultSourceForModule`                                                | `goods → bangumi` and `circle → default(bangumi)` make no semantic sense (Bangumi doesn't have goods/timeline data)                    | Map `goods` → `image-search`, exclude `circle` entirely                                 |
| 7 | 🟡 MEDIUM  | `GET /api/v1/discover/:module` (no `q`)                                 | Inconsistent default feed: `anime/comic/game` return **0 rows**, `novel/goods/circle` return **30 rows** (mix of Bangumi + stub data) | Pick one strategy: either every supported module has a default "trending" list, or none do and the UI gates the request |
| 8 | 🟢 LOW     | OpenCLI adapter `scripts/opencli/clis/nizigen/`                         | No `discover-import` command despite BE having `POST /api/v1/discover/import` (caught while sweeping)                                  | Add `discover-import.js` command                                                        |
| 9 | 🟢 LOW     | OpenCLI adapter `discover-imported.js`                                  | Returns columns `itemId / imported / title`; BE returns `{importedItemId: string\|null}`                                              | Match BE shape: column `importedItemId` with `null` when not imported                   |
| 10 | 🟢 LOW    | OpenCLI adapter `library.js`, `discover.js`, `album-system.js`, `detail*.js`, `discover-imported.js` | `--help` shows `<module>` as free-form string; no enum hint, so users guess `manga` → 500                                              | Constrain via `choices: ['anime','comic','novel','game','goods','circle']`              |

> Findings #1/#2 are the same root cause but I'm calling them out separately because the wedged-listener side effect ate a development hour and may bite again. See Task A1 + A4.

---

## File Structure

### Created
- `backend/src/common/pipes/parse-module.pipe.ts` — single source of truth for validating `:module` path params (used by Library, Discover, AlbumAssets-system, Detail).
- `backend/tests/integration/validation.mjs` — new scenario exercising 400-on-bad-module across every `:module` route.
- `scripts/opencli/clis/nizigen/discover-import.js` — missing OpenCLI command.
- `docs/superpowers/findings/2026-05-16-api-mental-model.md` — archived copy of the findings table for future agents (read-only record).

### Modified
- `backend/src/modules/library/controllers/library.controller.ts` — apply pipe to `:module`.
- `backend/src/modules/discover/controllers/discover.controller.ts` — apply pipe to `:module`, validate the body's `module` field too.
- `backend/src/modules/album/controllers/album.controller.ts` — apply pipe to `system/:module[/:itemId]`.
- `backend/src/modules/detail/controllers/detail.controller.ts` — apply pipe to `:module`.
- `backend/src/modules/discover/dto/discover-import.dto.ts` — switch from `IsIn(...string list...)` to `IsEnum(ModuleType)`.
- `backend/src/common/filters/http-error.filter.ts` — map `PrismaClientValidationError` → 400, `PrismaClientKnownRequestError` codes → 409/404, keep 500 as last-resort with traceId.
- `backend/src/modules/discover/services/discover.service.ts` — fix `defaultSourceForModule` mapping; gate Discover behavior for `circle` (Phase C decides removal).
- `backend/src/modules/discover/adapters/stub-adapters.ts` — `defaultSourceForModule` body.
- `backend/prisma/schema.prisma` — Phase C may add `vn` or remove `circle`/`goods` (gated on user decision; see Task C0).
- `scripts/opencli/clis/nizigen/discover-imported.js` — fix column shape.
- `scripts/opencli/clis/nizigen/library.js` — add `choices` to `module` arg.
- `scripts/opencli/clis/nizigen/discover.js` — add `choices` to `module` arg.
- `scripts/opencli/clis/nizigen/album-system.js` — add `choices` to `module` arg.
- `scripts/opencli/clis/nizigen/detail.js` + `detail-progress.js` + `detail-rating.js` + `detail-favorite.js` + `detail-moment.js` — add `choices`.
- `scripts/opencli/README.md` — document `discover-import`; refresh module choices in command reference.

### Touched by tests only
- `backend/tests.integration.mjs` — add `runValidationScenario` import + call.

---

## Phase A — Validation hardening (stops 500 crashes)

**Goal:** Every `:module`-bearing route returns 400 (not 500, not crash) for invalid module strings.

### Task A1: Create the shared `ParseModulePipe`

**Files:**
- Create: `backend/src/common/pipes/parse-module.pipe.ts`
- Test: `backend/tests/unit/parse-module.mjs` (new)

- [ ] **Step 1: Write the failing unit test**

Create `backend/tests/unit/parse-module.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import pipePkg from "../../dist/common/pipes/parse-module.pipe.js";

const { ParseModulePipe } = pipePkg;

const meta = { type: "param", data: "module" };

test("ParseModulePipe accepts every ModuleType value", () => {
  const pipe = new ParseModulePipe();
  for (const v of ["anime", "comic", "novel", "game", "goods", "circle"]) {
    assert.equal(pipe.transform(v, meta), v);
  }
});

test("ParseModulePipe rejects unknown values with BAD_REQUEST", () => {
  const pipe = new ParseModulePipe();
  assert.throws(
    () => pipe.transform("manga", meta),
    (err) => err.status === 400 && /INVALID_MODULE/.test(err.message)
  );
});

test("ParseModulePipe rejects non-string input", () => {
  const pipe = new ParseModulePipe();
  assert.throws(() => pipe.transform(undefined, meta), (e) => e.status === 400);
});
```

Add the import to `backend/tests.unit.mjs`:

```js
import "./tests/unit/parse-module.mjs";
```

- [ ] **Step 2: Run; expect failure (module not built yet)**

```bash
cd backend && npm run build && node tests.unit.mjs
```

Expected: `Cannot find module '...dist/common/pipes/parse-module.pipe.js'`.

- [ ] **Step 3: Implement the pipe**

Create `backend/src/common/pipes/parse-module.pipe.ts`:

```ts
import { ArgumentMetadata, BadRequestException, Injectable, PipeTransform } from "@nestjs/common";
import { ModuleType } from "@prisma/client";

const ALLOWED = new Set<string>(Object.values(ModuleType));

@Injectable()
export class ParseModulePipe implements PipeTransform<unknown, ModuleType> {
  transform(value: unknown, _metadata: ArgumentMetadata): ModuleType {
    if (typeof value !== "string" || !ALLOWED.has(value)) {
      const allowed = [...ALLOWED].join(", ");
      throw new BadRequestException(
        `INVALID_MODULE: "${String(value)}" is not one of [${allowed}]`
      );
    }
    return value as ModuleType;
  }
}
```

- [ ] **Step 4: Build + run; expect PASS**

```bash
cd backend && npm run build && node tests.unit.mjs
```

Expected:
```
✔ ParseModulePipe accepts every ModuleType value
✔ ParseModulePipe rejects unknown values with BAD_REQUEST
✔ ParseModulePipe rejects non-string input
```

- [ ] **Step 5: Commit**

```bash
git add backend/src/common/pipes/parse-module.pipe.ts backend/tests/unit/parse-module.mjs backend/tests.unit.mjs
git commit -m "feat(common): add ParseModulePipe for :module path params"
```

### Task A2: Apply the pipe to all `:module` controllers

**Files:**
- Modify: `backend/src/modules/library/controllers/library.controller.ts`
- Modify: `backend/src/modules/discover/controllers/discover.controller.ts`
- Modify: `backend/src/modules/album/controllers/album.controller.ts`
- Modify: `backend/src/modules/detail/controllers/detail.controller.ts`

- [ ] **Step 1: Modify each controller — import the pipe and bind it**

Apply this pattern in `library.controller.ts`:

```ts
import { ParseModulePipe } from "@/common/pipes/parse-module.pipe";
// ...
@Get(":module")
async listByModule(
  @CurrentUserCtx() user: CurrentUser,
  @Param("module", ParseModulePipe) module: ModuleType,
  @Query() _query: LibraryQueryDto
) { ... }
```

Repeat exactly in:
- `discover.controller.ts` → both `@Get(":module/imported-item")` and `@Get(":module")`
- `album.controller.ts` → `@Get("system/:module")` and `@Get("system/:module/:itemId")`
- `detail.controller.ts` → every `:module` route (5 total: `GET`, `PATCH progress`, `PATCH rating`, `PATCH favorite`, `POST moments`)

- [ ] **Step 2: Build + typecheck**

```bash
cd backend && npx tsc --noEmit
```

Expected: 0 errors.

- [ ] **Step 3: Commit**

```bash
git add backend/src/modules/library backend/src/modules/discover backend/src/modules/album backend/src/modules/detail
git commit -m "feat(api): validate :module path params via ParseModulePipe"
```

### Task A3: Validate `module` in `DiscoverImportDto`

**Files:**
- Modify: `backend/src/modules/discover/dto/discover-import.dto.ts`

- [ ] **Step 1: Replace `IsIn(...)` with `IsEnum(ModuleType)`**

Open `discover-import.dto.ts` and change the `module` field:

```ts
import { IsEnum, IsNotEmpty, IsObject, IsString } from "class-validator";
import { ModuleType } from "@prisma/client";

export class DiscoverImportDto {
  @IsEnum(ModuleType, { message: "INVALID_MODULE" })
  module!: ModuleType;

  @IsString() @IsNotEmpty()
  source!: string;

  @IsString() @IsNotEmpty()
  sourceItemId!: string;

  @IsObject()
  payload!: Record<string, unknown>;
}
```

(Keep any pre-existing fields that aren't shown above — only the `module` validator is changing.)

- [ ] **Step 2: Build + typecheck**

```bash
cd backend && npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add backend/src/modules/discover/dto/discover-import.dto.ts
git commit -m "feat(discover): validate import body module via IsEnum"
```

### Task A4: Map Prisma exceptions in `HttpErrorFilter`

**Files:**
- Modify: `backend/src/common/filters/http-error.filter.ts`

- [ ] **Step 1: Add Prisma error mapping**

Replace the body of `catch()` with:

```ts
catch(exception: unknown, host: ArgumentsHost) {
  const ctx = host.switchToHttp();
  const response = ctx.getResponse();
  const request = ctx.getRequest<{
    traceId?: string;
    currentUser?: { userId: string };
    params?: Record<string, string>;
    path?: string;
  }>();
  const traceId = request?.traceId ?? "n/a";
  const ownerUserId = request?.currentUser?.userId ?? null;
  const moduleName = request?.params?.module ?? request?.path?.split("/")[3] ?? "unknown";

  // 1. NestJS HttpException — preserve status + code as before.
  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    const payload = exception.getResponse();
    const message =
      typeof payload === "string" ? payload : (payload as { message?: string }).message ?? exception.message;
    // eslint-disable-next-line no-console
    console.error(JSON.stringify({ traceId, ownerUserId, module: moduleName, status, error: message }));
    response.status(status).json({ error: { code: message, message, traceId } });
    return;
  }

  // 2. Prisma validation (e.g. unknown enum) — surface as 400.
  const errName = (exception as { constructor?: { name?: string } } | null)?.constructor?.name ?? "";
  if (errName === "PrismaClientValidationError") {
    const message = (exception as { message?: string })?.message ?? "BAD_REQUEST";
    const firstLine = message.split("\n").find((l) => l.trim().length > 0) ?? "BAD_REQUEST";
    // eslint-disable-next-line no-console
    console.error(JSON.stringify({ traceId, ownerUserId, module: moduleName, status: 400, error: firstLine }));
    response.status(HttpStatus.BAD_REQUEST).json({
      error: { code: "VALIDATION_FAILED", message: firstLine, traceId }
    });
    return;
  }

  // 3. Prisma known errors — uniqueness (P2002) → 409, not found (P2025) → 404.
  if (errName === "PrismaClientKnownRequestError") {
    const code = (exception as { code?: string }).code ?? "P0000";
    const status = code === "P2002" ? HttpStatus.CONFLICT : code === "P2025" ? HttpStatus.NOT_FOUND : HttpStatus.BAD_REQUEST;
    // eslint-disable-next-line no-console
    console.error(JSON.stringify({ traceId, ownerUserId, module: moduleName, status, error: code }));
    response.status(status).json({ error: { code, message: code, traceId } });
    return;
  }

  // 4. Last-resort 500 (unchanged).
  // eslint-disable-next-line no-console
  console.error("UNHANDLED_EXCEPTION", { traceId, ownerUserId, module: moduleName, exception });
  response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
    error: { code: "INTERNAL_ERROR", message: "INTERNAL_ERROR", traceId }
  });
}
```

> We match by constructor name string instead of `import("@prisma/client").Prisma.PrismaClientValidationError` to avoid importing the heavy Prisma runtime types into a common module. The name is stable across Prisma 5/6.

- [ ] **Step 2: Build**

```bash
cd backend && npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add backend/src/common/filters/http-error.filter.ts
git commit -m "fix(filter): map PrismaClientValidationError → 400 instead of 500"
```

### Task A5: Integration test — invalid module returns 400 across all 4 controllers

**Files:**
- Create: `backend/tests/integration/validation.mjs`
- Modify: `backend/tests.integration.mjs` to import + call it.

- [ ] **Step 1: Write the failing scenario**

Create `backend/tests/integration/validation.mjs`:

```js
import { log } from "./helpers.mjs";

export async function runValidationScenario({ req }) {
  const bad = "manga"; // any non-ModuleType
  const routes = [
    { path: `/library/${bad}`, method: "GET" },
    { path: `/discover/${bad}`, method: "GET" },
    { path: `/discover/${bad}/imported-item?source=bangumi&sourceItemId=1`, method: "GET" },
    { path: `/album/assets/system/${bad}`, method: "GET" },
    { path: `/detail/${bad}/some-id`, method: "GET" }
  ];

  for (const r of routes) {
    const res = await req(r.path, { method: r.method, userId: "alice" });
    if (res.status !== 400) {
      throw new Error(`Expected 400 for ${r.method} ${r.path}, got ${res.status} ${res.text}`);
    }
    const code = res.json?.error?.code ?? "";
    if (!/INVALID_MODULE|VALIDATION_FAILED/.test(code)) {
      throw new Error(`Expected code matching /INVALID_MODULE|VALIDATION_FAILED/, got "${code}"`);
    }
  }

  // Bad body should also be 400, not 500.
  const importBad = await req("/discover/import", {
    method: "POST",
    userId: "alice",
    body: { module: bad, source: "bangumi", sourceItemId: "x", payload: { title: "y" } }
  });
  if (importBad.status !== 400) {
    throw new Error(`Expected 400 for bad-body import, got ${importBad.status} ${importBad.text}`);
  }

  log("[OK] validation scenario: invalid module rejected with 400 across all routes");
}
```

In `backend/tests.integration.mjs`, add:

```js
import { runValidationScenario } from './tests/integration/validation.mjs';
// ... inside run(), before any other scenario ...
await runValidationScenario({ req });
log('[OK] validation ready');
```

- [ ] **Step 2: Build + run**

```bash
cd backend && npm run build
node tests.integration.mjs
```

Expected: `[OK] validation scenario: invalid module rejected with 400 across all routes` followed by the existing scenarios passing.

- [ ] **Step 3: Commit**

```bash
git add backend/tests/integration/validation.mjs backend/tests.integration.mjs
git commit -m "test(integration): invalid :module returns 400, not 500"
```

---

## Phase B — Fill the OpenCLI adapter holes

**Goal:** Bring `scripts/opencli/clis/nizigen/` up to 1:1 parity with the backend surface and make `--help` discoverable.

### Task B1: Add the missing `discover-import` command

**Files:**
- Create: `scripts/opencli/clis/nizigen/discover-import.js`

- [ ] **Step 1: Write the command**

```js
import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, single, parseJsonArg } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'discover-import',
  access: 'write',
  description: 'Import a discovered item into the user library (POST /api/v1/discover/import)',
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [
    { name: 'module', positional: true, required: true,
      choices: ['anime','comic','novel','game','goods','circle'],
      help: 'Module' },
    { name: 'source', positional: true, required: true, help: 'Source key (bangumi|anilist|steam|igdb|vndb|image-search)' },
    { name: 'sourceItemId', positional: true, required: true, help: 'Source-side item id' },
    { name: 'payload', positional: false, required: true, help: 'JSON payload, must include title' }
  ],
  columns: ['module', 'importedItemId', 'importRecordId'],
  func: async (args) => {
    const payload = parseJsonArg(args.payload, 'payload') ?? {};
    if (!payload.title) {
      const { CliError } = await import('@jackwener/opencli/errors');
      throw new CliError('BAD_ARG', 'payload.title is required', 'Pass --payload \'{"title":"..."}\'');
    }
    const body = { module: args.module, source: args.source, sourceItemId: args.sourceItemId, payload };
    const data = await api('POST', 'discover/import', { body });
    return single({
      module: args.module,
      importedItemId: data?.importedItemId ?? '',
      importRecordId: data?.importRecordId ?? ''
    });
  }
});
```

- [ ] **Step 2: Sync + validate**

```bash
node scripts/opencli/install.js
opencli validate nizigen
opencli nizigen discover-import --help
```

Expected: PASS, command appears in `--help` of the site.

- [ ] **Step 3: Smoke test against running backend**

```bash
# Backend must be running with seed data
opencli nizigen discover-import anime bangumi bangumi-10380 '{"title":"Steins;Gate"}' -f json
```

Expected: `[{ "module":"anime", "importedItemId":"<uuid>", "importRecordId":"<uuid>" }]`.

- [ ] **Step 4: Commit**

```bash
git add scripts/opencli/clis/nizigen/discover-import.js
git commit -m "feat(opencli): add nizigen discover-import command"
```

### Task B2: Fix `discover-imported` column shape

**Files:**
- Modify: `scripts/opencli/clis/nizigen/discover-imported.js`

- [ ] **Step 1: Rewrite columns to match BE shape**

Replace the `cli({...})` block with:

```js
import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, single } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'discover-imported',
  access: 'read',
  description: 'Check whether a source item is already imported (GET /api/v1/discover/:module/imported-item)',
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [
    { name: 'module', positional: true, required: true,
      choices: ['anime','comic','novel','game','goods','circle'], help: 'Module' },
    { name: 'source', positional: false, required: true, help: 'Source key' },
    { name: 'sourceItemId', positional: false, required: true, help: 'Source item id' }
  ],
  columns: ['module', 'source', 'sourceItemId', 'importedItemId'],
  func: async (args) => {
    const q = new URLSearchParams({ source: args.source, sourceItemId: args.sourceItemId });
    const data = await api('GET', `discover/${args.module}/imported-item?${q.toString()}`);
    return single({
      module: args.module,
      source: args.source,
      sourceItemId: args.sourceItemId,
      importedItemId: data?.importedItemId ?? null
    });
  }
});
```

- [ ] **Step 2: Validate + smoke**

```bash
node scripts/opencli/install.js
opencli validate nizigen
opencli nizigen discover-imported anime --source bangumi --sourceItemId 9999 -f json
```

Expected:
```json
[{ "module":"anime", "source":"bangumi", "sourceItemId":"9999", "importedItemId":null }]
```

- [ ] **Step 3: Commit**

```bash
git add scripts/opencli/clis/nizigen/discover-imported.js
git commit -m "fix(opencli): align discover-imported columns with backend shape"
```

### Task B3: Add `choices: [...]` to every `:module` arg in the adapter

**Files:**
- Modify: `scripts/opencli/clis/nizigen/library.js`
- Modify: `scripts/opencli/clis/nizigen/discover.js`
- Modify: `scripts/opencli/clis/nizigen/album-system.js`
- Modify: `scripts/opencli/clis/nizigen/detail.js`
- Modify: `scripts/opencli/clis/nizigen/detail-progress.js`
- Modify: `scripts/opencli/clis/nizigen/detail-rating.js`
- Modify: `scripts/opencli/clis/nizigen/detail-favorite.js`
- Modify: `scripts/opencli/clis/nizigen/detail-moment.js`

- [ ] **Step 1: Add the constraint**

In each file, locate the `module` entry inside `args: [...]` and append `choices: ['anime','comic','novel','game','goods','circle']`. Example, for `library.js`:

```js
args: [{ name: 'module', positional: true, required: true,
         choices: ['anime','comic','novel','game','goods','circle'],
         help: 'Module' }],
```

- [ ] **Step 2: Sync + validate + spot-check help**

```bash
node scripts/opencli/install.js
opencli validate nizigen
opencli nizigen library --help          # 'choices' should list 6 modules
opencli nizigen library manga           # opencli rejects before any HTTP
```

Expected: invocation with `manga` returns an OpenCLI-level argument error, NOT a backend 400/500.

- [ ] **Step 3: Commit**

```bash
git add scripts/opencli/clis/nizigen
git commit -m "feat(opencli): constrain :module args to ModuleType enum values"
```

### Task B4: Update the README

**Files:**
- Modify: `scripts/opencli/README.md`

- [ ] **Step 1: Add the new command + correct module list**

Edit the `### Discover` table to include `discover-import`:

```md
| `nizigen discover-import <module> <source> <sourceItemId> --payload <json>` | POST | `/api/v1/discover/import` |
```

Add a `Discover/import workflow` section with the end-to-end recipe:

```md
**Import workflow:**
1. `opencli nizigen discover anime --q "Steins;Gate" --source bangumi -f json` — get a candidate `sourceItemId`
2. `opencli nizigen discover-imported anime --source bangumi --sourceItemId 10380 -f json` — confirm not already imported (`importedItemId` is `null`)
3. `opencli nizigen discover-import anime bangumi 10380 '{"title":"Steins;Gate","coverUrl":"..."}' -f json`
4. `opencli nizigen library anime -f json` — verify the item now appears

A duplicate `discover-import` of the same `(module, source, sourceItemId)` returns `HTTP_409 / DISCOVER_IMPORT_DUPLICATE` — this is intentional.
```

Add a "Valid modules" callout at the top of "Command reference":

```md
> Every `<module>` argument is one of: `anime | comic | novel | game | goods | circle`.
> Note: the backend stores `comic` (not `manga`); see Phase C for the rationale.
```

- [ ] **Step 2: Commit**

```bash
git add scripts/opencli/README.md
git commit -m "docs(opencli): document discover-import workflow + module choices"
```

---

## Phase C — `ModuleType` semantic cleanup

**Goal:** Stop pretending `circle` and `goods` are "content modules"; decide on `vn`; eliminate the cargo-culted `defaultSourceForModule` mapping.

### Task C0 — Decisions LOCKED (2026-05-16)

> Resolved by product owner + cross-checked against original specs.

**Spec evidence:**
- `docs/superpowers/specs/2026-05-08-nizigen-web-mvp-detailed-spec.md` L115: `module enum: anime/comic/novel/game/goods/(others deferred)` — confirms `goods` is intentional, `vn` is the deferred "others".
- `docs/superpowers/specs/2026-05-12-circle-real-backend-and-album-sync-design.md`: "`ModuleType` 新增 `circle`（Prisma enum + TypeScript 类型 + 后端校验白名单）" — `circle` was added to the enum on purpose so an album asset can foreign-key to a circle post via `(module='circle', itemId=postId)`.

**Locked decisions:**

1. **`circle`** → Keep in `ModuleType` (data-model FK requirement), but make the *Discovery/Library/Detail* surfaces explicitly reject it. `album/assets/system/circle/:postId` MUST still work (existing album↔post linkage). Concretely:
   - `GET /library/circle` → 400 `UNSUPPORTED_MODULE_FOR_LIBRARY`
   - `GET /discover/circle` → 400 `UNSUPPORTED_MODULE_FOR_DISCOVERY`
   - `GET /discover/circle/imported-item` → 400 (same code)
   - `POST /discover/import` with `module=circle` → 400 (same code)
   - `GET /detail/circle/:id` → 400 `UNSUPPORTED_MODULE_FOR_DETAIL` (circle posts have their own `GET /circle/posts/:id`, no need to overload the detail page)
   - `GET /album/assets/system/circle[/:postId]` → **allow** (album↔circle-post linkage is a real use case)

2. **`goods`** → Keep. Fix `defaultSourceForModule(goods) → "image-search"` (it was incorrectly defaulting to `bangumi`). Goods is real merch/figure data: spec L115 calls it out by name.

3. **`vn`** → Add to `ModuleType` (un-defer the "(others deferred)" from L115). Map `defaultSourceForModule(vn) → "vndb"`. This makes the already-injected `VndbAdapter` reachable.

4. **`comic` vs `manga`** → Keep `comic` as the enum value. UI strings can localize to "Manga / 漫画" / "Comic" independently of the enum. No migration.

### Task C1: Implement C0.1 — `circle` selective rejection

**Files:**
- Create: `backend/src/common/pipes/parse-content-module.pipe.ts` — variant of `ParseModulePipe` that ALSO rejects `circle`. Use this on Library/Discover/Detail controllers. The base `ParseModulePipe` (Phase A) keeps allowing `circle` for Album.

- [ ] **Step 1: Write the failing test** in `backend/tests/unit/parse-module.mjs` (extend the existing file):

```js
import pipePkg2 from "../../dist/common/pipes/parse-content-module.pipe.js";
const { ParseContentModulePipe } = pipePkg2;

test("ParseContentModulePipe accepts anime/comic/novel/game/goods/vn", () => {
  const pipe = new ParseContentModulePipe();
  for (const v of ["anime","comic","novel","game","goods","vn"]) {
    assert.equal(pipe.transform(v, meta), v);
  }
});
test("ParseContentModulePipe rejects 'circle' with UNSUPPORTED_MODULE_FOR_DISCOVERY-style error", () => {
  const pipe = new ParseContentModulePipe();
  assert.throws(
    () => pipe.transform("circle", meta),
    (e) => e.status === 400 && /UNSUPPORTED_MODULE/.test(e.message)
  );
});
```

- [ ] **Step 2: Implement** `backend/src/common/pipes/parse-content-module.pipe.ts`:

```ts
import { ArgumentMetadata, BadRequestException, Injectable, PipeTransform } from "@nestjs/common";
import { ModuleType } from "@prisma/client";

const CONTENT_ALLOWED = new Set<string>(["anime", "comic", "novel", "game", "goods", "vn"]);

@Injectable()
export class ParseContentModulePipe implements PipeTransform<unknown, ModuleType> {
  transform(value: unknown, _metadata: ArgumentMetadata): ModuleType {
    if (typeof value !== "string") {
      throw new BadRequestException(`INVALID_MODULE: expected string`);
    }
    if (value === "circle") {
      throw new BadRequestException(`UNSUPPORTED_MODULE_FOR_DISCOVERY: "circle" is a timeline module, use /circle/posts/* instead`);
    }
    if (!CONTENT_ALLOWED.has(value)) {
      throw new BadRequestException(`INVALID_MODULE: "${value}" is not one of [${[...CONTENT_ALLOWED].join(", ")}]`);
    }
    return value as ModuleType;
  }
}
```

- [ ] **Step 3: Re-bind controllers** — switch Library + Discover + Detail from `ParseModulePipe` (Phase A) to `ParseContentModulePipe`; Album-system keeps `ParseModulePipe` (allows circle).

- [ ] **Step 4: Add a body-level check inside `DiscoverService.import`** — guard against `dto.module === "circle"`:

```ts
async import(ownerUserId: string, dto: DiscoverImportDto) {
  if (dto.module === ("circle" as ModuleType)) {
    throw new BadRequestException("UNSUPPORTED_MODULE_FOR_DISCOVERY");
  }
  // ... existing body
}
```

- [ ] **Step 5: Build + run integration tests** (extend `validation.mjs` to assert circle is rejected by Library/Discover/Detail but accepted by `album/assets/system/circle`).

- [ ] **Step 6: Commit**

```bash
git add backend/src/common/pipes backend/src/modules backend/tests
git commit -m "feat(api): circle module rejected by Library/Discover/Detail, kept for Album FK"
```

### Task C2: Implement C0.2 — fix `defaultSourceForModule(goods)`

**Files:**
- Modify: `backend/src/modules/discover/adapters/stub-adapters.ts`

- [ ] **Step 1: Add the failing unit test** `backend/tests/unit/discover-defaults.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { defaultSourceForModule } from "../../dist/modules/discover/adapters/stub-adapters.js";

test("defaultSourceForModule resolves every supported module to a real source", () => {
  assert.equal(defaultSourceForModule("anime"), "bangumi");
  assert.equal(defaultSourceForModule("comic"), "bangumi");
  assert.equal(defaultSourceForModule("novel"), "bangumi");
  assert.equal(defaultSourceForModule("game"), "steam");
  assert.equal(defaultSourceForModule("goods"), "image-search"); // C0.2
  assert.equal(defaultSourceForModule("vn"), "vndb");            // C0.3
});
```

Wire it into `backend/tests.unit.mjs`.

- [ ] **Step 2: Fix the function** in `stub-adapters.ts`:

```ts
export function defaultSourceForModule(module: ModuleType): string {
  switch (module) {
    case "anime":
    case "comic":
    case "novel":
      return "bangumi";
    case "game":
      return "steam";
    case "goods":
      return "image-search";
    case "vn":
      return "vndb";
    default:
      // exhaustive — TS will error if a new enum value is added without a case
      const _exhaustive: never = module;
      void _exhaustive;
      return "bangumi";
  }
}
```

- [ ] **Step 3: Build + run** `node tests.unit.mjs` — expect PASS.
- [ ] **Step 4: Commit**

```bash
git add backend/src/modules/discover/adapters/stub-adapters.ts backend/tests/unit/discover-defaults.mjs backend/tests.unit.mjs
git commit -m "fix(discover): default goods→image-search, vn→vndb"
```

### Task C3: Implement C0.3 — add `vn` to `ModuleType`

**Files:**
- Modify: `backend/prisma/schema.prisma` — add `vn` to `enum ModuleType`
- Migration: `npx prisma migrate dev --name add_vn_to_module_type`
- Modify: any `IsIn` list that still hardcodes the old 5-value module list (the album DTO, per spec — `["anime","comic","novel","game","goods"]` → add `"vn"`)
- Modify: `defaultSourceForModule` (already done in C2 — covered by same test)
- Modify: `scripts/opencli/clis/nizigen/*.js` — every `choices: [...]` array picks up `vn`

- [ ] **Step 1: Audit `IsIn`/string-literal module lists**

```bash
cd backend && grep -rn '"anime", "comic", "novel", "game", "goods"' src
```

For each hit, append `, "vn"` to the literal.

- [ ] **Step 2: Update Prisma schema**

```prisma
enum ModuleType {
  anime
  comic
  novel
  game
  goods
  vn      // NEW
  circle
}
```

- [ ] **Step 3: Run migration**

```bash
cd backend && npx prisma migrate dev --name add_vn_to_module_type
npx prisma generate
```

- [ ] **Step 4: Update OpenCLI `choices`**

```bash
node scripts/opencli/install.js && opencli validate nizigen
```

Every command with a `module` arg should now list `['anime','comic','novel','game','goods','vn','circle']` (album-system) or `['anime','comic','novel','game','goods','vn']` (library/discover/detail — circle excluded per C1).

- [ ] **Step 5: Integration test — `discover vn --source vndb` returns ≥1 stub hit**

Extend `discover.mjs`:

```js
const vnSearch = await req('/discover/vn?source=vndb&q=fate', { userId: 'alice' });
if (vnSearch.status !== 200 || !Array.isArray(vnSearch.json?.data) || vnSearch.json.data.length === 0) {
  throw new Error(`vn discover failed: ${vnSearch.status} ${vnSearch.text}`);
}
log('[OK] vn module discoverable via vndb');
```

- [ ] **Step 6: Commit**

```bash
git add backend/prisma backend/src backend/tests scripts/opencli
git commit -m "feat(module-type): add vn to enum, wire VNDB adapter as default source"
```

### Task C4: Decision C0.4 — keep `comic`

No code change. Add a one-line note to `scripts/opencli/README.md` (already covered in Task B4):

```md
> Note: the backend stores `comic` (not `manga`); the UI may localize the label freely.
```

Commit only if README wasn't already updated in B4.

---

## Phase D — Discover endpoint UX consistency

**Goal:** `GET /discover/:module` (no `q`) returns predictable output (either "trending" for every supported module, or 0 rows with a structured "needs-query" envelope) — never the current 30/0/30/0 lottery.

### Task D1: LOCKED — Policy A (trending baseline for every supported module)

> **Decision rationale (2026-05-16):** Existing Discover UI in `src/modules/discover/` auto-fetches when a module tab opens. Switching to Policy B (require `q`) would break that flow until the UI gates the request. Policy A keeps the page populated and consistent across modules.

- [ ] **Step 1: Add a scenario that pins down the chosen behavior**

In `backend/tests/integration/discover.mjs`, append:

```js
const modulesToCheck = ["anime", "comic", "novel", "game", "goods"]; // omit circle/vn per C1/C3
for (const m of modulesToCheck) {
  const r = await req(`/discover/${m}`, { userId: "alice" });
  if (r.status !== 200) throw new Error(`discover/${m} status ${r.status}`);
  // policy: always return an array (possibly empty); never throw
  if (!Array.isArray(r.json?.data)) throw new Error(`discover/${m} data not array`);
  // policy A: every module returns ≥1 stub trending hit when no q
  // policy B: every module returns 0 when no q (and the FE prompts the user)
  // ← pick one in step 2
}
```

- [ ] **Step 2: Pick policy A (trending) or policy B (require q)**

**Policy A** — implement in `DiscoverService.search`: if `!keyword && !source`, return `await this.adaptersBySource["image-search"].search({ ownerUserId, module, page: 1, pageSize: 20 }).hits` (6 stub rows) so every module yields a consistent baseline.

**Policy B** — short-circuit `search()` when `!keyword` with `return []`. Document in OpenAPI / README that the UI is expected to gate the request.

I recommend **Policy A** because the current Discover UI (per `src/modules/discover/`) auto-fetches on tab open. Switching to B without a UI gating pass would visibly break the page.

- [ ] **Step 3: Apply the chosen policy**
- [ ] **Step 4: Re-run integration tests**

```bash
cd backend && node tests.integration.mjs
```

- [ ] **Step 5: Commit**

```bash
git commit -m "feat(discover): consistent empty-query behavior across modules"
```

---

## Phase E — Final verification

### Task E1: Cross-cutting OpenCLI sweep

- [ ] **Step 1: Start the stack**

```bash
docker compose -f backend/docker-compose.yml up -d
cd backend && PORT=4100 npm run dev &
```

- [ ] **Step 2: Run the sweep script (saved as `scripts/opencli/smoke.sh`)**

```bash
NIZIGEN_BACKEND=http://127.0.0.1:4100 ./scripts/opencli/smoke.sh
```

Expected: every command exits 0; no `INTERNAL_ERROR`; invalid modules rejected by OpenCLI itself before any HTTP is sent; import → library round-trip returns the just-imported item.

- [ ] **Step 3: Capture sweep output**

Save the final JSON sweep at `docs/superpowers/findings/2026-05-16-api-mental-model.md` so future agents have a baseline.

- [ ] **Step 4: Commit (no code change — only doc artifact)**

```bash
git add docs/superpowers/findings/2026-05-16-api-mental-model.md scripts/opencli/smoke.sh
git commit -m "docs(findings): baseline OpenCLI sweep after mental-model fixes"
```

---

## Non-goals (deferred)

- Replacing the home-grown `.mjs` test runner with Jest/Vitest. The existing runner works and matches the user's CLAUDE.md guidance on TDD; no value in switching.
- Pagination metadata (`nextCursor`) for `album/assets`. Surfaced during sweep but out of scope for "mental-model" fixes — track separately.
- Re-modelling `circle` as a non-content first-class entity. Phase C decides whether to remove it; full re-modelling is a separate workstream.
- Editing `backend/src/main.ts` to permanently read `PORT` from env. Done during investigation; keep it as a tiny improvement.

---

## Risks and rollback

- **Prisma migration on Phase C** is destructive for any rows whose `module` value is being removed. Before C1/C2 run, dump `ContentItem.module` distinct values:
  ```bash
  cd backend && npx prisma db execute --stdin <<< 'SELECT DISTINCT module, COUNT(*) FROM "ContentItem" GROUP BY module;'
  ```
  If the count for the value being removed is > 0, abort the migration and re-open Task C0.
- **`HttpErrorFilter` change** could mask other unhandled exceptions if `constructor.name` collides. The third bucket (P2002 / P2025) is the narrow risk; keep the existing "last-resort 500" path so no real bug is silenced.
- **OpenCLI `choices` rejection** changes UX from "backend 500" to "CLI error" — the new behavior is strictly better but anyone who memorized `nizigen library manga` will see a different message. Communicate in the OpenCLI README.
