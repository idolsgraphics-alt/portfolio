import pg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pg;

function buildSslConfig(databaseUrl) {
  if (!databaseUrl || databaseUrl.includes('sslmode=disable')) {
    return false;
  }
  const isLocal = databaseUrl.includes('localhost') || databaseUrl.includes('127.0.0.1');
  if (isLocal && !databaseUrl.includes('sslmode=require')) {
    return false;
  }
  return { rejectUnauthorized: false };
}

let poolInstance = null;

export function getPool() {
  if (!poolInstance) {
    poolInstance = new Pool({
      connectionString: env.databaseUrl,
      ssl: buildSslConfig(env.databaseUrl),
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
  }
  return poolInstance;
}

export async function checkDbHealth() {
  const pool = getPool();
  await pool.query('SELECT 1');
}

export async function closePool() {
  if (poolInstance) {
    await poolInstance.end();
    poolInstance = null;
  }
}
