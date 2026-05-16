import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'detail',
  access: 'read',
  description: "Get a detail page (GET /api/v1/detail/:module/:id)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'module','positional':true,'required':true,'help':'Module key','choices':['anime','comic','novel','game','goods','vn','circle']},{'name':'id','positional':true,'required':true,'help':'Item id'}],
  columns: ['section','value'],
  func: async (args) => {
    const data = await api('GET', `detail/${args.module}/${args.id}`);
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      return Object.entries(data).map(([section, value]) => ({ section, value: summarize(value, 200) }));
    }
    return single({ section: 'root', value: summarize(data, 200) });
  }
});
