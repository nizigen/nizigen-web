import { cli, Strategy } from '@jackwener/opencli/registry';
import { CliError } from '@jackwener/opencli/errors';
import { api, single, parseJsonArg } from './_lib.js';

cli({
  site: 'nizigen',
  name: 'discover-import',
  access: 'write',
  description: 'Import a discovered item into the user library (POST /api/v1/discover/import)',
  domain: '127.0.0.1:4000',
  strategy: Strategy.LOCAL,
  browser: false,
  args: [
    { name: 'module', positional: true, required: true,
      choices: ['anime', 'comic', 'novel', 'game', 'goods', 'vn'],
      help: 'Content module (circle is timeline-only and cannot be imported)' },
    { name: 'source', positional: true, required: true,
      help: 'Source key (bangumi|anilist|steam|igdb|vndb|image-search)' },
    { name: 'sourceItemId', positional: true, required: true,
      help: 'Source-side item id (e.g. bangumi-10380)' },
    { name: 'payload', positional: false, required: true,
      help: 'JSON payload, must include title — e.g. \'{"title":"Steins;Gate"}\'' }
  ],
  columns: ['module', 'source', 'sourceItemId', 'importedItemId', 'importRecordId'],
  func: async (args) => {
    const payload = parseJsonArg(args.payload, 'payload') ?? {};
    if (!payload || typeof payload !== 'object' || !payload.title) {
      throw new CliError('BAD_ARG', 'payload.title is required',
        'Pass --payload \'{"title":"<title>"}\' (other fields: subtitle, coverUrl, tags, summary, meta)');
    }
    const body = {
      module: args.module,
      source: args.source,
      sourceItemId: args.sourceItemId,
      payload
    };
    const data = await api('POST', 'discover/import', { body });
    return single({
      module: args.module,
      source: args.source,
      sourceItemId: args.sourceItemId,
      importedItemId: data?.importedItemId ?? '',
      importRecordId: data?.importRecordId ?? ''
    });
  }
});
