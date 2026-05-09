# Nizigen Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a production-ready backend for all current frontend abstractions with PostgreSQL 16, strict owner isolation, outbox-driven consistency, and release-safe operations.

**Architecture:** Modular monolith using NestJS + Prisma + PostgreSQL. All private data access is owner-scoped by default at both app and DB layers (RLS). Cross-module workflows use outbox events to decouple write path from secondary effects.

**Tech Stack:** NestJS, Prisma, PostgreSQL 16, Redis (optional for queues/cache), OpenAPI, Vitest, Playwright API/E2E integration.

---

## Phase B0: Backend Bootstrap

### Task B0-01: Create backend workspace and module skeleton
**Files:**
- Create: `backend/src/main.ts`
- Create: `backend/src/app.module.ts`
- Create: `backend/src/modules/{auth,dashboard,library,detail,discover,calendar,mine,settings,circle,album,share}/*`

- [ ] Step 1: Scaffold NestJS app with module boundaries
- [ ] Step 2: Add global validation/error pipeline
- [ ] Step 3: Add health endpoint `/api/v1/health`
- [ ] Step 4: Verify boot and smoke test

### Task B0-02: Setup Prisma + PostgreSQL connection
**Files:**
- Create: `backend/prisma/schema.prisma`
- Create: `backend/.env.example`
- Create: `backend/src/infra/prisma/*`

- [ ] Step 1: Configure datasource and generator
- [ ] Step 2: Add Prisma service + lifecycle hooks
- [ ] Step 3: Verify DB connectivity locally

---

## Phase B1: Full Schema & Migration

### Task B1-01: Implement full table schema from backend spec
**Files:**
- Modify: `backend/prisma/schema.prisma`

- [ ] Step 1: Add auth/content/discover/calendar tables
- [ ] Step 2: Add mine/settings/circle/album/share tables
- [ ] Step 3: Add outbox/audit infra tables
- [ ] Step 4: Add unique constraints and indexes

### Task B1-02: Generate initial migration
**Files:**
- Create: `backend/prisma/migrations/*`

- [ ] Step 1: Run `prisma migrate dev` for baseline
- [ ] Step 2: Review SQL for constraints/index correctness
- [ ] Step 3: Snapshot migration notes in docs

---

## Phase B2: Security & Isolation

### Task B2-01: Implement app-level owner scope guards
**Files:**
- Create: `backend/src/common/guards/auth.guard.ts`
- Create: `backend/src/common/guards/owner-scope.guard.ts`

- [ ] Step 1: Resolve current user from session
- [ ] Step 2: Inject owner context into request
- [ ] Step 3: Block cross-owner access consistently

### Task B2-02: Implement PostgreSQL RLS policies
**Files:**
- Create: `backend/prisma/sql/rls.sql`
- Modify: `backend/prisma/migrations/*`

- [ ] Step 1: Enable RLS on owner-scoped tables
- [ ] Step 2: Add policies tied to `app.user_id`
- [ ] Step 3: Validate with A/B user access tests

---

## Phase B3: Core APIs (Read then Write)

### Task B3-01: Dashboard/Library/Detail read APIs
**Files:**
- Create: `backend/src/modules/{dashboard,library,detail}/{controller,service,repository}.ts`
- Create: `backend/src/modules/{dashboard,library,detail}/dto/*`

- [ ] Step 1: Implement GET endpoints
- [ ] Step 2: Map DB entities to response DTOs
- [ ] Step 3: Validate owner isolation and empty states

### Task B3-02: Detail write APIs
**Files:**
- Modify: `backend/src/modules/detail/*`

- [ ] Step 1: Implement PATCH detail/progress/rating
- [ ] Step 2: Implement POST moments
- [ ] Step 3: Add optimistic-lock conflict handling

---

## Phase B4: Discover + Calendar Closure

### Task B4-01: Discover source adapters server-side
**Files:**
- Create: `backend/src/modules/discover/adapters/*`
- Modify: `backend/src/modules/discover/service.ts`

- [ ] Step 1: Adapter interface + bangumi/anilist/steam/igdb/image-search stubs
- [ ] Step 2: Query + paging + error normalization
- [ ] Step 3: Source health snapshot persistence

### Task B4-02: Discover import idempotency
**Files:**
- Modify: `backend/src/modules/discover/*`

- [ ] Step 1: Enforce unique key `(owner,module,source,source_item_id)`
- [ ] Step 2: Return conflict decision payload (update/keep)
- [ ] Step 3: Emit outbox event `discover_imported`

### Task B4-03: Calendar event aggregation
**Files:**
- Create: `backend/src/modules/calendar/*`

- [ ] Step 1: Build past/future query APIs
- [ ] Step 2: Apply future override/reset APIs
- [ ] Step 3: Consume outbox events into calendar rows

---

## Phase B5: Mine + Settings

### Task B5-01: Mine profile/share policy APIs
**Files:**
- Create: `backend/src/modules/mine/*`

- [ ] Step 1: GET/PATCH profile/favorites/scope
- [ ] Step 2: GET preview via whitelist policy
- [ ] Step 3: Persist share policy and token metadata

### Task B5-02: Settings APIs
**Files:**
- Create: `backend/src/modules/settings/*`

- [ ] Step 1: GET/PATCH settings sections
- [ ] Step 2: source priority persistence + discover integration
- [ ] Step 3: cloud lane config persistence

---

## Phase B6: Circle + Album + Share

### Task B6-01: Circle CRUD + share payload APIs
**Files:**
- Create: `backend/src/modules/circle/*`

- [ ] Step 1: CRUD posts/media/tags
- [ ] Step 2: Share payload generation API
- [ ] Step 3: Emit outbox events for album sync

### Task B6-02: Album ingest/dedupe/reference APIs
**Files:**
- Create: `backend/src/modules/album/*`

- [ ] Step 1: ingest job + hash dedupe
- [ ] Step 2: reference/folder/trash APIs
- [ ] Step 3: verify+cleanup policy handling

### Task B6-03: Public share projection + revoke
**Files:**
- Create: `backend/src/modules/share/*`

- [ ] Step 1: Build projection whitelist mapper
- [ ] Step 2: Public readonly endpoint `/share/circle/:shareId`
- [ ] Step 3: Revoke path invalidates projection immediately

---

## Phase B7: Hardening & Release

### Task B7-01: Observability + audit
**Files:**
- Create: `backend/src/common/observability/*`
- Create: `backend/src/common/audit/*`

- [ ] Step 1: Structured logs with `traceId/ownerUserId/module`
- [ ] Step 2: Metrics for source/upload/share failures
- [ ] Step 3: Alert thresholds from release guide

### Task B7-02: Test matrix
**Files:**
- Create: `backend/tests/{unit,integration,contract}/*`
- Modify: `tests/e2e/*` (frontend against real backend)

- [ ] Step 1: Unit tests for guards/services/mappers
- [ ] Step 2: Integration tests for module APIs + DB
- [ ] Step 3: Contract tests for share whitelist/no-leak
- [ ] Step 4: Playwright E2E end-to-end with real backend

### Task B7-03: Rollout and rollback drills
**Files:**
- Create: `backend/docs/release-runbook.md`

- [ ] Step 1: migration-before-traffic procedure
- [ ] Step 2: flag rollback procedure
- [ ] Step 3: backup restore drill evidence

