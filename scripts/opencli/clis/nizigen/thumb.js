import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'thumb',
  access: 'read',
  description: "Fetch a thumbnail via the Next.js storage route (GET /api/v1/storage/<key>/thumbnail)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'storageKey','positional':true,'required':true,'help':'Storage key/path'},{'name':'out','positional':false,'required':false,'help':'Write to file (default: print metadata only)'}],
  columns: ['storageKey','status','contentType','bytes','savedTo'],
  func: async (args) => {
    const safeKey = String(args.storageKey).split('/').map(encodeURIComponent).join('/');
    const res = await frontendGet(`api/v1/storage/${safeKey}/thumbnail`);
    const buf = Buffer.from(await res.arrayBuffer());
    let savedTo = '';
    if (args.out) {
      const fs = await import('node:fs/promises');
      await fs.writeFile(args.out, buf);
      savedTo = args.out;
    }
    return single({
      storageKey: args.storageKey,
      status: res.status,
      contentType: res.headers.get('content-type') ?? '',
      bytes: buf.length,
      savedTo
    });
  }
});
