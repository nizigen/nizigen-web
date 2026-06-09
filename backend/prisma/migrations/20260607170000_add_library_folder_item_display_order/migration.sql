ALTER TABLE "library_folder_items" ADD COLUMN "display_order" INTEGER;

WITH ranked_folder_items AS (
  SELECT
    "id",
    ROW_NUMBER() OVER (
      PARTITION BY "owner_user_id", "folder_id"
      ORDER BY "created_at" ASC, "id" ASC
    ) - 1 AS "next_display_order"
  FROM "library_folder_items"
  WHERE "deleted_at" IS NULL
)
UPDATE "library_folder_items" AS "item"
SET "display_order" = ranked_folder_items."next_display_order"
FROM ranked_folder_items
WHERE "item"."id" = ranked_folder_items."id";

CREATE INDEX "library_folder_items_owner_user_id_folder_id_display_order_idx"
  ON "library_folder_items"("owner_user_id", "folder_id", "display_order");
