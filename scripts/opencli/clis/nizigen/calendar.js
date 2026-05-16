import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'calendar',
  access: 'read',
  description: "List calendar events (GET /api/v1/calendar)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'axis','positional':false,'required':false,'default':'past','choices':['past','future'],'help':'Timeline axis'},{'name':'date','positional':false,'required':false,'help':'Anchor date (YYYY-MM-DD)'}],
  columns: ['eventId','occurAt','module','title','subtitle'],
  func: async (args) => {
    const q = new URLSearchParams();
    if (args.axis) q.set('axis', args.axis);
    if (args.date) q.set('date', args.date);
    const data = await api('GET', `calendar?${q.toString()}`);
    const list = Array.isArray(data) ? data : (Array.isArray(data?.items) ? data.items : []);
    return list.map(e => ({
      eventId: e.eventId ?? e.id ?? '',
      occurAt: e.occurAt ?? e.date ?? '',
      module: e.module ?? '',
      title: summarize(e.title ?? e.name, 50),
      subtitle: summarize(e.subtitle ?? e.summary ?? '', 60)
    }));
  }
});
