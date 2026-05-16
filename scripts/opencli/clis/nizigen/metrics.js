import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'metrics',
  access: 'read',
  description: "Backend observability snapshot (GET /api/v1/health/metrics)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [],
  columns: ['key','value'],
  func: async (args) => {
    const data = await api('GET', 'health/metrics');
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      return Object.entries(data).map(([key, value]) => ({ key, value: summarize(value, 200) }));
    }
    return single({ key: 'snapshot', value: summarize(data, 200) });
  }
});
