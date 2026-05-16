import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'album-restore',
  access: 'write',
  description: "Restore a trashed album asset (POST /api/v1/album/assets/:id/restore)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'id','positional':true,'required':true,'help':'Asset id'}],
  columns: ['id','status'],
  func: async (args) => {
    await api('POST', `album/assets/${args.id}/restore`, { body: {} });
    return single({ id: args.id, status: 'restored' });
  }
});
