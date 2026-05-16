import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'library',
  access: 'read',
  description: "List library cards for a module (GET /api/v1/library/:module)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'module','positional':true,'required':true,'help':'e.g. anime | manga | game | book ...','choices':['anime','comic','novel','game','goods','vn','circle']}],
  columns: ['id','title','status','updatedAt'],
  func: async (args) => {
    const data = await api('GET', `library/${args.module}`);
    const list = Array.isArray(data) ? data : (Array.isArray(data?.items) ? data.items : []);
    return list.map(c => ({
      id: c.id ?? '',
      title: summarize(c.title ?? c.name, 60),
      status: c.status ?? '',
      updatedAt: c.updatedAt ?? ''
    }));
  }
});
