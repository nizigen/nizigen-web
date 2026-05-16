import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'settings-patch',
  access: 'write',
  description: "Patch a settings section (PATCH /api/v1/settings, body {section,payload})",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'section','positional':true,'required':true,'choices':['general','appearance','notifications','dataBackup','discoverSources','accountSecurity','cloudStorage'],'help':'Section key'},{'name':'payload','positional':true,'required':true,'help':'JSON payload for the section'}],
  columns: ['section','status'],
  func: async (args) => {
    const payload = parseJsonArg(args.payload, 'payload') ?? {};
    await api('PATCH', 'settings', { body: { section: args.section, payload } });
    return single({ section: args.section, status: 'updated' });
  }
});
