import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'mine-scope',
  access: 'write',
  description: "Patch mine scope (PATCH /api/v1/mine/scope)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'data','positional':true,'required':true,'help':'JSON body (UpdateMineScopeDto)'}],
  columns: ['status'],
  func: async (args) => {
    const payload = parseJsonArg(args.data, 'data') ?? {};
    await api('PATCH', 'mine/scope', { body: payload });
    return single({ status: 'updated' });
  }
});
