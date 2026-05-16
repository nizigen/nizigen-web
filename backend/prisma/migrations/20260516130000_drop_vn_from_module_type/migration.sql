-- Drop 'vn' from ModuleType: Postgres doesn't support DROP VALUE on an enum,
-- so we create a new type without 'vn', migrate every column that depends on the old
-- type, then swap names. All rows referencing 'vn' have been cleaned up beforehand.

CREATE TYPE "ModuleType_new" AS ENUM ('anime', 'comic', 'novel', 'game', 'goods', 'circle');

ALTER TABLE "content_items"            ALTER COLUMN "module" TYPE "ModuleType_new" USING ("module"::text::"ModuleType_new");
ALTER TABLE "discover_import_records"  ALTER COLUMN "module" TYPE "ModuleType_new" USING ("module"::text::"ModuleType_new");
ALTER TABLE "calendar_events"          ALTER COLUMN "module" TYPE "ModuleType_new" USING ("module"::text::"ModuleType_new");
ALTER TABLE "item_moments"             ALTER COLUMN "module" TYPE "ModuleType_new" USING ("module"::text::"ModuleType_new");
ALTER TABLE "album_references"         ALTER COLUMN "module" TYPE "ModuleType_new" USING ("module"::text::"ModuleType_new");
ALTER TABLE "album_folders"            ALTER COLUMN "module" TYPE "ModuleType_new" USING ("module"::text::"ModuleType_new");
ALTER TABLE "circle_posts"             ALTER COLUMN "bound_module" TYPE "ModuleType_new" USING ("bound_module"::text::"ModuleType_new");

DROP TYPE "ModuleType";
ALTER TYPE "ModuleType_new" RENAME TO "ModuleType";
