import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'calendar-reset',
  access: 'write',
  description: "Reset a future event override (POST /api/v1/calendar/future/:eventId/reset)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'eventId','positional':true,'required':true,'help':'UUID v4 event id'}],
  columns: ['eventId','status'],
  func: async (args) => {
    await api('POST', `calendar/future/${args.eventId}/reset`, { body: {} });
    return single({ eventId: args.eventId, status: 'reset' });
  }
});
