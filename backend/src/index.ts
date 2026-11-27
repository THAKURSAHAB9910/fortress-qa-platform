import { buildApp } from './app.js';
import { config } from './config/index.js';
import { seedDatabase } from './db/seed.js';

async function main() {
  try {
    console.log('[STARTUP] Starting FORTRESS QA Backend Server...');
    await seedDatabase();

    const app = await buildApp();
    await app.listen({ port: config.port, host: config.host });
    console.log(`[READY] FORTRESS QA Server listening at http://${config.host}:${config.port}`);
  } catch (err) {
    console.error('[FATAL] Failed to start server:', err);
    process.exit(1);
  }
}

main();
