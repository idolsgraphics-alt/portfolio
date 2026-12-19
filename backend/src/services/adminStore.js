import { getPool } from '../db/pool.js';

export async function findAdminByUsername(username) {
  if (typeof username !== 'string' || username.trim() === '') {
    return null;
  }

  const pool = getPool();
  const result = await pool.query(
    `SELECT id, username, password_hash FROM admins WHERE username = $1 LIMIT 1`,
    [username.trim()],
  );

  return result.rowCount > 0 ? result.rows[0] : null;
}

export async function upsertAdmin({ username, passwordHash }) {
  const cleanUsername = typeof username === 'string' ? username.trim() : '';
  if (!cleanUsername || cleanUsername.length > 64) {
    throw new Error('Admin username must be 1 to 64 characters.');
  }

  const pool = getPool();
  const result = await pool.query(
    `
      INSERT INTO admins (username, password_hash)
      VALUES ($1, $2)
      ON CONFLICT (username)
      DO UPDATE SET password_hash = EXCLUDED.password_hash, updated_at = NOW()
      RETURNING id, username, created_at, updated_at
    `,
    [cleanUsername, passwordHash],
  );

  return result.rows[0];
}
