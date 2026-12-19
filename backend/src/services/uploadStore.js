import crypto from 'node:crypto';
import { getPool } from '../db/pool.js';
import { FILE_NAME_PATTERN, TARGET_KEYS } from '../validation/schemas.js';
import { getObjectBuffer, putObject, removeObject } from './objectStorage.js';

export const ALLOWED_TARGETS = Object.freeze({
  'sec-04': '04 - Design Showcase I',
  'sec-05': '05 - Design Showcase II',
  'sec-06': '06 - Design Showcase III',
  'sec-07': '07 - Design Showcase IV',
  'sec-08': '08 - Logo Showcase',
});

export function isValidTarget(target) {
  return typeof target === 'string' && TARGET_KEYS.includes(target);
}

export function isValidFileName(fileName) {
  return typeof fileName === 'string' && FILE_NAME_PATTERN.test(fileName);
}

export async function countUploads() {
  const pool = getPool();
  const result = await pool.query(`SELECT COUNT(*)::int AS total FROM uploads`);
  return result.rows[0]?.total ?? 0;
}

export async function listUploads({ limit = 50, offset = 0 } = {}) {
  const pool = getPool();
  const result = await pool.query(
    `
      SELECT file_name, target, alt, created_at
      FROM uploads
      ORDER BY created_at DESC, id DESC
      LIMIT $1 OFFSET $2
    `,
    [limit, offset],
  );

  return result.rows.map((row) => ({
    fileName: row.file_name,
    file: `uploads/${row.file_name}`,
    target: row.target,
    alt: row.alt,
    createdAt: row.created_at,
  }));
}

export async function getUploadBinary(fileName) {
  if (!isValidFileName(fileName)) {
    return null;
  }

  const pool = getPool();
  const result = await pool.query(
    `SELECT mime_type, storage_key, image_data, created_at FROM uploads WHERE file_name = $1 LIMIT 1`,
    [fileName],
  );

  if (result.rowCount === 0) {
    return null;
  }

  const row = result.rows[0];
  if (row.storage_key) {
    const obj = await getObjectBuffer(row.storage_key);
    return {
      mimeType: row.mime_type || obj.contentType,
      imageData: obj.buffer,
      createdAt: row.created_at,
    };
  }

  if (row.image_data) {
    return {
      mimeType: row.mime_type,
      imageData: row.image_data,
      createdAt: row.created_at,
    };
  }

  return null;
}

export async function createUpload({ target, alt, mimeType, ext, buffer }) {
  const fileName = `${crypto.randomBytes(12).toString('hex')}.${ext}`;
  const storageKey = `portfolio/${fileName}`;
  const cleanAlt = typeof alt === 'string' && alt.trim() !== '' ? alt.trim().slice(0, 500) : 'Portfolio image';

  await putObject({
    key: storageKey,
    buffer,
    contentType: mimeType,
  });

  const pool = getPool();
  try {
    const result = await pool.query(
      `
        INSERT INTO uploads (file_name, target, alt, mime_type, storage_key)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING file_name, target, alt, created_at
      `,
      [fileName, target, cleanAlt, mimeType, storageKey],
    );

    const row = result.rows[0];
    return {
      fileName: row.file_name,
      file: `uploads/${row.file_name}`,
      target: row.target,
      alt: row.alt,
      createdAt: row.created_at,
    };
  } catch (err) {
    await removeObject(storageKey).catch(() => {});
    throw err;
  }
}

export async function deleteUpload(fileName) {
  if (!isValidFileName(fileName)) {
    return false;
  }

  const pool = getPool();
  const result = await pool.query(
    `DELETE FROM uploads WHERE file_name = $1 RETURNING file_name, storage_key`,
    [fileName],
  );

  if (result.rowCount === 0) {
    return false;
  }

  const { storage_key: storageKey } = result.rows[0];
  if (storageKey) {
    await removeObject(storageKey);
  }

  return true;
}
