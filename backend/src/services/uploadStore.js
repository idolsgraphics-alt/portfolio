import crypto from 'node:crypto';
import { getPool } from '../db/pool.js';

export const ALLOWED_TARGETS = Object.freeze({
  'sec-04': '04 - Design Showcase I',
  'sec-05': '05 - Design Showcase II',
  'sec-06': '06 - Design Showcase III',
  'sec-07': '07 - Design Showcase IV',
  'sec-08': '08 - Logo Showcase',
});

export const FILE_NAME_PATTERN = /^[a-f0-9]{24}\.(jpg|png|webp|gif)$/;

export const MIME_EXTENSIONS = Object.freeze({
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
});

export function isValidTarget(target) {
  return typeof target === 'string' && Object.hasOwn(ALLOWED_TARGETS, target);
}

export function isValidFileName(fileName) {
  return typeof fileName === 'string' && FILE_NAME_PATTERN.test(fileName);
}

export async function listUploads() {
  const pool = getPool();
  const result = await pool.query(`
    SELECT file_name, target, alt, created_at
    FROM uploads
    ORDER BY created_at DESC, id DESC
  `);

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
    `SELECT mime_type, image_data, created_at FROM uploads WHERE file_name = $1 LIMIT 1`,
    [fileName],
  );

  if (result.rowCount === 0) {
    return null;
  }

  const row = result.rows[0];
  return {
    mimeType: row.mime_type,
    imageData: row.image_data,
    createdAt: row.created_at,
  };
}

export async function createUpload({ target, alt, mimeType, ext, buffer }) {
  const fileName = `${crypto.randomBytes(12).toString('hex')}.${ext}`;
  const cleanAlt = typeof alt === 'string' && alt.trim() !== '' ? alt.trim().slice(0, 500) : 'Portfolio image';

  const pool = getPool();
  const result = await pool.query(
    `
      INSERT INTO uploads (file_name, target, alt, mime_type, image_data)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING file_name, target, alt, created_at
    `,
    [fileName, target, cleanAlt, mimeType, buffer],
  );

  const row = result.rows[0];
  return {
    fileName: row.file_name,
    file: `uploads/${row.file_name}`,
    target: row.target,
    alt: row.alt,
    createdAt: row.created_at,
  };
}

export async function deleteUpload(fileName) {
  if (!isValidFileName(fileName)) {
    return false;
  }

  const pool = getPool();
  const result = await pool.query(
    `DELETE FROM uploads WHERE file_name = $1 RETURNING file_name`,
    [fileName],
  );
  return result.rowCount > 0;
}
