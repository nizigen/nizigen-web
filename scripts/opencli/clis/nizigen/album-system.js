import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'album-system',
  access: 'read',
  description: "List album assets attached to a system module item (GET /api/v1/album/assets/system/:module[/:itemId])",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'module','positional':true,'required':true,'help':'Module: anime | manga | game ...','choices':['anime','comic','novel','game','goods','vn','circle']},{'name':'itemId','positional':false,'required':false,'help':'Optional item id within module'},{'name':'limit','positional':false,'required':false,'default':'50','help':'Page size'}],
  columns: ['id','kind','itemId','storageKey','createdAt'],
  func: async (args) => {
    const q = new URLSearchParams();
    if (args.limit) q.set('limit', args.limit);
    const tail = args.itemId ? `system/${args.module}/${args.itemId}` : `system/${args.module}`;
    const data = await api('GET', `album/assets/${tail}?${q.toString()}`);
    const list = Array.isArray(data) ? data : (Array.isArray(data?.items) ? data.items : []);
    return list.map(a => ({
      id: a.id ?? '',
      kind: a.kind ?? '',
      itemId: a.itemId ?? args.itemId ?? '',
      storageKey: a.storageKey ?? '',
      createdAt: a.createdAt ?? ''
    }));
  }
});
