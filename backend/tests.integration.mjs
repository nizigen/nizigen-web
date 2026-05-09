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

    const albumListAfterCreate = await req('/album/assets', { userId: 'alice' });
    if (albumListAfterCreate.status !== 200 || !Array.isArray(albumListAfterCreate.json?.data)) {
      throw new Error(`album list failed: ${albumListAfterCreate.status} ${albumListAfterCreate.text}`);
    }
    if (!albumListAfterCreate.json.data.some((x) => x.id === create1.json.data.id)) {
      throw new Error('album list missing created asset');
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

    const refsList = await req(`/album/assets/${aliceAssetId}/references`, { userId: 'alice' });
    if (refsList.status !== 200 || !Array.isArray(refsList.json?.data) || refsList.json.data.length < 1) {
      throw new Error(`reference list failed: ${refsList.status} ${refsList.text}`);
    }

    const ref2 = await req(`/album/assets/${aliceAssetId}/references`, {
      method: 'POST',
      userId: 'alice',
      body: { folderId: aliceFolder.json.data.id }
    });
    if (ref2.status !== 409) {
      throw new Error(`expected duplicate reference 409, got ${ref2.status} ${ref2.text}`);
    }

    const folderList = await req('/album/assets/folders', { userId: 'alice' });
    if (folderList.status !== 200 || !Array.isArray(folderList.json?.data)) {
      throw new Error(`folder list failed: ${folderList.status} ${folderList.text}`);
    }
    if (!folderList.json.data.some((x) => x.id === aliceFolder.json.data.id)) {
      throw new Error('folder list missing created folder');
    }

    const trash = await req(`/album/assets/${aliceAssetId}/trash`, {
      method: 'POST',
      userId: 'alice'
    });
    if (![200, 201].includes(trash.status)) {
      throw new Error(`album trash failed: ${trash.status} ${trash.text}`);
    }

    const listAfterTrash = await req('/album/assets', { userId: 'alice' });
    if (listAfterTrash.status !== 200 || listAfterTrash.json.data.some((x) => x.id === aliceAssetId)) {
      throw new Error(`trashed asset should not appear in list: ${listAfterTrash.text}`);
    }

    const restore = await req(`/album/assets/${aliceAssetId}/restore`, {
      method: 'POST',
      userId: 'alice'
    });
    if (![200, 201].includes(restore.status)) {
      throw new Error(`album restore failed: ${restore.status} ${restore.text}`);
    }

    const listAfterRestore = await req('/album/assets', { userId: 'alice' });
    if (listAfterRestore.status !== 200 || !listAfterRestore.json.data.some((x) => x.id === aliceAssetId)) {
      throw new Error(`restored asset should reappear in list: ${listAfterRestore.text}`);
    }

    const purge = await req(`/album/assets/${aliceAssetId}/purge`, {
      method: 'DELETE',
      userId: 'alice'
    });
    if (purge.status !== 200) {
      throw new Error(`album purge failed: ${purge.status} ${purge.text}`);
    }

    const listAfterPurge = await req('/album/assets', { userId: 'alice' });
    if (listAfterPurge.status !== 200 || listAfterPurge.json.data.some((x) => x.id === aliceAssetId)) {
      throw new Error(`purged asset should not appear in list: ${listAfterPurge.text}`);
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

    const circleList = await req('/circle/posts', { userId: 'alice' });
    if (circleList.status !== 200 || !Array.isArray(circleList.json?.data)) {
      throw new Error(`circle list failed: ${circleList.status} ${circleList.text}`);
    }
    const hasPost = circleList.json.data.some((x) => x.id === postId);
    if (!hasPost) {
      throw new Error(`circle list does not contain created post ${postId}`);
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
    const importedItemId = import1.json.data.importedItemId;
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

    const dashboard = await req('/dashboard', { userId: 'alice' });
    if (dashboard.status !== 200 || !dashboard.json?.data?.snapshots) {
      throw new Error(`dashboard failed: ${dashboard.status} ${dashboard.text}`);
    }

    const library = await req('/library/game', { userId: 'alice' });
    if (library.status !== 200 || !Array.isArray(library.json?.data)) {
      throw new Error(`library failed: ${library.status} ${library.text}`);
    }
    const libraryHasImported = library.json.data.some((x) => x.id === importedItemId);
    if (!libraryHasImported) {
      throw new Error(`library does not contain imported item ${importedItemId}`);
    }

    const detail = await req(`/detail/game/${importedItemId}`, { userId: 'alice' });
    if (detail.status !== 200 || detail.json?.data?.id !== importedItemId) {
      throw new Error(`detail failed: ${detail.status} ${detail.text}`);
    }

    const minePatchProfile = await req('/mine/profile', {
      method: 'PATCH',
      userId: 'alice',
      body: {
        displayName: `Alice-${suffix}`,
        headline: 'Integration headline',
        bio: 'Integration bio',
        identityTags: ['tag1', 'tag2']
      }
    });
    if (minePatchProfile.status !== 200) {
      throw new Error(`mine patch profile failed: ${minePatchProfile.status} ${minePatchProfile.text}`);
    }

    const minePatchShare = await req('/mine/share-policy', {
      method: 'PATCH',
      userId: 'alice',
      body: { enabled: true, publicSections: ['profile'] }
    });
    if (minePatchShare.status !== 200) {
      throw new Error(`mine patch share-policy failed: ${minePatchShare.status} ${minePatchShare.text}`);
    }

    const minePatchFavorites = await req('/mine/favorites', {
      method: 'PATCH',
      userId: 'alice',
      body: { favorites: { game: [importedItemId] } }
    });
    if (minePatchFavorites.status !== 200) {
      throw new Error(`mine patch favorites failed: ${minePatchFavorites.status} ${minePatchFavorites.text}`);
    }

    const minePatchScope = await req('/mine/scope', {
      method: 'PATCH',
      userId: 'alice',
      body: { scope: { modules: ['game'] } }
    });
    if (minePatchScope.status !== 200) {
      throw new Error(`mine patch scope failed: ${minePatchScope.status} ${minePatchScope.text}`);
    }

    const mineGet = await req('/mine/profile', { userId: 'alice' });
    if (mineGet.status !== 200 || !mineGet.json?.data?.profile?.displayName) {
      throw new Error(`mine get profile failed: ${mineGet.status} ${mineGet.text}`);
    }

    const settingsPatch = await req('/settings/section', {
      method: 'PATCH',
      userId: 'alice',
      body: {
        section: 'appearance',
        payload: { theme: 'light', density: 'compact' }
      }
    });
    if (settingsPatch.status !== 200) {
      throw new Error(`settings patch failed: ${settingsPatch.status} ${settingsPatch.text}`);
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

    const calendarEvent = await prisma.calendarEvent.create({
      data: {
        ownerUserId: '6384e2b2-184b-4bf5-aecc-f10ca7a6563c',
        axis: 'future',
        module: 'game',
        eventType: 'release',
        itemId: importedItemId,
        title: `Calendar-${suffix}`,
        occurAt: new Date(Date.now() + 86400000),
        occurDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
        source: 'integration'
      }
    });

    const adjust = await req(`/calendar/future/${calendarEvent.id}/adjust`, {
      method: 'POST',
      userId: 'alice',
      body: { occurAt: new Date(Date.now() + 172800000).toISOString() }
    });
    if (![200, 201].includes(adjust.status)) {
      throw new Error(`calendar adjust failed: ${adjust.status} ${adjust.text}`);
    }

    const reset = await req(`/calendar/future/${calendarEvent.id}/reset`, {
      method: 'POST',
      userId: 'alice'
    });
    if (![200, 201].includes(reset.status)) {
      throw new Error(`calendar reset failed: ${reset.status} ${reset.text}`);
    }

    const circleDelete = await req(`/circle/posts/${postId}`, {
      method: 'DELETE',
      userId: 'alice'
    });
    if (circleDelete.status !== 200) {
      throw new Error(`circle delete failed: ${circleDelete.status} ${circleDelete.text}`);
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
