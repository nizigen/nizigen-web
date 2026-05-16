import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'discover',
  access: 'read',
  description: "Search a discover source for a module (GET /api/v1/discover/:module)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'module','positional':true,'required':true,'help':'e.g. anime | manga | game ...','choices':['anime','comic','novel','game','goods','vn','circle']},{'name':'q','positional':false,'required':false,'help':'Query string'},{'name':'source','positional':false,'required':false,'help':'Source key (e.g. bangumi)'}],
  columns: ['source','sourceItemId','title','imported'],
  func: async (args) => {
    const q = new URLSearchParams();
    if (args.q) q.set('q', args.q);
    if (args.source) q.set('source', args.source);
    const data = await api('GET', `discover/${args.module}?${q.toString()}`);
    const list = Array.isArray(data) ? data : (Array.isArray(data?.items) ? data.items : []);
    return list.map(r => ({
      source: r.source ?? '',
      sourceItemId: r.sourceItemId ?? r.externalId ?? '',
      title: summarize(r.title ?? r.name, 60),
      imported: !!r.imported
    }));
  }
});
