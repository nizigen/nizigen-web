import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'share-revoke',
  access: 'write',
  description: "Revoke a circle post share (POST /api/v1/share/circle/post/:postId/revoke)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'postId','positional':true,'required':true,'help':'Post id'}],
  columns: ['postId','status'],
  func: async (args) => {
    await api('POST', `share/circle/post/${args.postId}/revoke`, { body: {} });
    return single({ postId: args.postId, status: 'revoked' });
  }
});
