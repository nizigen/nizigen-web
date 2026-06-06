ALTER TABLE "progress_records" ADD COLUMN "page" INTEGER;
ALTER TABLE "progress_records" ADD COLUMN "max_page" INTEGER;
ALTER TABLE "progress_records" ADD COLUMN "chapter_group" TEXT;
ALTER TABLE "progress_records" ADD COLUMN "read_episodes_json" JSONB;
