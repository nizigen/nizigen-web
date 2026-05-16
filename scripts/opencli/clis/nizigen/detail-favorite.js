import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'detail-favorite',
  access: 'write',
  description: "Patch favorite flag on a detail item (PATCH /api/v1/detail/:module/:id/favorite)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'module','positional':true,'required':true,'help':'Module key','choices':['anime','comic','novel','game','goods','vn','circle']},{'name':'id','positional':true,'required':true,'help':'Item id'},{'name':'favorite','positional':false,'required':true,'help':'true | false'}],
  columns: ['module','id','favorite','status'],
  func: async (args) => {
    const fav = String(args.favorite).toLowerCase() === 'true';
    await api('PATCH', `detail/${args.module}/${args.id}/favorite`, { body: { favorite: fav } });
    return single({ module: args.module, id: args.id, favorite: fav, status: 'updated' });
  }
});
