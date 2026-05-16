import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'providers',
  access: 'read',
  description: "List bound cloud-provider accounts (GET /api/v1/providers/accounts)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [],
  columns: ['providerType','label','boundAt','expiresAt'],
  func: async (args) => {
    const data = await api('GET', 'providers/accounts');
    const list = Array.isArray(data) ? data : [];
    return list.map(a => ({
      providerType: a.providerType ?? '',
      label: a.label ?? '',
      boundAt: a.boundAt ?? a.createdAt ?? '',
      expiresAt: a.expiresAt ?? ''
    }));
  }
});
