-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "ModuleType" AS ENUM ('anime', 'comic', 'novel', 'game', 'goods');

-- CreateEnum
CREATE TYPE "AxisType" AS ENUM ('past', 'future');

-- CreateEnum
CREATE TYPE "CircleMood" AS ENUM ('happy', 'calm', 'sad', 'excited', 'tired');

-- CreateEnum
CREATE TYPE "CircleVisibility" AS ENUM ('private');

-- CreateEnum
CREATE TYPE "FolderType" AS ENUM ('system', 'custom');

-- CreateEnum
CREATE TYPE "RefType" AS ENUM ('system', 'custom');

-- CreateEnum
CREATE TYPE "OutboxStatus" AS ENUM ('pending', 'processing', 'done', 'failed');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" CITEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "session_token" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content_items" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "created_by_user_id" UUID NOT NULL,
    "updated_by_user_id" UUID NOT NULL,
    "module" "ModuleType" NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "status" TEXT NOT NULL,
    "source" TEXT,
    "source_item_id" TEXT,
    "cover_url" TEXT,
    "notes" TEXT,
    "favorite" BOOLEAN NOT NULL DEFAULT false,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "content_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "progress_records" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "created_by_user_id" UUID NOT NULL,
    "updated_by_user_id" UUID NOT NULL,
    "item_id" UUID NOT NULL,
    "current" INTEGER NOT NULL,
    "total" INTEGER,
    "unit" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "last_progress_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "progress_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "item_ratings" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "created_by_user_id" UUID NOT NULL,
    "updated_by_user_id" UUID NOT NULL,
    "item_id" UUID NOT NULL,
    "score" DECIMAL(3,1) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "item_ratings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "item_moments" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "created_by_user_id" UUID NOT NULL,
    "updated_by_user_id" UUID NOT NULL,
    "item_id" UUID NOT NULL,
    "module" "ModuleType" NOT NULL,
    "content_text" TEXT,
    "mood_tag" "CircleMood",
    "anchor_json" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "item_moments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discover_import_records" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "module" "ModuleType" NOT NULL,
    "source" TEXT NOT NULL,
    "source_item_id" TEXT NOT NULL,
    "imported_item_id" UUID,
    "payload_json" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "discover_import_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "calendar_events" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "axis" "AxisType" NOT NULL,
    "module" "ModuleType" NOT NULL,
    "event_type" TEXT NOT NULL,
    "item_id" UUID,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "occur_at" TIMESTAMPTZ(6) NOT NULL,
    "occur_date" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "source_item_id" TEXT,
    "payload_json" JSONB,
    "is_user_adjusted" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "calendar_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mine_profiles" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "display_name" TEXT NOT NULL,
    "avatar_url" TEXT,
    "headline" TEXT NOT NULL,
    "bio" TEXT NOT NULL,
    "identity_tags" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "mine_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "settings_profiles" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "general_json" JSONB NOT NULL,
    "appearance_json" JSONB NOT NULL,
    "notifications_json" JSONB NOT NULL,
    "data_backup_json" JSONB NOT NULL,
    "discover_sources_json" JSONB NOT NULL,
    "account_security_json" JSONB NOT NULL,
    "cloud_storage_json" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "settings_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "circle_posts" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "created_by_user_id" UUID NOT NULL,
    "updated_by_user_id" UUID NOT NULL,
    "content_text" TEXT,
    "visibility" "CircleVisibility" NOT NULL DEFAULT 'private',
    "mood" "CircleMood",
    "tags_json" JSONB NOT NULL,
    "bound_module" "ModuleType",
    "bound_item_id" UUID,
    "bound_item_title_snapshot" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "circle_posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "circle_media" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "post_id" UUID NOT NULL,
    "asset_url" TEXT NOT NULL,
    "thumbnail_url" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "caption" TEXT,
    "order_index" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "circle_media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "circle_share_projections" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "post_id" UUID NOT NULL,
    "share_id" TEXT NOT NULL,
    "share_mode" TEXT NOT NULL,
    "payload_json" JSONB NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "revoked_at" TIMESTAMPTZ(6),
    "generated_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "circle_share_projections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "album_assets" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "created_by_user_id" UUID NOT NULL,
    "updated_by_user_id" UUID NOT NULL,
    "hash" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "cloud_provider" TEXT NOT NULL,
    "original_filename" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "caption" TEXT,
    "source_type" TEXT NOT NULL,
    "imported_at" TIMESTAMPTZ(6) NOT NULL,
    "local_file_deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "album_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "album_folders" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "folder_type" "FolderType" NOT NULL,
    "parent_id" UUID,
    "module" "ModuleType",
    "item_id" UUID,
    "cover_asset_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "album_folders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "album_references" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "asset_id" UUID NOT NULL,
    "folder_id" UUID NOT NULL,
    "ref_type" "RefType" NOT NULL,
    "module" "ModuleType",
    "item_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "album_references_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outbox_events" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "event_type" TEXT NOT NULL,
    "aggregate_type" TEXT NOT NULL,
    "aggregate_id" UUID NOT NULL,
    "payload_json" JSONB NOT NULL,
    "status" "OutboxStatus" NOT NULL DEFAULT 'pending',
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "next_retry_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "outbox_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_session_token_key" ON "sessions"("session_token");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "content_items_owner_user_id_module_updated_at_idx" ON "content_items"("owner_user_id", "module", "updated_at" DESC);

-- CreateIndex
CREATE INDEX "progress_records_owner_user_id_updated_at_idx" ON "progress_records"("owner_user_id", "updated_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "progress_records_owner_user_id_item_id_key" ON "progress_records"("owner_user_id", "item_id");

-- CreateIndex
CREATE INDEX "item_ratings_owner_user_id_updated_at_idx" ON "item_ratings"("owner_user_id", "updated_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "item_ratings_owner_user_id_item_id_key" ON "item_ratings"("owner_user_id", "item_id");

-- CreateIndex
CREATE INDEX "item_moments_owner_user_id_module_created_at_idx" ON "item_moments"("owner_user_id", "module", "created_at" DESC);

-- CreateIndex
CREATE INDEX "discover_import_records_owner_user_id_created_at_idx" ON "discover_import_records"("owner_user_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "discover_import_records_owner_user_id_module_source_source__key" ON "discover_import_records"("owner_user_id", "module", "source", "source_item_id");

-- CreateIndex
CREATE INDEX "calendar_events_owner_user_id_axis_occur_date_idx" ON "calendar_events"("owner_user_id", "axis", "occur_date");

-- CreateIndex
CREATE UNIQUE INDEX "mine_profiles_owner_user_id_key" ON "mine_profiles"("owner_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "settings_profiles_owner_user_id_key" ON "settings_profiles"("owner_user_id");

-- CreateIndex
CREATE INDEX "circle_posts_owner_user_id_created_at_idx" ON "circle_posts"("owner_user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "circle_media_owner_user_id_created_at_idx" ON "circle_media"("owner_user_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "circle_media_post_id_order_index_key" ON "circle_media"("post_id", "order_index");

-- CreateIndex
CREATE UNIQUE INDEX "circle_share_projections_share_id_key" ON "circle_share_projections"("share_id");

-- CreateIndex
CREATE INDEX "circle_share_projections_owner_user_id_created_at_idx" ON "circle_share_projections"("owner_user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "album_assets_owner_user_id_created_at_idx" ON "album_assets"("owner_user_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "album_assets_owner_user_id_hash_key" ON "album_assets"("owner_user_id", "hash");

-- CreateIndex
CREATE INDEX "album_folders_owner_user_id_folder_type_idx" ON "album_folders"("owner_user_id", "folder_type");

-- CreateIndex
CREATE INDEX "album_references_owner_user_id_created_at_idx" ON "album_references"("owner_user_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "album_references_owner_user_id_asset_id_folder_id_key" ON "album_references"("owner_user_id", "asset_id", "folder_id");

-- CreateIndex
CREATE INDEX "outbox_events_status_created_at_idx" ON "outbox_events"("status", "created_at");

-- CreateIndex
CREATE INDEX "outbox_events_owner_user_id_created_at_idx" ON "outbox_events"("owner_user_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "progress_records" ADD CONSTRAINT "progress_records_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_ratings" ADD CONSTRAINT "item_ratings_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_moments" ADD CONSTRAINT "item_moments_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "circle_media" ADD CONSTRAINT "circle_media_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "circle_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "album_references" ADD CONSTRAINT "album_references_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "album_assets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "album_references" ADD CONSTRAINT "album_references_folder_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "album_folders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

