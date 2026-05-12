-- CreateTable
CREATE TABLE "cloud_provider_accounts" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "provider_type" TEXT NOT NULL,
    "provider_label" TEXT,
    "app_key" TEXT,
    "app_secret" TEXT,
    "access_token" TEXT,
    "refresh_token" TEXT,
    "token_expires_at" TIMESTAMP(3),
    "token_scope" TEXT,
    "user_name" TEXT,
    "avatar_url" TEXT,
    "storage_used" BIGINT,
    "storage_capacity" BIGINT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "bound_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_used_at" TIMESTAMP(3),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "cloud_provider_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "cloud_provider_accounts_owner_user_id_idx" ON "cloud_provider_accounts"("owner_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "cloud_provider_accounts_owner_user_id_provider_type_key" ON "cloud_provider_accounts"("owner_user_id", "provider_type");
