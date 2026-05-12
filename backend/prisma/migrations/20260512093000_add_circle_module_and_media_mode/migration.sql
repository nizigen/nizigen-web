-- AlterEnum
ALTER TYPE "ModuleType" ADD VALUE IF NOT EXISTS 'circle';

-- CreateEnum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'MediaMode') THEN
    CREATE TYPE "MediaMode" AS ENUM ('upload', 'album_ref');
  END IF;
END$$;

-- AlterTable
ALTER TABLE "circle_media"
  ADD COLUMN IF NOT EXISTS "mode" "MediaMode" NOT NULL DEFAULT 'upload',
  ADD COLUMN IF NOT EXISTS "asset_id" UUID;