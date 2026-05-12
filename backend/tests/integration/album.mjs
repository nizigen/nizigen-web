import { log, okStatus } from './helpers.mjs';

export async function runAlbumScenario({ req, suffix }) {
  const assertListShape = (payload, label) => {
    if (!payload?.data || !Array.isArray(payload.data.items) || !payload.data.meta) {
      throw new Error(`${label} has invalid list shape`);
    }
  };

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
  if (!okStatus(create1.status) || !create1.json?.data?.id) {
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
  if (!okStatus(create2.status) || create2.json?.data?.id !== create1.json.data.id) {
    throw new Error(`dedupe failed: ${create1.text} / ${create2.text}`);
  }

  const albumListAfterCreate = await req('/album/assets?scope=active&page=1&pageSize=10', { userId: 'alice' });
  if (albumListAfterCreate.status !== 200) {
    throw new Error(`album list failed: ${albumListAfterCreate.status} ${albumListAfterCreate.text}`);
  }
  assertListShape(albumListAfterCreate.json, 'album list after create');
  if (!albumListAfterCreate.json.data.items.some((x) => x.id === create1.json.data.id)) {
    throw new Error('album list missing created asset');
  }
  log('[OK] album dedupe returns same id');

  const autoSyncItemId = '6f0f03af-9ec8-4d0d-9db3-111111111111';
  const autoSyncHash = `it-auto-sync-${suffix}`;
  const autoSyncSeed = await req('/album/assets', {
    method: 'POST',
    userId: 'alice',
    body: {
      hash: autoSyncHash,
      storageKey: `it-auto-seed-${suffix}`,
      cloudProvider: 'local',
      originalFilename: 'auto-seed.png',
      mimeType: 'image/png',
      sizeBytes: 128,
      sourceType: 'album_local_upload'
    }
  });
  if (!okStatus(autoSyncSeed.status) || !autoSyncSeed.json?.data?.id) {
    throw new Error(`auto sync seed create failed: ${autoSyncSeed.status} ${autoSyncSeed.text}`);
  }

  const autoSyncRelink = await req('/album/assets', {
    method: 'POST',
    userId: 'alice',
    body: {
      hash: autoSyncHash,
      storageKey: `it-auto-relink-${suffix}`,
      cloudProvider: 'local',
      originalFilename: 'auto-relink.png',
      mimeType: 'image/png',
      sizeBytes: 129,
      sourceType: 'detail_capture',
      module: 'anime',
      itemId: autoSyncItemId
    }
  });
  if (
    !okStatus(autoSyncRelink.status) ||
    !autoSyncRelink.json?.data?.id ||
    autoSyncRelink.json.data.id !== autoSyncSeed.json.data.id
  ) {
    throw new Error(`auto sync relink dedupe failed: ${autoSyncRelink.status} ${autoSyncRelink.text}`);
  }

  const autoSyncSystemList = await req(`/album/assets/system/anime/${autoSyncItemId}?page=1&pageSize=10`, {
    userId: 'alice'
  });
  if (autoSyncSystemList.status !== 200) {
    throw new Error(`auto sync system list failed: ${autoSyncSystemList.status} ${autoSyncSystemList.text}`);
  }
  assertListShape(autoSyncSystemList.json, 'auto sync system list');
  if (!autoSyncSystemList.json.data.items.some((x) => x.id === autoSyncSeed.json.data.id)) {
    throw new Error('auto sync missing system reference for detail_capture asset');
  }
  log('[OK] detail_capture auto-sync creates system reference (including deduped asset)');

  const aliceAssetId = create1.json.data.id;
  const bobFolder = await req('/album/assets/folders', {
    method: 'POST',
    userId: 'bob',
    body: { name: `BobFolder-${suffix}` }
  });
  if (!okStatus(bobFolder.status) || !bobFolder.json?.data?.id) {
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

  const aliceFolder = await req('/album/assets/folders', {
    method: 'POST',
    userId: 'alice',
    body: { name: `AliceFolder-${suffix}` }
  });
  if (!okStatus(aliceFolder.status) || !aliceFolder.json?.data?.id) {
    throw new Error(`alice folder create failed: ${aliceFolder.status} ${aliceFolder.text}`);
  }

  const ref1 = await req(`/album/assets/${aliceAssetId}/references`, {
    method: 'POST',
    userId: 'alice',
    body: { folderId: aliceFolder.json.data.id }
  });
  if (!okStatus(ref1.status)) {
    throw new Error(`first reference create failed: ${ref1.status} ${ref1.text}`);
  }

  const refsList = await req(`/album/assets/${aliceAssetId}/references`, { userId: 'alice' });
  if (refsList.status !== 200 || !Array.isArray(refsList.json?.data) || refsList.json.data.length < 1) {
    throw new Error(`reference list failed: ${refsList.status} ${refsList.text}`);
  }

  const verifyBeforeCleanup = await req(`/album/assets/${aliceAssetId}/verify-cleanup`, {
    method: 'POST',
    userId: 'alice',
    body: {}
  });
  if (!okStatus(verifyBeforeCleanup.status) || verifyBeforeCleanup.json?.data?.canPurge !== false) {
    throw new Error(`verify cleanup (before) failed: ${verifyBeforeCleanup.status} ${verifyBeforeCleanup.text}`);
  }

  const verifyAndCleanup = await req(`/album/assets/${aliceAssetId}/verify-cleanup`, {
    method: 'POST',
    userId: 'alice',
    body: { cleanupDanglingReferences: true }
  });
  if (
    !okStatus(verifyAndCleanup.status) ||
    verifyAndCleanup.json?.data?.canPurge !== true ||
    verifyAndCleanup.json?.data?.cleanedReferences < 1
  ) {
    throw new Error(`verify cleanup (cleanup) failed: ${verifyAndCleanup.status} ${verifyAndCleanup.text}`);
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
  if (!okStatus(trash.status)) {
    throw new Error(`album trash failed: ${trash.status} ${trash.text}`);
  }

  const listAfterTrash = await req('/album/assets?scope=active', { userId: 'alice' });
  if (listAfterTrash.status !== 200) {
    throw new Error(`trashed asset should not appear in list: ${listAfterTrash.text}`);
  }
  assertListShape(listAfterTrash.json, 'list after trash');
  if (listAfterTrash.json.data.items.some((x) => x.id === aliceAssetId)) {
    throw new Error(`trashed asset should not appear in active list: ${listAfterTrash.text}`);
  }

  const trashList = await req('/album/assets?scope=trash', { userId: 'alice' });
  if (trashList.status !== 200) {
    throw new Error(`trash scope list failed: ${trashList.status} ${trashList.text}`);
  }
  assertListShape(trashList.json, 'trash list');
  if (!trashList.json.data.items.some((x) => x.id === aliceAssetId)) {
    throw new Error(`trashed asset should appear in trash list: ${trashList.text}`);
  }

  const restore = await req(`/album/assets/${aliceAssetId}/restore`, {
    method: 'POST',
    userId: 'alice'
  });
  if (!okStatus(restore.status)) {
    throw new Error(`album restore failed: ${restore.status} ${restore.text}`);
  }

  const listAfterRestore = await req('/album/assets?scope=active', { userId: 'alice' });
  if (listAfterRestore.status !== 200) {
    throw new Error(`restored asset should reappear in list: ${listAfterRestore.text}`);
  }
  assertListShape(listAfterRestore.json, 'list after restore');
  if (!listAfterRestore.json.data.items.some((x) => x.id === aliceAssetId)) {
    throw new Error(`restored asset should reappear in active list: ${listAfterRestore.text}`);
  }

  const purge = await req(`/album/assets/${aliceAssetId}/purge`, {
    method: 'DELETE',
    userId: 'alice'
  });
  if (purge.status !== 200) {
    throw new Error(`album purge failed: ${purge.status} ${purge.text}`);
  }

  const listAfterPurge = await req('/album/assets?scope=active', { userId: 'alice' });
  if (listAfterPurge.status !== 200) {
    throw new Error(`purged asset should not appear in list: ${listAfterPurge.text}`);
  }
  assertListShape(listAfterPurge.json, 'list after purge');
  if (listAfterPurge.json.data.items.some((x) => x.id === aliceAssetId)) {
    throw new Error(`purged asset should not appear in active list: ${listAfterPurge.text}`);
  }

  const overview = await req('/album/assets/overview', { userId: 'alice' });
  if (!okStatus(overview.status) || !overview.json?.data?.totals) {
    throw new Error(`album overview failed: ${overview.status} ${overview.text}`);
  }
  if (typeof overview.json.data.totals.totalAssets !== 'number') {
    throw new Error(`album overview missing totals.totalAssets: ${overview.text}`);
  }

  const systemList = await req('/album/assets/system/anime/anime?page=1&pageSize=10', { userId: 'alice' });
  if (systemList.status !== 200) {
    throw new Error(`album system list failed: ${systemList.status} ${systemList.text}`);
  }
  assertListShape(systemList.json, 'system list');
  log('[OK] duplicate reference returns 409');
}
