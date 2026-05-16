import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'detail-moment',
  access: 'write',
  description: "Append a moment to a detail item (POST /api/v1/detail/:module/:id/moments)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'module','positional':true,'required':true,'help':'Module key','choices':['anime','comic','novel','game','goods','vn','circle']},{'name':'id','positional':true,'required':true,'help':'Item id'},{'name':'data','positional':false,'required':true,'help':'JSON moment body'}],
  columns: ['module','id','momentId','status'],
  func: async (args) => {
    const payload = parseJsonArg(args.data, 'data') ?? {};
    const m = await api('POST', `detail/${args.module}/${args.id}/moments`, { body: payload });
    return single({ module: args.module, id: args.id, momentId: m?.id ?? '', status: 'created' });
  }
});
