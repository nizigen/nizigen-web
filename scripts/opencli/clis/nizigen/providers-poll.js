import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'providers-poll',
  access: 'write',
  description: "Poll for device-code auth token (POST /api/v1/providers/auth/poll)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'providerType','positional':true,'required':true,'help':'e.g. baidu | quark'},{'name':'deviceCode','positional':true,'required':true,'help':'Device code from providers-auth'}],
  columns: ['providerType','status','expiresAt'],
  func: async (args) => {
    const data = await api('POST', 'providers/auth/poll',
      { body: { providerType: args.providerType, deviceCode: args.deviceCode } });
    return single({
      providerType: args.providerType,
      status: data?.status ?? (data?.accessToken ? 'bound' : 'pending'),
      expiresAt: data?.expiresAt ?? ''
    });
  }
});
