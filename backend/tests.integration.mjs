import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { PrismaClient } from '@prisma/client';

const BASE = 'http://127.0.0.1:4000/api/v1';
const prisma = new PrismaClient();

function log(msg) {
  process.stdout.write(`${msg}\n`);
}

async function waitForHealth(timeoutMs = 30000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const r = await fetch(`${BASE}/health`);
      if (r.ok) return;
    } catch {}
    await sleep(500);
  }
  throw new Error('Backend not ready within timeout');
}

async function req(path, { method = 'GET', body, userId } = {}) {
  const headers = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (userId) headers['x-user-id'] = userId;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, text };
}

async function run() {
  const server = spawn('npm', ['run', 'start'], {
    cwd: process.cwd(),
    stdio: ['ignore', 'pipe', 'pipe'],
    env: process.env
  });

  server.stdout.on('data', () => {});
  server.stderr.on('data', () => {});

  try {
    await waitForHealth();
    log('[OK] health ready');

    const suffix = Date.now();

    // 1) dedupe idempotency
    const create1 = await req('/album/assets', {
      method: 'POST',
      userId: 'alice',
      body: {
        hash: `it-hash-${suffix}`,
        storageKey: `it-k1-${suffix}`,
        cloudProvider: 'local',
        originalFilename: 'a.png',
        mimeType: 'image/png',
        sizeBytes: 100
      }
    });
    if (![200, 201].includes(create1.status) || !create1.json?.data?.id) {
      throw new Error(`create1 failed: ${create1.status} ${create1.text}`);
    }

    const create2 = await req('/album/assets', {
      method: 'POST',
      userId: 'alice',
      body: {
        hash: `it-hash-${suffix}`,
        storageKey: `it-k2-${suffix}`,
        cloudProvider: 'local',
        originalFilename: 'b.png',
        mimeType: 'image/png',
        sizeBytes: 200
      }
    });
    if (![200, 201].includes(create2.status) || create2.json?.data?.id !== create1.json.data.id) {
      throw new Error(`dedupe failed: ${create1.text} / ${create2.text}`);
    }
    log('[OK] album dedupe returns same id');

    // 2) owner isolation on references
    const aliceAssetId = create1.json.data.id;
    const bobFolder = await req('/album/assets/folders', {
      method: 'POST',
      userId: 'bob',
      body: { name: `BobFolder-${suffix}` }
    });
    if (![200, 201].includes(bobFolder.status) || !bobFolder.json?.data?.id) {
      throw new Error(`bob folder create failed: ${bobFolder.status} ${bobFolder.text}`);
    }

    const crossRef = await req(`/album/assets/${aliceAssetId}/references`, {
      method: 'POST',
      userId: 'alice',
      body: { folderId: bobFolder.json.data.id }
    });
    if (crossRef.status !== 404) {
      throw new Error(`owner isolation failed: expected 404 got ${crossRef.status} ${crossRef.text}`);
    }
    log('[OK] cross-owner reference blocked with 404');

    // 3) duplicate reference conflict precision
    const aliceFolder = await req('/album/assets/folders', {
      method: 'POST',
      userId: 'alice',
      body: { name: `AliceFolder-${suffix}` }
    });
    if (![200, 201].includes(aliceFolder.status) || !aliceFolder.json?.data?.id) {
      throw new Error(`alice folder create failed: ${aliceFolder.status} ${aliceFolder.text}`);
    }

    const ref1 = await req(`/album/assets/${aliceAssetId}/references`, {
      method: 'POST',
      userId: 'alice',
      body: { folderId: aliceFolder.json.data.id }
    });
    if (![200, 201].includes(ref1.status)) {
      throw new Error(`first reference create failed: ${ref1.status} ${ref1.text}`);
    }

    const ref2 = await req(`/album/assets/${aliceAssetId}/references`, {
      method: 'POST',
      userId: 'alice',
      body: { folderId: aliceFolder.json.data.id }
    });
    if (ref2.status !== 409) {
      throw new Error(`expected duplicate reference 409, got ${ref2.status} ${ref2.text}`);
    }
    log('[OK] duplicate reference returns 409');

    // 4) circle share lifecycle: generate -> public read -> revoke -> not found
    const postCreate = await req('/circle/posts', {
      method: 'POST',
      userId: 'alice',
      body: {
        contentText: `Share Post ${suffix}`,
        mood: 'calm',
        tags: ['integration'],
        mediaUrls: ['https://img.example/1.jpg']
      }
    });
    if (![200, 201].includes(postCreate.status) || !postCreate.json?.data?.id) {
      throw new Error(`circle post create failed: ${postCreate.status} ${postCreate.text}`);
    }

    const postId = postCreate.json.data.id;
    const shareCreate = await req(`/circle/posts/${postId}/share`, {
      method: 'POST',
      userId: 'alice',
      body: { expiresInDays: 3 }
    });
    if (![200, 201].includes(shareCreate.status) || !shareCreate.json?.data?.shareId) {
      throw new Error(`share create failed: ${shareCreate.status} ${shareCreate.text}`);
    }

    const circleOutbox = await prisma.outboxEvent.findMany({
      where: {
        ownerUserId: '6384e2b2-184b-4bf5-aecc-f10ca7a6563c',
        aggregateId: postId,
        eventType: { in: ['circle_post_created', 'circle_album_sync_requested', 'circle_share_generated'] }
      }
    });
    const eventTypes = new Set(circleOutbox.map((x) => x.eventType));
    for (const required of ['circle_post_created', 'circle_album_sync_requested', 'circle_share_generated']) {
      if (!eventTypes.has(required)) {
        throw new Error(`outbox missing ${required} for post ${postId}`);
      }
    }
    log('[OK] circle outbox events persisted');

    const shareId = shareCreate.json.data.shareId;
    const publicRead = await req(`/share/circle/${shareId}`);
    if (publicRead.status !== 200 || publicRead.json?.data?.shareId !== shareId) {
      throw new Error(`public share read failed: ${publicRead.status} ${publicRead.text}`);
    }

    const revoke = await req(`/share/circle/post/${postId}/revoke`, {
      method: 'POST',
      userId: 'alice'
    });
    if (![200, 201].includes(revoke.status)) {
      throw new Error(`share revoke failed: ${revoke.status} ${revoke.text}`);
    }

    const publicReadAfterRevoke = await req(`/share/circle/${shareId}`);
    if (publicReadAfterRevoke.status !== 404) {
      throw new Error(
        `revoked share should be 404, got ${publicReadAfterRevoke.status} ${publicReadAfterRevoke.text}`
      );
    }
    log('[OK] share lifecycle works (create/read/revoke/invalidate)');

    // 5) discover search/import idempotency + health snapshot persistence
    const discoverSearch = await req(`/discover/game?source=steam&q=persona-${suffix}`, {
      userId: 'alice'
    });
    if (discoverSearch.status !== 200 || !Array.isArray(discoverSearch.json?.data) || discoverSearch.json.data.length === 0) {
      throw new Error(`discover search failed: ${discoverSearch.status} ${discoverSearch.text}`);
    }

    const importPayload = {
      module: 'game',
      source: 'steam',
      sourceItemId: `steam-import-${suffix}`,
      payload: {
        title: `Imported-${suffix}`,
        summary: 'integration import'
      }
    };

    const import1 = await req('/discover/import', {
      method: 'POST',
      userId: 'alice',
      body: importPayload
    });
    if (![200, 201].includes(import1.status) || !import1.json?.data?.importRecordId) {
      throw new Error(`discover import1 failed: ${import1.status} ${import1.text}`);
    }

    const importRecordId = import1.json.data.importRecordId;
    const discoverOutbox = await prisma.outboxEvent.findFirst({
      where: {
        ownerUserId: '6384e2b2-184b-4bf5-aecc-f10ca7a6563c',
        aggregateId: importRecordId,
        eventType: 'discover_imported'
      }
    });
    if (!discoverOutbox) {
      throw new Error(`outbox missing discover_imported for record ${importRecordId}`);
    }
    log('[OK] discover outbox event persisted');

    const import2 = await req('/discover/import', {
      method: 'POST',
      userId: 'alice',
      body: importPayload
    });
    if (import2.status !== 409) {
      throw new Error(`discover import duplicate should be 409, got ${import2.status} ${import2.text}`);
    }

    const settings = await req('/settings', { userId: 'alice' });
    if (settings.status !== 200) {
      throw new Error(`settings read failed: ${settings.status} ${settings.text}`);
    }
    const steamHealth = settings.json?.data?.discoverSources?.health?.steam;
    if (!steamHealth || typeof steamHealth.healthy !== 'boolean') {
      throw new Error(`discover source health snapshot missing: ${settings.text}`);
    }

    const calendar = await req('/calendar?axis=future', { userId: 'alice' });
    if (calendar.status !== 200 || !Array.isArray(calendar.json?.data)) {
      throw new Error(`calendar query failed: ${calendar.status} ${calendar.text}`);
    }
    log('[OK] discover import conflict and source health snapshot verified');

    log('\nIntegration checks passed.');
  } finally {
    await prisma.$disconnect();
    server.kill('SIGTERM');
    await sleep(1000);
    if (!server.killed) {
      server.kill('SIGKILL');
    }
  }
}

run().catch((error) => {
  console.error('\nIntegration checks failed:', error.message);
  process.exit(1);
});
