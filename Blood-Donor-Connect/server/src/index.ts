import { createApp } from './app.js';
import { env } from './config/env.js';
import { initializeRepository } from './repositories/dataRepository.js';

async function bootstrap() {
  const repo = await initializeRepository();
  const app = createApp();

  app.listen(env.PORT, () => {
    console.log('');
    console.log('======================================================');
    console.log('  BLOOD DONOR CONNECT — API Server');
    console.log('  Tagline : Every Drop Connects a Life.');
    console.log(`  Port    : http://localhost:${env.PORT}`);
    console.log(`  Health  : http://localhost:${env.PORT}/api/v1/health`);
    console.log(`  Storage : ${repo.mode.toUpperCase()}`);
    console.log('======================================================');
    console.log('');
  });
}

bootstrap().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
