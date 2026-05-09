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

  const calendar = await req('/calendar?axis=future', { userId: 'alice' });
  if (calendar.status !== 200 || !Array.isArray(calendar.json?.data)) {
    throw new Error(`calendar query failed: ${calendar.status} ${calendar.text}`);
  }

  const occurAt = new Date(Date.now() + 86400000);
  const calendarEvent = await prisma.calendarEvent.create({
    data: {
      ownerUserId: '6384e2b2-184b-4bf5-aecc-f10ca7a6563c',
      axis: 'future',
      module: 'game',
      eventType: 'release',
      itemId: importedItemId,
      title: `Calendar-${suffix}`,
      occurAt,
      occurDate: occurAt.toISOString().slice(0, 10),
      source: 'integration'
    }
  });

  const adjust = await req(`/calendar/future/${calendarEvent.id}/adjust`, {
    method: 'POST',
    userId: 'alice',
    body: { occurAt: new Date(Date.now() + 172800000).toISOString() }
  });
  if (!okStatus(adjust.status)) {
    throw new Error(`calendar adjust failed: ${adjust.status} ${adjust.text}`);
  }

  const reset = await req(`/calendar/future/${calendarEvent.id}/reset`, {
    method: 'POST',
    userId: 'alice'
  });
  if (!okStatus(reset.status)) {
    throw new Error(`calendar reset failed: ${reset.status} ${reset.text}`);
  }
}
