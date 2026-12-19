import { getPool } from '../db/pool.js';
import { ApiError } from '../utils/ApiError.js';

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

export async function findAdminById(id) {
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }

  const pool = getPool();
  const result = await pool.query(
    `SELECT id, username, password_hash FROM admins WHERE id = $1 LIMIT 1`,
    [id],
  );

  return result.rowCount > 0 ? result.rows[0] : null;
}

export async function upsertAdmin({ username, passwordHash }, pool = getPool()) {
  const cleanUsername = typeof username === 'string' ? username.trim() : '';
  if (!cleanUsername || cleanUsername.length > 64) {
    throw new Error('Admin username must be 1 to 64 characters.');
  }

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

export async function updateAdminCredentials({ id, username, passwordHash }) {
  const pool = getPool();
  try {
    const result = await pool.query(
      `
        UPDATE admins
        SET
          username = COALESCE($2, username),
          password_hash = COALESCE($3, password_hash),
          updated_at = NOW()
        WHERE id = $1
        RETURNING id, username, updated_at
      `,
      [id, username ?? null, passwordHash ?? null],
    );

    return result.rowCount > 0 ? result.rows[0] : null;
  } catch (err) {
    if (err?.code === '23505') {
      throw ApiError.badRequest('That username is already in use.');
    }
    throw err;
  }
}
