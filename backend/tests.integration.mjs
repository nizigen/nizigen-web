import {
  log,
  prisma,
  req,
  startServer,
  stopServer,
  waitForHealth
} from './tests/integration/helpers.mjs';
import { runAlbumScenario } from './tests/integration/album.mjs';
import { runCircleScenario } from './tests/integration/circle.mjs';
import { runDiscoverScenario } from './tests/integration/discover.mjs';
import { runAppCoreScenario } from './tests/integration/app-core.mjs';
import { runValidationScenario } from './tests/integration/validation.mjs';

async function run() {
  const server = startServer();
  server.stdout.on('data', () => {});
  server.stderr.on('data', () => {});

  try {
    await waitForHealth();
    log('[OK] health ready');

    const suffix = Date.now();

    await runValidationScenario({ req });
    await runAlbumScenario({ req, suffix });
    await runCircleScenario({ req, prisma, suffix });
    const { importedItemId } = await runDiscoverScenario({ req, prisma, suffix });
    await runAppCoreScenario({ req, prisma, importedItemId, suffix });

    log('\nIntegration checks passed.');
  } finally {
    await prisma.$disconnect();
    await stopServer(server);
  }
}

run().catch((error) => {
  console.error('\nIntegration checks failed:', error.message);
  process.exit(1);
});
