# Spec Gap Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix 4 contract gaps found during spec check of 2026-05-11/12 spec documents — Album `dateRangeLabel`, Circle `ModuleType` enum, Circle structured media DTO, Circle outbox event creation.

**Architecture:** Each fix is independent and can be executed as a separate task. Phases are ordered by dependency (schema changes first). Fixes only touch code that contradicts the spec — no new features or refactoring.

**Tech Stack:** NestJS backend, Prisma ORM (PostgreSQL), Next.js frontend, TypeScript

**Referenced specs:**
- `docs/superpowers/specs/2026-05-11-album-ui-real-data-design.md`
- `docs/superpowers/specs/2026-05-12-circle-real-backend-and-album-sync-design.md`
- `docs/superpowers/specs/2026-05-11-settings-ui-real-data-design.md`

---

## File Structure

### Phase 1: Album `dateRangeLabel`
- Modify: `backend/src/modules/album/services/album.service.ts` (fill `dateRangeLabel` in `getOverview()`)

### Phase 2: Circle `ModuleType` enum + migration
- Modify: `backend/prisma/schema.prisma` (add `circle` to `ModuleType` enum)
- Modify: `src/domain/entities/common.ts` (add `"circle"` to frontend `ModuleType`)
- Modify: `backend/src/modules/album/dto/album.dto.ts` (update `@IsIn` + type for `module`)
- Modify: `src/modules/album/api/album-api.ts` (add `"circle"` to `createAlbumAsset.module` type)
- Create: `backend/prisma/migrations/YYYYMMDDHHMMSS_add_circle_module_type/` (Prisma migration)

### Phase 3: Circle structured media DTO
- Modify: `backend/src/modules/circle/dto/circle-post.dto.ts` (replace `mediaUrls: string[]` with structured `media[]`)
- Modify: `backend/src/modules/circle/services/circle.service.ts` (handle new media structure)
- Modify: `backend/src/modules/circle/repositories/circle.repository.ts` (store media items with mode info)
- Modify: `backend/src/modules/circle/controllers/circle.controller.ts` (dto import, possibly unchanged)
- Optional: `backend/prisma/schema.prisma` (add `mode` field to `CircleMedia` model)

### Phase 4: Circle outbox event on post create
- Modify: `backend/src/modules/circle/services/circle.service.ts` (create `OutboxEvent` after post creation)
- No schema change — `OutboxEvent` model already exists in Prisma (393-410)

---

## Phase 1: Album `dateRangeLabel` Fix

### Task 1.1: Fill `dateRangeLabel` in album overview

**Files:**
- Modify: `backend/src/modules/album/services/album.service.ts` (lines 167-185 — the `featuredCollections` in `getOverview()`)

- [ ] **Step 1: Read current overview data structure**

The `getOverview()` method at line 133 builds `featuredCollections` but never computes `dateRangeLabel`. The `recentImports` array from the repo contains the raw assets with `importedAt` dates. We need to compute the date range from `recentImports` and apply it to the "全部" and "最近导入" cards.

- [ ] **Step 2: Add date range computation helper**

Add a helper method to `AlbumService` (or use an inline function):

