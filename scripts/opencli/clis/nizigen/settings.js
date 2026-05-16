import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'settings',
  access: 'read',
  description: "Get user settings (GET /api/v1/settings)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [],
  columns: ['section','value'],
  func: async (args) => {
    const data = await api('GET', 'settings');
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      return Object.entries(data).map(([section, value]) => ({ section, value: summarize(value, 200) }));
    }
    return single({ section: 'root', value: summarize(data, 200) });
  }
});
