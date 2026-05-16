import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'album-folders',
  access: 'read',
  description: "List custom album folders (GET /api/v1/album/assets/folders)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [],
  columns: ['id','name','assetCount','createdAt'],
  func: async (args) => {
    const data = await api('GET', 'album/assets/folders');
    const list = Array.isArray(data) ? data : [];
    return list.map(f => ({
      id: f.id ?? '',
      name: f.name ?? '',
      assetCount: f.assetCount ?? f.count ?? 0,
      createdAt: f.createdAt ?? ''
    }));
  }
});
