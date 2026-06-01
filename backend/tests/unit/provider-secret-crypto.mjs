import test from "node:test";
import assert from "node:assert/strict";
import {
  decryptProviderSecret,
  encryptProviderSecret,
  isEncryptedProviderSecret
} from "../../dist/modules/cloud-provider/security/provider-secret-crypto.js";
import { ProviderAccountRepository } from "../../dist/modules/cloud-provider/repositories/provider-account.repository.js";

test("provider secret crypto stores tokens as encrypted envelopes", () => {
  const encrypted = encryptProviderSecret("access-token-value");

  assert.notEqual(encrypted, "access-token-value");
  assert.equal(isEncryptedProviderSecret(encrypted), true);
  assert.equal(decryptProviderSecret(encrypted), "access-token-value");
});

test("provider secret crypto remains compatible with existing plaintext values", () => {
  assert.equal(isEncryptedProviderSecret("legacy-token"), false);
  assert.equal(decryptProviderSecret("legacy-token"), "legacy-token");
  assert.equal(decryptProviderSecret(null), null);
  const encrypted = encryptProviderSecret("refresh-token-value");
  assert.equal(encryptProviderSecret(encrypted), encrypted);
});

test("provider account repository encrypts token fields before storage and returns decrypted values", async () => {
  let storedCreate = null;
  const now = new Date("2026-06-01T00:00:00.000Z");
  const repo = new ProviderAccountRepository({
    cloudProviderAccount: {
      async upsert({ create }) {
        storedCreate = create;
        return {
          id: "account-1",
          ownerUserId: create.ownerUserId,
          providerType: create.providerType,
          providerLabel: null,
          appKey: null,
          appSecret: create.appSecret,
          accessToken: create.accessToken,
          refreshToken: create.refreshToken,
          tokenExpiresAt: null,
          tokenScope: null,
          userName: null,
          avatarUrl: null,
          storageUsed: null,
          storageCapacity: null,
          isActive: true,
          boundAt: now,
          lastUsedAt: null,
          createdAt: now,
          updatedAt: now,
          deletedAt: null
        };
      }
    }
  });

  const account = await repo.upsert("user-1", "baidu", {
    appSecret: "app-secret",
    accessToken: "access-token",
    refreshToken: "refresh-token"
  });

  assert.notEqual(storedCreate.accessToken, "access-token");
  assert.notEqual(storedCreate.refreshToken, "refresh-token");
  assert.notEqual(storedCreate.appSecret, "app-secret");
  assert.equal(isEncryptedProviderSecret(storedCreate.accessToken), true);
  assert.equal(account.accessToken, "access-token");
  assert.equal(account.refreshToken, "refresh-token");
  assert.equal(account.appSecret, "app-secret");
});
