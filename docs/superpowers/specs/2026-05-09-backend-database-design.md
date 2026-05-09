# Nizigen Backend & Database Design Spec

Date: 2026-05-09
Status: Draft-Approved-in-Conversation
Scope: Backend architecture + PostgreSQL schema + API contracts + rollout slices

---

## 1. Decisions Confirmed

- Backend style: **modular monolith**
- Stack: **NestJS + Prisma + PostgreSQL 16**
- DB primitives: `uuid` PK, `jsonb` for dynamic module extensions, `citext` for case-insensitive text
- Modeling rule: **normalized-first**, `jsonb` only for bounded dynamic fields
- Deletion: **global soft delete** (`deleted_at`)
- Cross-module consistency: **Outbox event-driven**
- Isolation: **App OwnerScopeGuard + PostgreSQL RLS**
- Share token: **TTL + manual revoke**, default 30 days
- Deployment: **migrations decoupled from app deploy** (migrate first, then switch traffic)
- Backup target: **RPO 15min / RTO 1h**

---

## 2. Backend Architecture

- Runtime units:
  - `api` (NestJS app)
  - `postgres` (primary db)
  - `worker` (outbox consumers; can start in-process and evolve)
- Modules aligned to frontend abstractions:
  - `dashboard`, `library`, `detail`, `discover`, `calendar`, `mine`, `settings`, `circle`, `album`, `share`, `auth`
- Per-module layering:
  - `controller / service / repository / dto / mapper`
- Cross-cutting layers:
  - `AuthGuard`, `OwnerScopeGuard`, `ErrorFilter`, `AuditInterceptor`

---

## 3. Table Standards

### 3.1 Common fields
All business tables include:
- `id uuid primary key`
- `owner_user_id uuid not null`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`
- `deleted_at timestamptz null`

Audit-sensitive tables include:
- `created_by_user_id uuid not null`
- `updated_by_user_id uuid not null`

### 3.2 Naming & constraints
- table names: `snake_case` plural
- foreign keys: `<target>_id`
- enum/check constraints for bounded fields
- hot-path searchable fields must not live only in `jsonb`

### 3.3 Index baseline
- default: `(owner_user_id, updated_at desc)`
- partial index for active rows: `where deleted_at is null`

---

## 4. Full Table Groups

### Auth
- `users`
- `sessions`
- `user_devices` (optional)

### Content Core
- `content_items`
- `progress_records`
- `item_ratings`
- `item_moments`
- `item_tags`

### Discover
- `discover_queries`
- `discover_import_records`
- `source_health_snapshots`

### Calendar
- `calendar_events`
- `calendar_future_overrides`

### Mine
- `mine_profiles`
- `persona_results`
- `external_showcase_cards`
- `favorites_boards`
- `acg_scope_snapshots`
- `mine_share_policies`

### Settings
- `settings_profiles`
- `notification_prefs`
- `discover_source_prefs`
- `cloud_storage_configs`
- `backup_jobs`

### Circle
- `circle_posts`
- `circle_media`
- `circle_post_tags`
- `circle_share_payloads`
- `circle_share_projections`

### Album
- `album_assets`
- `album_folders`
- `album_references`
- `asset_tags`
- `album_trash_records`
- `album_ingest_jobs`

### Infra
- `outbox_events`
- `audit_logs`
- `feature_flag_overrides` (optional)

---

## 5. Key Unique Constraints

- `users(email)` unique
- `sessions(session_token)` unique
- `progress_records(owner_user_id, item_id)` unique
- `item_ratings(owner_user_id, item_id)` unique
- `discover_import_records(owner_user_id, module, source, source_item_id)` unique
- `album_assets(owner_user_id, hash)` unique
- `album_references(owner_user_id, asset_id, folder_id)` unique
- `circle_share_projections(share_id)` unique
- `mine_share_policies(share_id)` unique

---

## 6. API Contract Skeleton (v1)

Base: `/api/v1`
Envelope:
- success: `{ data, meta? }`
- error: `{ error: { code, message, details? } }`

Route groups:
- Dashboard: `GET /dashboard`
- Library: `GET /library/overview`, `GET /library/:module`, `GET /library/:module/rankings`
- Detail: `GET/PATCH /detail/:module/:id`, `PATCH /detail/:module/:id/progress`, `PATCH /detail/:module/:id/rating`, `POST /detail/:module/:id/moments`
- Discover: `GET /discover/:module`, `POST /discover/import`
- Calendar: `GET /calendar`, `POST /calendar/future/:eventId/adjust`, `POST /calendar/future/:eventId/reset`
- Mine: `GET/PATCH /mine/profile`, `PATCH /mine/favorites`, `PATCH /mine/scope`, `GET /mine/share-preview`, `PATCH /mine/share-policy`
- Settings: `GET /settings`, `PATCH /settings/:section`, `POST /settings/backup/export`, `POST /settings/backup/import`, `POST /settings/cache/clear`, `PATCH /settings/discover-sources`, `PATCH /settings/cloud-storage`
- Circle: `GET/POST/PATCH/DELETE /circle/posts`, `POST /circle/posts/:id/share`, `POST /circle/posts/:id/share/revoke`
- Album: `GET /album/assets`, `POST /album/assets/upload`, `POST /album/references`, `DELETE /album/references/:id`, `POST /album/assets/:id/trash`, `POST /album/assets/:id/restore`, `DELETE /album/assets/:id/purge`
- Public share: `GET /share/circle/:shareId` (readonly projection)

---

## 7. Error Codes

Common:
- `UNAUTHORIZED`
- `FORBIDDEN_OWNER_SCOPE`
- `NOT_FOUND`
- `VALIDATION_ERROR`
- `CONFLICT`
- `RATE_LIMITED`
- `INTERNAL_ERROR`

Domain-specific:
- `DISCOVER_IMPORT_DUPLICATE`
- `DISCOVER_SOURCE_UNAVAILABLE`
- `CALENDAR_FUTURE_OVERRIDE_FAILED`
- `ALBUM_DEDUP_CONFLICT`
- `ALBUM_UPLOAD_VERIFY_FAILED`
- `CIRCLE_SHARE_REVOKED`
- `SHARE_TOKEN_EXPIRED`

---

## 8. Idempotency & Transactions

Idempotency keys:
- discover import: `owner+module+source+sourceItemId`
- circle share generation: `postId+shareMode+window`
- album ingest: `owner+hash+sourceType`
- calendar adjust: `owner+eventId+requestId`

Transaction boundaries (single tx):
- detail core writes
- discover import record + content item write
- circle post write + outbox enqueue
- album asset/ref write + outbox enqueue

Outbox async consumers:
- discover -> calendar append
- circle -> album sync
- share revoke invalidation

---

## 9. Security

- Default owner scope on all private endpoints
- DB-level RLS policies mirror owner scope
- public share must read only from projection tables
- projection mapper enforces strict field whitelist

---

## 10. Rollout Slices

1. Core read APIs (`dashboard/library/detail`)
2. Core write APIs (`detail progress/rating/moments`)
3. Discover import + Calendar past closure
4. Mine + Settings persistence
5. Circle + Album + Share closure
6. Hardening + observability + release

---

## 11. Non-Goals (for this phase)

- Android runtime implementation
- Full multi-region active-active database
- External OAuth/2FA integration
- Automated social platform posting

