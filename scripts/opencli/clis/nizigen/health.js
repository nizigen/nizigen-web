import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'health',
  access: 'read',
  description: "Backend liveness probe (GET /api/v1/health)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [],
  columns: ['status','timestamp'],
  func: async (args) => {
    const data = await api('GET', 'health');
    return single({ status: data.status, timestamp: data.timestamp });
  }
});
