import { prisma, req, startServer, stopServer, waitForHealth } from "./tests/integration/helpers.mjs";

async function runShareContract() {
  const suffix = Date.now();
  const postCreate = await req("/circle/posts", {
    method: "POST",
    userId: "alice",
    body: {
      contentText: `Contract Post ${suffix}`,
      mood: "calm",
      tags: ["contract"],
      media: [{ mode: "upload", tempUploadKey: "https://img.example/contract.jpg", mimeType: "image/jpeg" }]
    }
  });
  if (postCreate.status !== 201 || !postCreate.json?.data?.id) {
    throw new Error(`contract post create failed: ${postCreate.status} ${postCreate.text}`);
  }

  const postId = postCreate.json.data.id;
  const shareCreate = await req(`/circle/posts/${postId}/share`, {
    method: "POST",
    userId: "alice",
    body: { expiresInDays: 1 }
  });
  if (shareCreate.status !== 201 || !shareCreate.json?.data?.shareId) {
    throw new Error(`contract share create failed: ${shareCreate.status} ${shareCreate.text}`);
  }

  const shareRead = await req(`/share/circle/${shareCreate.json.data.shareId}`);
  if (shareRead.status !== 200) {
    throw new Error(`contract share read failed: ${shareRead.status} ${shareRead.text}`);
  }

  const payloadText = JSON.stringify(shareRead.json?.data?.payload ?? {});
  for (const banned of ["ownerUserId", "createdByUserId", "updatedByUserId", "deletedAt", "postId", "itemId"]) {
    if (payloadText.includes(banned)) {
      throw new Error(`share payload leaked forbidden field: ${banned}`);
    }
  }
}

async function run() {
  const server = startServer();
  try {
    await waitForHealth();
    await runShareContract();
    process.stdout.write("Contract checks passed.\n");
  } finally {
    await prisma.$disconnect();
    await stopServer(server);
  }
}

run().catch((error) => {
  console.error("Contract checks failed:", error.message);
  process.exit(1);
});
