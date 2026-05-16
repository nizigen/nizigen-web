import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'album-purge',
  access: 'write',
  description: "Hard-delete a trashed album asset (DELETE /api/v1/album/assets/:id/purge)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'id','positional':true,'required':true,'help':'Asset id'}],
  columns: ['id','status'],
  func: async (args) => {
    await api('DELETE', `album/assets/${args.id}/purge`);
    return single({ id: args.id, status: 'purged' });
  }
});
