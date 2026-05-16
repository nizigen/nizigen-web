import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'detail-progress',
  access: 'write',
  description: "Patch progress on a detail item (PATCH /api/v1/detail/:module/:id/progress)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'module','positional':true,'required':true,'help':'Module key','choices':['anime','comic','novel','game','goods','vn','circle']},{'name':'id','positional':true,'required':true,'help':'Item id'},{'name':'data','positional':false,'required':true,'help':'JSON body (e.g. {\'progress\':12})'}],
  columns: ['module','id','status'],
  func: async (args) => {
    const payload = parseJsonArg(args.data, 'data') ?? {};
    await api('PATCH', `detail/${args.module}/${args.id}/progress`, { body: payload });
    return single({ module: args.module, id: args.id, status: 'updated' });
  }
});
