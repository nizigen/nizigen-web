import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'album',
  access: 'read',
  description: "List album assets with filters (GET /api/v1/album/assets)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'status','positional':false,'required':false,'default':'active','choices':['active','trashed','all'],'help':'Status filter'},{'name':'cursor','positional':false,'required':false,'help':'Pagination cursor'},{'name':'limit','positional':false,'required':false,'default':'20','help':'Page size'}],
  columns: ['id','kind','storageKey','createdAt','status'],
  func: async (args) => {
    const q = new URLSearchParams();
    if (args.status) q.set('status', args.status);
    if (args.cursor) q.set('cursor', args.cursor);
    if (args.limit) q.set('limit', args.limit);
    const data = await api('GET', `album/assets?${q.toString()}`);
    const list = Array.isArray(data) ? data : (Array.isArray(data?.items) ? data.items : []);
    return list.map(a => ({
      id: a.id ?? '',
      kind: a.kind ?? a.type ?? '',
      storageKey: a.storageKey ?? '',
      createdAt: a.createdAt ?? '',
      status: a.status ?? (a.deletedAt ? 'trashed' : 'active')
    }));
  }
});
