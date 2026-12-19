import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const BACKEND_DIR = path.resolve(__dirname, '..', '..');
export const FRONTEND_DIR = path.resolve(BACKEND_DIR, '..', 'frontend');

dotenv.config({ path: path.join(BACKEND_DIR, '.env') });

export const env = Object.freeze({
  port: Number.parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  trustProxy: process.env.TRUST_PROXY === 'true',
  databaseUrl: (process.env.DATABASE_URL || '').trim(),
  sessionSecret: (process.env.SESSION_SECRET || '').trim(),
  seedAdminUsername: (process.env.SEED_ADMIN_USERNAME || 'admin').trim(),
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD || '',
});

export function validateDatabaseEnv() {
  if (!env.databaseUrl || env.databaseUrl.includes('USER:PASSWORD@HOST')) {
    throw new Error('DATABASE_URL must be configured in backend/.env with your Neon PostgreSQL connection string.');
  }
}

export function validateServerEnv() {
  validateDatabaseEnv();

  if (!env.sessionSecret || env.sessionSecret.startsWith('replace-with-') || env.sessionSecret.length < 32) {
    throw new Error('SESSION_SECRET must be set in backend/.env (at least 32 characters).');
  }
}
