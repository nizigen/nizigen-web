import { PrismaClient } from "@prisma/client";
import { encryptProviderSecret } from "../src/modules/cloud-provider/security/provider-secret-crypto";

const prisma = new PrismaClient();

async function main() {
  // Upsert a demo Baidu Netdisk bound account for default test user
  const demoAccount = await prisma.cloudProviderAccount.upsert({
    where: {
      ownerUserId_providerType: {
        ownerUserId: "11111111-1111-4111-8111-111111111111",
        providerType: "baidu"
      }
    },
    create: {
      ownerUserId: "11111111-1111-4111-8111-111111111111",
      providerType: "baidu",
      providerLabel: "百度网盘",
      userName: "DemoUser",
      storageUsed: BigInt(322122547200),   // ~300 GB
      storageCapacity: BigInt(1099511627776), // 1 TB
      isActive: true,
      accessToken: encryptProviderSecret("demo_access_token_placeholder"),
      refreshToken: encryptProviderSecret("demo_refresh_token_placeholder"),
      tokenExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      tokenScope: "basic,netdisk"
    },
    update: {
      storageUsed: BigInt(322122547200),
      storageCapacity: BigInt(1099511627776),
      isActive: true
    }
  });

  console.log("Seeded cloud provider account:", demoAccount.id, "for user", demoAccount.ownerUserId);
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
