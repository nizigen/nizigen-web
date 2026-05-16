import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'circle-share',
  access: 'write',
  description: "Create a share link for a circle post (POST /api/v1/circle/posts/:id/share)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'id','positional':true,'required':true,'help':'Post id'},{'name':'data','positional':false,'required':false,'help':'Optional JSON share DTO override'}],
  columns: ['shareId','url','expiresAt'],
  func: async (args) => {
    const payload = parseJsonArg(args.data, 'data') ?? {};
    const s = await api('POST', `circle/posts/${args.id}/share`, { body: payload });
    return single({
      shareId: s?.shareId ?? s?.id ?? '',
      url: s?.url ?? '',
      expiresAt: s?.expiresAt ?? ''
    });
  }
});
