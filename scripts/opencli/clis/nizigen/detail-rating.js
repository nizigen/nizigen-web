import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'detail-rating',
  access: 'write',
  description: "Patch rating on a detail item (PATCH /api/v1/detail/:module/:id/rating)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'module','positional':true,'required':true,'help':'Module key','choices':['anime','comic','novel','game','goods','vn','circle']},{'name':'id','positional':true,'required':true,'help':'Item id'},{'name':'rating','positional':false,'required':true,'help':'Rating value (number 0-10)'},{'name':'data','positional':false,'required':false,'help':'Optional JSON override'}],
  columns: ['module','id','rating','status'],
  func: async (args) => {
    const extra = parseJsonArg(args.data, 'data') ?? {};
    const payload = { rating: Number(args.rating), ...extra };
    await api('PATCH', `detail/${args.module}/${args.id}/rating`, { body: payload });
    return single({ module: args.module, id: args.id, rating: payload.rating, status: 'updated' });
  }
});
