import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'dashboard',
  access: 'read',
  description: "Get dashboard overview (GET /api/v1/dashboard)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [],
  columns: ['section','value'],
  func: async (args) => {
    const data = await api('GET', 'dashboard');
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      return Object.entries(data).map(([section, value]) => ({ section, value: summarize(value, 200) }));
    }
    return single({ section: 'root', value: summarize(data, 200) });
  }
});
