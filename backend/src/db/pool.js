import pg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pg;

export function buildSslConfig(databaseUrl, rejectUnauthorized = env.pgSslRejectUnauthorized) {
  if (!databaseUrl || databaseUrl.includes('sslmode=disable')) {
    return false;
  }

  let hostname = '';
  try {
    hostname = new URL(databaseUrl).hostname;
  } catch {
    hostname = '';
  }

  const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
  if (isLocal && !databaseUrl.includes('sslmode=require')) {
    return false;
  }

  return { rejectUnauthorized };
}

let poolInstance = null;

// Pooled connection for normal application traffic (DATABASE_URL)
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

// Direct/unpooled connection for schema migrations and DDL (DATABASE_URL_UNPOOLED)
export function createDirectPool() {
  const connStr = env.databaseUrlUnpooled || env.databaseUrl;
  return new Pool({
    connectionString: connStr,
    ssl: buildSslConfig(connStr),
    max: 2,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });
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
