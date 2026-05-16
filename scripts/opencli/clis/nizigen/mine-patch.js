import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'mine-patch',
  access: 'write',
  description: "Patch your mine profile (PATCH /api/v1/mine/profile)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'data','positional':true,'required':true,'help':'JSON body (UpdateMineProfileDto)'}],
  columns: ['status'],
  func: async (args) => {
    const payload = parseJsonArg(args.data, 'data') ?? {};
    await api('PATCH', 'mine/profile', { body: payload });
    return single({ status: 'updated' });
  }
});
