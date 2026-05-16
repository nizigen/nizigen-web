import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'album-overview',
  access: 'read',
  description: "Album overview counts (GET /api/v1/album/assets/overview)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [],
  columns: ['key','value'],
  func: async (args) => {
    const data = await api('GET', 'album/assets/overview');
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      return Object.entries(data).map(([key, value]) => ({ key, value: summarize(value, 120) }));
    }
    return single({ key: 'root', value: summarize(data, 200) });
  }
});
