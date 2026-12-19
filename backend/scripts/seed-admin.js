import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import bcrypt from 'bcryptjs';
import { env, validateDatabaseEnv } from '../src/config/env.js';
import { createDirectPool } from '../src/db/pool.js';
import { ensureSchema } from '../src/db/schema.js';
import { upsertAdmin } from '../src/services/adminStore.js';

async function resolveCredentials() {
  let username = process.argv[2] || env.seedAdminUsername || 'admin';
  let password = process.argv[3] || env.seedAdminPassword;

  if (!process.argv[2] && !env.seedAdminPassword) {
    const rl = readline.createInterface({ input, output });
    try {
      const enteredUsername = await rl.question(`Admin username (${username}): `);
      if (enteredUsername.trim() !== '') {
        username = enteredUsername.trim();
      }
      password = await rl.question('Admin password (min 8 chars): ');
    } finally {
      rl.close();
    }
  }

  if (!username.trim()) {
    throw new Error('Admin username cannot be empty.');
  }

  if (!password || password.length < 8) {
    throw new Error('Admin password must be at least 8 characters long.');
  }

  return { username: username.trim(), password };
}

async function main() {
  validateDatabaseEnv();

  const { username, password } = await resolveCredentials();
  const migrationPool = createDirectPool();
  try {
    await ensureSchema(migrationPool);
    const passwordHash = await bcrypt.hash(password, 12);
    const admin = await upsertAdmin({ username, passwordHash }, migrationPool);
    console.log(`Admin user "${admin.username}" (id=${admin.id}) seeded in Neon PostgreSQL.`);
  } finally {
    await migrationPool.end();
  }
}

main().catch((err) => {
  console.error('Admin seed failed:', err.message);
  process.exitCode = 1;
});
