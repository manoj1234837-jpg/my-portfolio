import { env } from './config/env.js';
import { getDb } from './db/adapter.js';
import { runMigrations, seedInitialData } from './db/init.js';
import { ensureStorageDirs } from './services/storage.js';
import { createApp } from './app.js';

async function bootstrap() {
  await ensureStorageDirs();
  const db = getDb();
  await runMigrations(db);
  await seedInitialData(db);

  const adminCountRow = await db.queryOne<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM users');
  if (Number(adminCountRow?.cnt ?? 0) === 0) {
    console.log(
      '[Neural Nexus] No admin user configured yet. Visit /admin/login for first-time initialization or run "npm run admin:setup".'
    );
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(
      `[Neural Nexus API] Listening on http://localhost:${env.port} (DB: ${db.driver}, Storage: ${env.storageDriver})`
    );
  });

  const shutdown = async () => {
    console.log('\n[Neural Nexus API] Shutting down gracefully...');
    server.close(async () => {
      await db.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('[Neural Nexus API] Fatal startup error:', err);
  process.exit(1);
});
