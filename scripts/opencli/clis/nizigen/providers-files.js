import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'providers-files',
  access: 'read',
  description: "List files in a cloud-provider account (GET /api/v1/providers/accounts/:providerType/files)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'providerType','positional':true,'required':true,'help':'e.g. baidu | quark'},{'name':'dir','positional':false,'required':false,'default':'/','help':'Remote directory path'}],
  columns: ['path','isDir','size','updatedAt'],
  func: async (args) => {
    const q = new URLSearchParams();
    if (args.dir) q.set('dir', args.dir);
    const data = await api('GET', `providers/accounts/${args.providerType}/files?${q.toString()}`);
    const list = Array.isArray(data) ? data : (Array.isArray(data?.items) ? data.items : []);
    return list.map(f => ({
      path: f.path ?? f.name ?? '',
      isDir: !!f.isDir,
      size: f.size ?? 0,
      updatedAt: f.updatedAt ?? f.mtime ?? ''
    }));
  }
});
