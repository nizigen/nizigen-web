import { cli, Strategy } from '@jackwener/opencli/registry';
import { api, frontendGet, single, parseJsonArg, summarize } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'album-create',
  access: 'write',
  description: "Create an album asset (POST /api/v1/album/assets)",
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [{'name':'storageKey','positional':true,'required':true,'help':'Storage key/path of the file'},{'name':'kind','positional':false,'required':false,'default':'photo','help':'Asset kind'},{'name':'data','positional':false,'required':false,'help':'Optional JSON payload override'}],
  columns: ['id','kind','storageKey','createdAt'],
  func: async (args) => {
    const extra = parseJsonArg(args.data, 'data') ?? {};
    const payload = { storageKey: args.storageKey, kind: args.kind ?? 'photo', ...extra };
    const a = await api('POST', 'album/assets', { body: payload });
    return single({
      id: a?.id ?? '',
      kind: a?.kind ?? payload.kind,
      storageKey: a?.storageKey ?? payload.storageKey,
      createdAt: a?.createdAt ?? ''
    });
  }
});
