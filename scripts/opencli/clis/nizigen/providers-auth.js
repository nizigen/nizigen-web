import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'providers-auth',
  access: 'write',
  description: "Start cloud-provider device-code auth (POST /api/v1/providers/auth/start)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'providerType','positional':true,'required':true,'help':'e.g. baidu | quark'}],
  columns: ['providerType','deviceCode','qrcodeUrl','expiresIn'],
  func: async (args) => {
    const data = await api('POST', 'providers/auth/start', { body: { providerType: args.providerType } });
    return single({
      providerType: args.providerType,
      deviceCode: data?.deviceCode ?? '',
      qrcodeUrl: data?.qrcodeUrl ?? data?.qrCodeUrl ?? '',
      expiresIn: data?.expiresIn ?? ''
    });
  }
});
