-- CreateTable
CREATE TABLE "comic_page_assets" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "item_id" UUID NOT NULL,
    "chapter_id" TEXT NOT NULL,
    "page_index" INTEGER NOT NULL,
    "hash" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "cloud_provider" TEXT,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "local_file_deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "comic_page_assets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "comic_page_assets_owner_user_id_item_id_chapter_id_idx" ON "comic_page_assets"("owner_user_id", "item_id", "chapter_id");

-- CreateIndex
CREATE UNIQUE INDEX "comic_page_assets_owner_item_chapter_page_key" ON "comic_page_assets"("owner_user_id", "item_id", "chapter_id", "page_index");

-- AddForeignKey
ALTER TABLE "comic_page_assets" ADD CONSTRAINT "comic_page_assets_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
