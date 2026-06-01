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

  const settingsDataBackupPatch = await req('/settings/section', {
    method: 'PATCH',
    userId: 'alice',
    body: {
      section: 'dataBackup',
      payload: {
        lastLibraryBackupOperation: {
          kind: 'cloud_push',
          target: 'integration:test-backup.json',
          completedAt: '2026-06-01T00:00:00.000Z',
          message: 'integration backup status'
        }
      }
    }
  });
  if (settingsDataBackupPatch.status !== 200) {
    throw new Error(`settings dataBackup patch failed: ${settingsDataBackupPatch.status} ${settingsDataBackupPatch.text}`);
  }

  const settingsReadback = await req('/settings', { userId: 'alice' });
  if (
    settingsReadback.status !== 200 ||
    settingsReadback.json?.data?.appearance?.theme !== 'light' ||
    settingsReadback.json?.data?.dataBackup?.lastLibraryBackupOperation?.target !== 'integration:test-backup.json'
  ) {
    throw new Error(`settings dataBackup readback failed: ${settingsReadback.status} ${settingsReadback.text}`);
  }

  const calendar = await req('/calendar/week-grid?module=anime', { userId: 'alice' });
  if (calendar.status !== 200 || !Array.isArray(calendar.json?.data?.days) || calendar.json.data.days.length !== 7) {
    throw new Error(`calendar week-grid failed: ${calendar.status} ${calendar.text}`);
  }

  const animeItem = await prisma.contentItem.create({
    data: {
      ownerUserId: '6384e2b2-184b-4bf5-aecc-f10ca7a6563c',
      createdByUserId: '6384e2b2-184b-4bf5-aecc-f10ca7a6563c',
      updatedByUserId: '6384e2b2-184b-4bf5-aecc-f10ca7a6563c',
      module: 'anime',
      source: 'bangumi',
      sourceItemId: `calendar-anime-${suffix}`,
      title: `Calendar Anime-${suffix}`,
      metadata: {
        nextAiringEpisode: {
          occurAt: '2026-05-22T14:30:00.000Z',
          episodeLabel: '第 8 话',
          provider: 'integration',
          recurrence: 'R/2026-05-22T14:30:00.000Z/P7D'
        }
      }
    }
  });
  const calendarFromMetadata = await req('/calendar/week-grid?module=anime&week=2026-W21', { userId: 'alice' });
  if (calendarFromMetadata.status !== 200 || !Array.isArray(calendarFromMetadata.json?.data?.days)) {
    throw new Error(`calendar week-grid (metadata) failed: ${calendarFromMetadata.status} ${calendarFromMetadata.text}`);
  }
  const calendarHasAnime = calendarFromMetadata.json.data.days
    .flatMap((day) => day.items)
    .some((item) => item.itemId === animeItem.id && item.title === animeItem.title);
  if (!calendarHasAnime) {
    throw new Error('calendar week-grid did not include metadata scheduled anime');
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
