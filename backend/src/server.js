import { createApp } from './app.js';
import { env, validateServerEnv } from './config/env.js';
import { closePool, createDirectPool } from './db/pool.js';
import { ensureSchema } from './db/schema.js';
import { logger } from './utils/logger.js';

async function start() {
  validateServerEnv();

  // Use direct/unpooled connection for schema checks at startup per Neon best practices
  const migrationPool = createDirectPool();
  try {
    await ensureSchema(migrationPool);
  } finally {
    await migrationPool.end();
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    logger.info(
      { port: env.port, branch: env.neonBranch || 'default', bucket: env.neonStorageBucket },
      `Portfolio server listening at http://localhost:${env.port}`,
    );
  });

  async function shutdown(signal) {
    logger.info({ signal }, 'Shutting down gracefully');
    server.close(async () => {
      try {
        await closePool();
        process.exit(0);
      } catch (err) {
        logger.error({ err }, 'Error closing database pool');
        process.exit(1);
      }
    });
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  logger.fatal({ err: err.message }, 'Failed to start server');
  process.exit(1);
});
