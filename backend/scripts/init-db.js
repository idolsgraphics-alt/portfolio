import { validateDatabaseEnv } from '../src/config/env.js';
import { closePool, getPool } from '../src/db/pool.js';
import { ensureSchema } from '../src/db/schema.js';

async function main() {
  validateDatabaseEnv();
  const pool = getPool();
  await ensureSchema(pool);
  console.log('Neon PostgreSQL schema initialized successfully (admins, uploads, session).');
}

main()
  .catch((err) => {
    console.error('Database initialization failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });
