import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'calendar-adjust',
  access: 'write',
  description: "Adjust a future event occurrence (POST /api/v1/calendar/future/:eventId/adjust)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'eventId','positional':true,'required':true,'help':'UUID v4 event id'},{'name':'occurAt','positional':false,'required':true,'help':'New occurrence ISO timestamp'}],
  columns: ['eventId','occurAt','status'],
  func: async (args) => {
    const data = await api('POST', `calendar/future/${args.eventId}/adjust`, { body: { occurAt: args.occurAt } });
    return single({ eventId: data?.eventId ?? args.eventId, occurAt: data?.occurAt ?? args.occurAt, status: 'adjusted' });
  }
});