```typescript
private computeDateRangeLabel(dates: Date[]): string | undefined {
  if (dates.length === 0) return undefined;
  const sorted = dates.sort((a, b) => a.getTime() - b.getTime());
  const fmt = (d: Date) => `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
  const first = fmt(sorted[0]);
  const last = fmt(sorted[sorted.length - 1]);
  return first === last ? first : `${first} - ${last}`;
}
```

- [ ] **Step 3: Apply to featuredCollections**

In `getOverview()`, after line 166 (`const recentCovers = ...`), extract `recentImports` dates:

```typescript
const dateRangeLabel = this.computeDateRangeLabel(
  data.recentImports.map((a) => a.importedAt)
);
```

Then add `dateRangeLabel` to both featured collection entries (lines 168-184):

```typescript
featuredCollections: [
  {
    id: "all",
    title: "全部",
    subtitle: "按最近导入的素材汇总浏览",
    href: "/album/system/anime/all-assets",
    countLabel: `${data.activeAssets} 项`,
    coverThumbnails: recentCovers,
    dateRangeLabel
  },
  {
    id: "recent",
    title: "最近导入",
    subtitle: "最近 12 项",
    href: "/album/system/anime/recent-imports",
    countLabel: `${Math.min(data.activeAssets, 12)} 项`,
    coverThumbnails: recentCovers,
    dateRangeLabel
  }
],
```

- [ ] **Step 4: Run typecheck**

```bash
cd backend && npx tsc --noEmit
```
Expected: No type errors.

- [ ] **Step 5: Commit**

```bash
git add backend/src/modules/album/services/album.service.ts
git commit -m "fix: compute dateRangeLabel in album overview for collection cards"
```

---

## Phase 2: Circle `ModuleType` Enum Extension

### Task 2.1: Add `circle` to Prisma schema

**Files:**
- Modify: `backend/prisma/schema.prisma` (ModuleType enum)

- [ ] **Step 1: Edit Prisma schema**

```prisma
enum ModuleType {
  anime
  comic
  novel
  game
  goods
  circle
}
```

- [ ] **Step 2: Generate and apply migration**

```bash
cd backend
npx prisma migrate dev --name add_circle_module_type
```
Expected: Migration created and applied.

- [ ] **Step 3: Regenerate Prisma client**

```bash
cd backend
npx prisma generate
```
Expected: Client regenerated with `ModuleType` including `circle`.

### Task 2.2: Update frontend and DTO ModuleType

- [ ] **Step 1: Update frontend ModuleType**

`src/domain/entities/common.ts` line 1:
```typescript
export type ModuleType = "anime" | "comic" | "novel" | "game" | "goods" | "circle";
```

- [ ] **Step 2: Update backend album DTO validation**

`backend/src/modules/album/dto/album.dto.ts` — update all `@IsIn` arrays that reference module types:

Line 47 — `CreateAlbumAssetDto.module`:
```typescript
@IsOptional()
@IsIn(["anime", "comic", "novel", "game", "goods", "circle"])
module?: "anime" | "comic" | "novel" | "game" | "goods" | "circle";
```

Line 70 — `CreateAlbumFolderDto.module`:
```typescript
@IsOptional()
@IsString()
module?: "anime" | "comic" | "novel" | "game" | "goods" | "circle";
```

Line 88 — `CreateAlbumReferenceDto.module`:
```typescript
@IsOptional()
@IsString()
module?: "anime" | "comic" | "novel" | "game" | "goods" | "circle";
```

- [ ] **Step 3: Update frontend album API module type**

`src/modules/album/api/album-api.ts` line 146 — `createAlbumAsset.module` type:
```typescript
module?: "anime" | "comic" | "novel" | "game" | "goods" | "circle";
```

- [ ] **Step 4: Update circle DTO boundItem module**

`backend/src/modules/circle/dto/circle-post.dto.ts` line 23:
```typescript
module: "anime" | "comic" | "novel" | "game" | "goods" | "circle";
```

- [ ] **Step 5: Update album service system module list**

`backend/src/modules/album/services/album.service.ts` line 135 — add `"circle"` to the system modules array:
```typescript
const systemModules: ModuleType[] = ["anime", "comic", "novel", "game", "goods", "circle"];
```

Also add a label for it at line 136:
```typescript
const moduleLabels: Record<ModuleType, string> = {
  anime: "动画",
  comic: "漫画",
  novel: "小说",
  game: "游戏",
  goods: "周边",
  circle: "动态"
};
```

- [ ] **Step 6: Run typecheck**

```bash
cd backend && npx tsc --noEmit
cd .. && npx tsc --noEmit  # or however the frontend typecheck is run
```
Expected: No type errors.

- [ ] **Step 7: Commit**

```bash
git add backend/prisma/schema.prisma backend/prisma/migrations/ src/domain/entities/common.ts backend/src/modules/album/dto/album.dto.ts backend/src/modules/album/services/album.service.ts backend/src/modules/circle/dto/circle-post.dto.ts src/modules/album/api/album-api.ts
git commit -m "feat: add circle ModuleType enum for circle album sync"
```

---

## Phase 3: Circle Structured Media DTO

### Task 3.1: Update Prisma CircleMedia model

**Files:**
- Modify: `backend/prisma/schema.prisma` (CircleMedia model)

The spec (section 3.3) defines `circle_local_upload` and `circle_album_ref` as source types, and the outbox payload requires per-media-item mode tracking. We need a `mediaMode` field on `CircleMedia` to distinguish `upload` vs `album_ref`.

- [ ] **Step 1: Add mediaMode to CircleMedia**

```prisma
enum MediaMode {
  upload
  album_ref
}

