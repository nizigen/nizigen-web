import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'providers-unlink',
  access: 'write',
  description: "Unlink a cloud-provider account (DELETE /api/v1/providers/accounts/:providerType)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'providerType','positional':true,'required':true,'help':'e.g. baidu | quark'}],
  columns: ['providerType','status'],
  func: async (args) => {
    await api('DELETE', `providers/accounts/${args.providerType}`);
    return single({ providerType: args.providerType, status: 'unlinked' });
  }
});
