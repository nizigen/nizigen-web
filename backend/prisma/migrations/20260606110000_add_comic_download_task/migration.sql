-- CreateTable
CREATE TABLE "comic_download_tasks" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "item_id" UUID NOT NULL,
    "chapter_id" TEXT NOT NULL,
    "chapter_title" TEXT,
    "status" TEXT NOT NULL,
    "pages_total" INTEGER NOT NULL DEFAULT 0,
    "pages_done" INTEGER NOT NULL DEFAULT 0,
    "queue_order" INTEGER NOT NULL,
    "error" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "comic_download_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "comic_download_tasks_owner_user_id_status_queue_order_idx" ON "comic_download_tasks"("owner_user_id", "status", "queue_order");

-- CreateIndex
CREATE UNIQUE INDEX "comic_download_tasks_owner_item_chapter_key" ON "comic_download_tasks"("owner_user_id", "item_id", "chapter_id");

-- AddForeignKey
ALTER TABLE "comic_download_tasks" ADD CONSTRAINT "comic_download_tasks_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
