import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'mine',
  access: 'read',
  description: "Get your mine profile (GET /api/v1/mine/profile)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [],
  columns: ['field','value'],
  func: async (args) => {
    const data = await api('GET', 'mine/profile');
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      return Object.entries(data).map(([field, value]) => ({ field, value: summarize(value, 200) }));
    }
    return single({ field: 'root', value: summarize(data, 200) });
  }
});
