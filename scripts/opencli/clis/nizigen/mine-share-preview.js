import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'mine-share-preview',
  access: 'read',
  description: "Get public share preview for current user (GET /api/v1/mine/share)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [],
  columns: ['field','value'],
  func: async (args) => {
    const data = await api('GET', 'mine/share');
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      return Object.entries(data).map(([field, value]) => ({ field, value: summarize(value, 200) }));
    }
    return single({ field: 'root', value: summarize(data, 200) });
  }
});
