import { validateDatabaseEnv } from '../src/config/env.js';
import { createDirectPool } from '../src/db/pool.js';
import { ensureSchema } from '../src/db/schema.js';

async function main() {
  validateDatabaseEnv();
  const pool = createDirectPool();
  try {
    await ensureSchema(pool);
    console.log('Neon PostgreSQL schema initialized successfully via direct connection (admins, uploads, audit_logs, session).');
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Database initialization failed:', err.message);
  process.exitCode = 1;
});
