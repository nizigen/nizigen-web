import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'circle-create',
  access: 'write',
  description: "Create a circle post (POST /api/v1/circle/posts)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'body','positional':true,'required':true,'help':'Post text body'},{'name':'visibility','positional':false,'required':false,'default':'private','help':'private | public | friends'},{'name':'data','positional':false,'required':false,'help':'Optional JSON payload for full DTO override'}],
  columns: ['id','createdAt','visibility','body'],
  func: async (args) => {
    const extra = parseJsonArg(args.data, 'data') ?? {};
    const payload = { body: args.body, visibility: args.visibility ?? 'private', ...extra };
    const p = await api('POST', 'circle/posts', { body: payload });
    return single({
      id: p?.id ?? '',
      createdAt: p?.createdAt ?? '',
      visibility: p?.visibility ?? payload.visibility,
      body: summarize(p?.body ?? payload.body, 80)
    });
  }
});
