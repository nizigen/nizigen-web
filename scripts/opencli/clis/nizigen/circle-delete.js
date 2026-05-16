import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'circle-delete',
  access: 'write',
  description: "Delete a circle post (DELETE /api/v1/circle/posts/:id)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'id','positional':true,'required':true,'help':'Post id'}],
  columns: ['id','status'],
  func: async (args) => {
    await api('DELETE', `circle/posts/${args.id}`);
    return single({ id: args.id, status: 'deleted' });
  }
});
