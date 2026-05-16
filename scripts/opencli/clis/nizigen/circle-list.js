import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'circle-list',
  access: 'read',
  description: "List your circle posts (GET /api/v1/circle/posts)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [],
  columns: ['id','createdAt','visibility','body'],
  func: async (args) => {
    const data = await api('GET', 'circle/posts');
    const list = Array.isArray(data) ? data : [];
    return list.map(p => ({
      id: p.id ?? '',
      createdAt: p.createdAt ?? '',
      visibility: p.visibility ?? '',
      body: summarize(p.body ?? p.content ?? '', 80)
    }));
  }
});