model CircleMedia {
  id           String     @id @default(uuid()) @db.Uuid
  ownerUserId  String     @map("owner_user_id") @db.Uuid
  postId       String     @map("post_id") @db.Uuid
  mode         MediaMode  @default(upload) @map("mode")
  assetId      String?    @map("asset_id") @db.Uuid
  assetUrl     String     @map("asset_url")
  thumbnailUrl String?    @map("thumbnail_url")
  width        Int?
  height       Int?
  caption      String?
  orderIndex   Int        @default(0) @map("order_index")
  createdAt    DateTime   @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt    DateTime   @updatedAt @map("updated_at") @db.Timestamptz(6)
  deletedAt    DateTime?  @map("deleted_at") @db.Timestamptz(6)

  post CirclePost @relation(fields: [postId], references: [id], onDelete: Cascade)

  @@unique([postId, orderIndex])
  @@index([ownerUserId, createdAt(sort: Desc)])
  @@map("circle_media")
}
```

- [ ] **Step 2: Generate migration**

```bash
cd backend && npx prisma migrate dev --name add_circle_media_mode
```

- [ ] **Step 3: Regenerate Prisma client**

```bash
cd backend && npx prisma generate
```

### Task 3.2: Update CreateCirclePostDto

**Files:**
- Modify: `backend/src/modules/circle/dto/circle-post.dto.ts`

- [ ] **Step 1: Replace `mediaUrls` with structured `media` array**

```typescript
import { Type } from "class-transformer";
import { IsArray, IsIn, IsInt, IsOptional, IsString, Min, ValidateNested } from "class-validator";

class CircleMediaItemDto {
  @IsIn(["upload", "album_ref"])
  mode!: "upload" | "album_ref";

  @IsOptional()
  @IsString()
  assetId?: string;

  @IsOptional()
  @IsString()
  tempUploadKey?: string;

  @IsOptional()
  @IsString()
  hash?: string;

  @IsOptional()
  @IsString()
  mimeType?: string;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  sizeBytes?: number;
}

export class CreateCirclePostDto {
  @IsOptional()
  @IsString()
  contentText?: string;

  @IsOptional()
  @IsIn(["happy", "calm", "sad", "excited", "tired"])
  mood?: "happy" | "calm" | "sad" | "excited" | "tired";

  @IsOptional()
  @IsArray()
  tags?: string[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CircleMediaItemDto)
  media?: CircleMediaItemDto[];

  @IsOptional()
  boundItem?: {
    module: "anime" | "comic" | "novel" | "game" | "goods" | "circle";
    itemId: string;
    title: string;
  };
}
```

### Task 3.3: Update CircleRepository createPost

**Files:**
- Modify: `backend/src/modules/circle/repositories/circle.repository.ts` (the `createPost` method)

- [ ] **Step 1: Read current repository code**

Find the `createPost` method and understand its current media handling (converting `mediaUrls: string[]` to `CircleMedia` creates).

- [ ] **Step 2: Update to handle structured media**

Change from iterating `mediaUrls` to iterating `media[]` items. For `mode=album_ref`, store the `assetId` and derive `assetUrl` from the referenced AlbumAsset. For `mode=upload`, use `tempUploadKey` for the URL.

```typescript
async createPost(ownerUserId: string, dto: CreateCirclePostDto) {
  const mediaData = (dto.media ?? []).map((item, index) => ({
    ownerUserId,
    mode: item.mode as MediaMode,
    assetId: item.assetId ?? undefined,
    assetUrl: item.mode === "album_ref"
      ? `/api/v1/storage/reference/${item.assetId}`
      : item.tempUploadKey ?? "",
    orderIndex: index
  }));

  return this.prisma.circlePost.create({
    data: {
      ownerUserId,
      createdByUserId: ownerUserId,
      updatedByUserId: ownerUserId,
      contentText: dto.contentText,
      visibility: "private",
      mood: dto.mood,
      tagsJson: dto.tags ?? [],
      boundModule: dto.boundItem?.module as ModuleType,
      boundItemId: dto.boundItem?.itemId,
      boundItemTitleSnapshot: dto.boundItem?.title,
      media: {
        create: mediaData
      }
    },
    include: { media: true }
  });
}
```

### Task 3.4: Update CircleService

**Files:**
- Modify: `backend/src/modules/circle/services/circle.service.ts`

- [ ] **Step 1: Update `list` method to expose new media structure**

The `list` method currently maps `row.media.map((m) => m.assetUrl)` to `mediaUrls: string[]`. Update to return the structured media info:

```typescript
async list(ownerUserId: string) {
  const rows = await this.repo.listPosts(ownerUserId);
  return rows.map((row) => ({
    id: row.id,
    contentText: row.contentText,
    mood: row.mood,
    tags: row.tagsJson,
    media: row.media.map((m) => ({
      mode: m.mode,
      url: m.assetUrl,
      thumbnailUrl: m.thumbnailUrl,
      width: m.width,
      height: m.height
    })),
    boundItem: row.boundModule
      ? {
          module: row.boundModule,
          itemId: row.boundItemId,
          title: row.boundItemTitleSnapshot
        }
      : null,
    createdAt: row.createdAt
  }));
}
```

- [ ] **Step 2: Run typecheck**

```bash
cd backend && npx tsc --noEmit
```
Expected: No type errors.

- [ ] **Step 3: Commit**

```bash
git add backend/prisma/schema.prisma backend/prisma/migrations/ backend/src/modules/circle/dto/circle-post.dto.ts backend/src/modules/circle/services/circle.service.ts backend/src/modules/circle/repositories/circle.repository.ts
git commit -m "feat: replace circle mediaUrls with structured media array (upload/album_ref)"
```

---

## Phase 4: Circle Outbox Event on Post Create

### Task 4.1: Add outbox event creation to CircleService

**Files:**
- Modify: `backend/src/modules/circle/services/circle.service.ts`

The `OutboxEvent` model already exists in Prisma (schema.prisma lines 393-410). We inject `PrismaService` and create an outbox event after each successful post creation.

- [ ] **Step 1: Inject PrismaService into CircleService**

```typescript
import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { CreateCirclePostDto, CreateCircleShareDto } from "@/modules/circle/dto/circle-post.dto";
import { CircleRepository } from "@/modules/circle/repositories/circle.repository";
import { ObservabilityService } from "@/common/observability/observability.service";
import { PrismaService } from "@/infra/prisma/prisma.service";

