import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, single } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'discover-imported',
  access: 'read',
  description: 'Check whether a source item is already imported (GET /api/v1/discover/:module/imported-item)',
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [
    { name: 'module', positional: true, required: true,
      choices: ['anime', 'comic', 'novel', 'game', 'goods', 'vn','circle'],
      help: 'Module key' },
    { name: 'source', positional: false, required: true, help: 'Source key (bangumi|anilist|steam|...)' },
    { name: 'sourceItemId', positional: false, required: true, help: 'Source item id' }
  ],
  columns: ['module', 'source', 'sourceItemId', 'importedItemId'],
  func: async (args) => {
    const q = new URLSearchParams({ source: args.source, sourceItemId: args.sourceItemId });
    const data = await api('GET', `discover/${args.module}/imported-item?${q.toString()}`);
    return single({
      module: args.module,
      source: args.source,
      sourceItemId: args.sourceItemId,
      importedItemId: data?.importedItemId ?? null
    });
  }
});
