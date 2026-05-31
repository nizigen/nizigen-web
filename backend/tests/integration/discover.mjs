import { log, OWNER_ALICE, okStatus } from './helpers.mjs';

export async function runDiscoverScenario({ req, prisma, suffix }) {
  const discoverSearch = await req('/discover/game?source=steam&q=persona', {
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
  if (!okStatus(import1.status) || !import1.json?.data?.importRecordId) {
    throw new Error(`discover import1 failed: ${import1.status} ${import1.text}`);
  }

  const importRecordId = import1.json.data.importRecordId;
  const importedItemId = import1.json.data.importedItemId;
  const discoverOutbox = await prisma.outboxEvent.findFirst({
    where: {
      ownerUserId: OWNER_ALICE,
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
  if (!okStatus(import2.status) || import2.json?.data?.importedItemId !== importedItemId || import2.json?.data?.updatedExisting !== true) {
    throw new Error(`discover import duplicate should refresh existing item, got ${import2.status} ${import2.text}`);
  }

  const settings = await req('/settings', { userId: 'alice' });
  if (settings.status !== 200) {
    throw new Error(`settings read failed: ${settings.status} ${settings.text}`);
  }
  const steamHealth = settings.json?.data?.discoverSources?.health?.steam;
  if (!steamHealth || typeof steamHealth.healthy !== 'boolean') {
    throw new Error(`discover source health snapshot missing: ${settings.text}`);
  }

  log('[OK] discover import dedupe refresh and source health snapshot verified');
  return { importedItemId };
}
