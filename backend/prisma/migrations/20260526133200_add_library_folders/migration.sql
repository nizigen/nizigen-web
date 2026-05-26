CREATE TABLE "library_folders" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "owner_user_id" UUID NOT NULL,
  "created_by_user_id" UUID NOT NULL,
  "updated_by_user_id" UUID NOT NULL,
  "module" "ModuleType" NOT NULL,
  "name" TEXT NOT NULL,
  "parent_id" UUID,
  "cover_item_id" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deleted_at" TIMESTAMPTZ(6),
  CONSTRAINT "library_folders_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "library_folder_items" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "owner_user_id" UUID NOT NULL,
  "folder_id" UUID NOT NULL,
  "item_id" UUID NOT NULL,
  "module" "ModuleType" NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deleted_at" TIMESTAMPTZ(6),
  CONSTRAINT "library_folder_items_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "library_folders_owner_user_id_module_created_at_idx" ON "library_folders"("owner_user_id", "module", "created_at" DESC);
CREATE UNIQUE INDEX "library_folder_items_owner_user_id_folder_id_item_id_key" ON "library_folder_items"("owner_user_id", "folder_id", "item_id");
CREATE INDEX "library_folder_items_owner_user_id_module_created_at_idx" ON "library_folder_items"("owner_user_id", "module", "created_at" DESC);

ALTER TABLE "library_folder_items" ADD CONSTRAINT "library_folder_items_folder_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "library_folders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "library_folder_items" ADD CONSTRAINT "library_folder_items_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
