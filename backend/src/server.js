import { createApp } from './app.js';
import { env, validateServerEnv } from './config/env.js';
import { closePool, getPool } from './db/pool.js';
import { ensureSchema } from './db/schema.js';

async function start() {
  validateServerEnv();

  const pool = getPool();
  await ensureSchema(pool);

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`Portfolio server running at http://localhost:${env.port}`);
  });

  async function shutdown(signal) {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      try {
        await closePool();
        process.exit(0);
      } catch (err) {
        console.error('Error closing database pool:', err);
        process.exit(1);
      }
    });
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