@Injectable()
export class CircleService {
  constructor(
    private readonly repo: CircleRepository,
    private readonly prisma: PrismaService,
    private readonly observability: ObservabilityService
  ) {}
```

- [ ] **Step 2: Update `create` method to write outbox event**

Per the spec (section 3.4), the outbox event payload for `circle_album_sync_requested` should contain: `postId`, `ownerUserId`, `boundItem?`, `media[]` with mode/assetId/tempUploadKey/hash/mimeType/sizeBytes.

The idempotency key is `ownerUserId + postId + mediaIndex` (per spec).

```typescript
async create(ownerUserId: string, dto: CreateCirclePostDto) {
  const post = await this.repo.createPost(ownerUserId, dto);

  // Write outbox event for async album sync
  const mediaPayload = (dto.media ?? []).map((item, index) => ({
    ...item,
    index
  }));

  await this.prisma.outboxEvent.create({
    data: {
      ownerUserId,
      eventType: "circle_album_sync_requested",
      aggregateType: "circle_post",
      aggregateId: post.id,
      payloadJson: {
        postId: post.id,
        ownerUserId,
        boundItem: dto.boundItem
          ? { module: dto.boundItem.module, itemId: dto.boundItem.itemId }
          : undefined,
        media: mediaPayload
      } as never,
      status: "pending",
      retryCount: 0,
      nextRetryAt: new Date() // ready for immediate processing
    }
  });

  this.observability.increment("circle_album_sync_requested_total");

  return { id: post.id, syncStatus: "pending" };
}
```

**IMPORTANT:** The `create` method response changes from `{ id: post.id }` to `{ id: post.id, syncStatus: "pending" }` — this matches the spec's POST response shape (section 4.1). Verify no callers depend on the old shape.

- [ ] **Step 3: Update `CreateCirclePostDto` if not already done in Phase 3**

The outbox payload requires structured media (mode/assetId/tempUploadKey/hash/mimeType/sizeBytes). This depends on Phase 3 being completed first.

- [ ] **Step 4: Run typecheck**

```bash
cd backend && npx tsc --noEmit
```
Expected: No type errors.

- [ ] **Step 5: Commit**

```bash
git add backend/src/modules/circle/services/circle.service.ts
git commit -m "feat: emit circle_album_sync_requested outbox event on post create"
```

---

## Verification

### Backend typecheck
```bash
cd backend && npx tsc --noEmit
```

### Frontend typecheck
```bash
npx tsc --noEmit
```

### Prisma migration check
```bash
cd backend && npx prisma migrate status
```
Expected: Database schema is up to date.

---

## Future Work (Out of Scope for This Plan)

The following items were noted during spec check but are spec-defined **new features**, not gap fixes:

1. **Calendar week-grid endpoint** — defined in `2026-05-11-calendar-week-grid-design.md`, not yet implemented. New Controller + Service + Repository needed.
2. **Settings two-pane frontend layout** — defined in `2026-05-11-settings-ui-real-data-design.md` Phase S1. Frontend-only work.
3. **Mine inline-edit + autosave** — defined in `2026-05-12-mine-inline-edit-autosave-design.md`. Full frontend rewrite from form-based to inline-edit interaction.
4. **Circle async sync consumer** — the consumer that reads outbox events and writes AlbumAssets/AlbumReferences. Outbox producer is covered in Phase 4 above; the consumer side is a separate feature.
