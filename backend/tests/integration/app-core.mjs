import { okStatus } from './helpers.mjs';

export async function runAppCoreScenario({ req, prisma, importedItemId, suffix }) {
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

  const rawProgress = await prisma.progressRecord.create({
    data: {
      ownerUserId: '6384e2b2-184b-4bf5-aecc-f10ca7a6563c',
      createdByUserId: '6384e2b2-184b-4bf5-aecc-f10ca7a6563c',
      updatedByUserId: '6384e2b2-184b-4bf5-aecc-f10ca7a6563c',
      itemId: importedItemId,
      current: 1,
      total: 12,
      unit: 'ep',
      status: 'ongoing'
    }
  });

  const patchProgress = await req(`/detail/game/${importedItemId}/progress`, {
    method: 'PATCH',
    userId: 'alice',
    body: {
      current: 2,
      total: 12,
      unit: 'ep',
      status: 'ongoing',
      expectedUpdatedAt: rawProgress.updatedAt.toISOString()
    }
  });
  if (patchProgress.status !== 200) {
    throw new Error(`detail patch progress failed: ${patchProgress.status} ${patchProgress.text}`);
  }

  const staleProgressConflict = await req(`/detail/game/${importedItemId}/progress`, {
    method: 'PATCH',
    userId: 'alice',
    body: {
      current: 3,
      total: 12,
      unit: 'ep',
      status: 'ongoing',
      expectedUpdatedAt: rawProgress.updatedAt.toISOString()
    }
  });
  if (staleProgressConflict.status !== 409) {
    throw new Error(`detail optimistic-lock should be 409: ${staleProgressConflict.status} ${staleProgressConflict.text}`);
  }

  const patchRating = await req(`/detail/game/${importedItemId}/rating`, {
    method: 'PATCH',
    userId: 'alice',
    body: {
      score: 8.5,
      expectedUpdatedAt: new Date(0).toISOString()
    }
  });
  if (patchRating.status !== 200) {
    throw new Error(`detail patch rating failed: ${patchRating.status} ${patchRating.text}`);
  }

  const createMoment = await req(`/detail/game/${importedItemId}/moments`, {
    method: 'POST',
    userId: 'alice',
    body: {
      contentText: `integration moment ${suffix}`,
      anchor: { chapter: 2 }
    }
  });
  if (createMoment.status !== 201) {
    throw new Error(`detail create moment failed: ${createMoment.status} ${createMoment.text}`);
  }

  const bobForbidden = await req(`/detail/game/${importedItemId}`, { userId: 'bob' });
  if (bobForbidden.status !== 404) {
    throw new Error(`owner isolation failed, expected 404 for bob: ${bobForbidden.status} ${bobForbidden.text}`);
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

  const minePreview = await req('/mine/share', { userId: 'alice' });
  if (
    minePreview.status !== 200 ||
    minePreview.json?.data?.enabled !== true ||
    !minePreview.json?.data?.payload?.profile
  ) {
    throw new Error(`mine share preview failed: ${minePreview.status} ${minePreview.text}`);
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

  const calendar = await req('/calendar/week-grid?module=anime', { userId: 'alice' });
  if (calendar.status !== 200 || !Array.isArray(calendar.json?.data?.days) || calendar.json.data.days.length !== 7) {
    throw new Error(`calendar week-grid failed: ${calendar.status} ${calendar.text}`);
  }

  const outbox = await prisma.outboxEvent.create({
    data: {
      ownerUserId: '6384e2b2-184b-4bf5-aecc-f10ca7a6563c',
      eventType: 'discover_imported',
      aggregateType: 'discover_import_record',
      aggregateId: importedItemId,
      payloadJson: {
        itemId: importedItemId,
        module: 'anime',
        title: `Imported-${suffix}`,
        occurredAt: new Date().toISOString()
      }
    }
  });
  const calendarAfterConsume = await req('/calendar/week-grid?module=anime', { userId: 'alice' });
  if (calendarAfterConsume.status !== 200 || !Array.isArray(calendarAfterConsume.json?.data?.days)) {
    throw new Error(`calendar week-grid (post-consume) failed: ${calendarAfterConsume.status} ${calendarAfterConsume.text}`);
  }
  const outboxDone = await prisma.outboxEvent.findUnique({ where: { id: outbox.id } });
  if (outboxDone?.status !== 'done') {
    throw new Error('calendar outbox consumption did not mark event done');
  }

  const occurAt = new Date(Date.now() + 86400000);
  const calendarEvent = await prisma.calendarEvent.create({
    data: {
      ownerUserId: '6384e2b2-184b-4bf5-aecc-f10ca7a6563c',
      axis: 'future',
      module: 'anime',
      eventType: 'release',
      itemId: importedItemId,
      title: `Calendar-${suffix}`,
      occurAt,
      occurDate: occurAt.toISOString().slice(0, 10),
      source: 'integration'
    }
  });

  const adjust = await req(`/calendar/events/${calendarEvent.id}/adjust`, {
    method: 'POST',
    userId: 'alice',
    body: { occurAt: new Date(Date.now() + 172800000).toISOString() }
  });
  if (!okStatus(adjust.status)) {
    throw new Error(`calendar adjust failed: ${adjust.status} ${adjust.text}`);
  }

  const reset = await req(`/calendar/events/${calendarEvent.id}/reset`, {
    method: 'POST',
    userId: 'alice'
  });
  if (!okStatus(reset.status)) {
    throw new Error(`calendar reset failed: ${reset.status} ${reset.text}`);
  }

  const metrics = await req('/health/metrics');
  if (
    metrics.status !== 200 ||
    !metrics.json?.data?.counters ||
    typeof metrics.json?.data?.alerts?.errorRate5mExceeded !== 'boolean'
  ) {
    throw new Error(`health metrics failed: ${metrics.status} ${metrics.text}`);
  }
}
