-- CreateTable
CREATE TABLE "comic_image_favorites" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "item_id" UUID NOT NULL,
    "chapter_id" TEXT NOT NULL,
    "chapter_number" INTEGER,
    "page_index" INTEGER NOT NULL,
    "image_url" TEXT NOT NULL,
    "source" TEXT,
    "source_item_id" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "comic_image_favorites_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "comic_image_favorites_owner_item_chapter_page_key" ON "comic_image_favorites"("owner_user_id", "item_id", "chapter_id", "page_index");

-- CreateIndex
CREATE INDEX "comic_image_favorites_owner_user_id_item_id_chapter_id_idx" ON "comic_image_favorites"("owner_user_id", "item_id", "chapter_id");

-- CreateIndex
CREATE INDEX "comic_image_favorites_owner_user_id_created_at_idx" ON "comic_image_favorites"("owner_user_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "comic_image_favorites" ADD CONSTRAINT "comic_image_favorites_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
