import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'providers-test',
  access: 'read',
  description: "Test bound cloud-provider connection (POST /api/v1/providers/accounts/:providerType/test)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'providerType','positional':true,'required':true,'help':'e.g. baidu | quark'}],
  columns: ['providerType','ok','detail'],
  func: async (args) => {
    const data = await api('POST', `providers/accounts/${args.providerType}/test`, { body: {} });
    return single({
      providerType: args.providerType,
      ok: data?.ok ?? data?.status === 'ok',
      detail: summarize(data, 200)
    });
  }
});
