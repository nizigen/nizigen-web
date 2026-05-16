import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'discover-imported',
  access: 'read',
  description: "Resolve an imported item by source ref (GET /api/v1/discover/:module/imported-item)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'module','positional':true,'required':true,'help':'e.g. anime | manga | game ...'},{'name':'source','positional':false,'required':true,'help':'Source key'},{'name':'sourceItemId','positional':false,'required':true,'help':'Source item id'}],
  columns: ['itemId','imported','title'],
  func: async (args) => {
    const q = new URLSearchParams({ source: args.source, sourceItemId: args.sourceItemId });
    const data = await api('GET', `discover/${args.module}/imported-item?${q.toString()}`);
    return single({
      itemId: data?.itemId ?? data?.id ?? '',
      imported: !!(data?.itemId ?? data?.id),
      title: summarize(data?.title ?? data?.name, 60)
    });
  }
});
