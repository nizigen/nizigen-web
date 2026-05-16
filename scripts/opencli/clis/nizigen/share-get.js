import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'share-get',
  access: 'read',
  description: "Resolve a public share token (GET /api/v1/share/circle/:shareId) — public endpoint, no auth",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'shareId','positional':true,'required':true,'help':'Share token (e.g. demo-token)'}],
  columns: ['field','value'],
  func: async (args) => {
    const data = await api('GET', `share/circle/${args.shareId}`);
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      return Object.entries(data).map(([field, value]) => ({ field, value: summarize(value, 200) }));
    }
    return single({ field: 'root', value: summarize(data, 200) });
  }
});
