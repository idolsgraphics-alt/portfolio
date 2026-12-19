import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import session from 'express-session';
import sharp from 'sharp';

process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'test-session-secret-that-is-at-least-32-chars-long';

const { createApp } = await import('../src/app.js');

const seededAdmin = {
  id: 1,
  username: 'admin',
  password_hash: bcrypt.hashSync('UploadPass123!', 10),
};

async function startUploadServer({ maxStoredUploads = 100 } = {}) {
  const store = new Map();

  const app = createApp({
    sessionStore: new session.MemoryStore(),
    portfolioDeps: {
      dbHealthCheck: async () => {},
      fetchUploads: async ({ limit = 50, offset = 0 } = {}) =>
        Array.from(store.values())
          .slice(offset, offset + limit)
          .map(({ fileName, target, alt }) => ({
            fileName,
            file: `uploads/${fileName}`,
            target,
            alt,
          })),
      fetchTotalUploads: async () => store.size,
      fetchUploadBinary: async (fileName) => store.get(fileName) ?? null,
    },
    adminDeps: {
      findAdmin: async (username) => (username === seededAdmin.username ? seededAdmin : null),
      getUploads: async () =>
        Array.from(store.values()).map(({ fileName, target, alt }) => ({
          fileName,
          file: `uploads/${fileName}`,
          target,
          alt,
        })),
      getUploadCount: async () => store.size,
      saveUpload: async ({ target, alt, mimeType, ext, buffer }) => {
        const fileName = `${crypto.randomBytes(12).toString('hex')}.${ext}`;
        store.set(fileName, { fileName, target, alt, mimeType, imageData: buffer });
        return { fileName, file: `uploads/${fileName}`, target, alt };
      },
      removeUpload: async (fileName) => store.delete(fileName),
      persistAudit: false,
      maxStoredUploads,
    },
  });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => {
      server.closeAllConnections?.();
      server.close();
    },
  };
}

async function loginAsAdmin(baseUrl) {
  const sessionRes = await fetch(`${baseUrl}/api/admin/session`);
  let cookie = sessionRes.headers.get('set-cookie')?.split(';')[0] ?? '';
  const { csrfToken } = await sessionRes.json();

  const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-csrf-token': csrfToken,
      Cookie: cookie,
    },
    body: JSON.stringify({ username: 'admin', password: 'UploadPass123!' }),
  });
  const rotated = loginRes.headers.get('set-cookie')?.split(';')[0];
  if (rotated) cookie = rotated;
  const data = await loginRes.json();
  return { cookie, csrfToken: data.csrfToken };
}

test('Upload endpoint rejects MIME spoofing, invalid targets, and enforces auth & upload cap', async () => {
  const srv = await startUploadServer({ maxStoredUploads: 1 });

  try {
    // Unauthenticated upload -> 401
    const unauth = await fetch(`${srv.baseUrl}/api/admin/uploads`, { method: 'POST' });
    assert.equal(unauth.status, 401);

    const { cookie, csrfToken } = await loginAsAdmin(srv.baseUrl);

    // MIME spoofed text file claiming image/jpeg -> 400
    const spoofForm = new FormData();
    spoofForm.append('target', 'sec-04');
    spoofForm.append('alt', 'Spoofed image');
    spoofForm.append('image', new Blob(['#!/bin/sh\necho pwned'], { type: 'image/jpeg' }), 'fake.jpg');

    const spoofRes = await fetch(`${srv.baseUrl}/api/admin/uploads`, {
      method: 'POST',
      headers: { 'x-csrf-token': csrfToken, Cookie: cookie },
      body: spoofForm,
    });
    assert.equal(spoofRes.status, 400);

    // Invalid section target -> 400
    const realPng = await sharp({
      create: { width: 16, height: 16, channels: 4, background: { r: 36, g: 84, b: 230, alpha: 1 } },
    })
      .png()
      .toBuffer();

    const badTargetForm = new FormData();
    badTargetForm.append('target', 'sec-99');
    badTargetForm.append('alt', 'Bad section');
    badTargetForm.append('image', new Blob([realPng], { type: 'image/png' }), 'test.png');

    const badTargetRes = await fetch(`${srv.baseUrl}/api/admin/uploads`, {
      method: 'POST',
      headers: { 'x-csrf-token': csrfToken, Cookie: cookie },
      body: badTargetForm,
    });
    assert.equal(badTargetRes.status, 400);

    // Valid PNG -> converted to WebP and stored -> 201
    const validForm = new FormData();
    validForm.append('target', 'sec-04');
    validForm.append('alt', 'Valid blue square');
    validForm.append('image', new Blob([realPng], { type: 'image/png' }), 'square.png');

    const validRes = await fetch(`${srv.baseUrl}/api/admin/uploads`, {
      method: 'POST',
      headers: { 'x-csrf-token': csrfToken, Cookie: cookie },
      body: validForm,
    });
    assert.equal(validRes.status, 201);
    const created = await validRes.json();
    assert.ok(created.upload.fileName.endsWith('.webp'));
    assert.equal(created.upload.alt, 'Valid blue square');

    // Second upload blocked by maxStoredUploads = 1 -> 400
    const capRes = await fetch(`${srv.baseUrl}/api/admin/uploads`, {
      method: 'POST',
      headers: { 'x-csrf-token': csrfToken, Cookie: cookie },
      body: validForm,
    });
    assert.equal(capRes.status, 400);

    // Serve uploaded WebP with inline Content-Disposition & nosniff
    const imgRes = await fetch(`${srv.baseUrl}/${created.upload.file}`);
    assert.equal(imgRes.status, 200);
    assert.equal(imgRes.headers.get('content-type'), 'image/webp');
    assert.equal(imgRes.headers.get('content-disposition'), 'inline');
    assert.equal(imgRes.headers.get('x-content-type-options'), 'nosniff');

    // Delete invalid fileName -> 400
    const badDel = await fetch(`${srv.baseUrl}/api/admin/uploads/not-valid.png`, {
      method: 'DELETE',
      headers: { 'x-csrf-token': csrfToken, Cookie: cookie },
    });
    assert.equal(badDel.status, 400);

    // Delete existing upload -> 200
    const delRes = await fetch(`${srv.baseUrl}/api/admin/uploads/${created.upload.fileName}`, {
      method: 'DELETE',
      headers: { 'x-csrf-token': csrfToken, Cookie: cookie },
    });
    assert.equal(delRes.status, 200);

    // Deleting again -> 404
    const missingDel = await fetch(`${srv.baseUrl}/api/admin/uploads/${created.upload.fileName}`, {
      method: 'DELETE',
      headers: { 'x-csrf-token': csrfToken, Cookie: cookie },
    });
    assert.equal(missingDel.status, 404);
  } finally {
    srv.close();
  }
});
