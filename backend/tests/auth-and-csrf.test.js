import assert from 'node:assert/strict';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import session from 'express-session';

process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'test-session-secret-that-is-at-least-32-chars-long';

const { createApp } = await import('../src/app.js');

const seededAdmin = {
  id: 1,
  username: 'admin',
  password_hash: bcrypt.hashSync('CorrectPassword123!', 10),
};

async function startAuthServer() {
  const app = createApp({
    sessionStore: new session.MemoryStore(),
    adminDeps: {
      findAdmin: async (username) => (username === seededAdmin.username ? seededAdmin : null),
      getUploads: async () => [],
      persistAudit: false,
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

test('Admin login validates CSRF, Zod schema, password, and supports logout', async () => {
  const srv = await startAuthServer();

  try {
    const initRes = await fetch(`${srv.baseUrl}/api/admin/session`);
    assert.equal(initRes.status, 200);
    let cookie = initRes.headers.get('set-cookie')?.split(';')[0] ?? '';
    const initData = await initRes.json();
    assert.equal(initData.authenticated, false);

    // Missing CSRF -> 403
    const noCsrf = await fetch(`${srv.baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ username: 'admin', password: 'CorrectPassword123!' }),
    });
    assert.equal(noCsrf.status, 403);

    // Empty body -> 400 (Zod validation)
    const emptyBody = await fetch(`${srv.baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-csrf-token': initData.csrfToken,
        Cookie: cookie,
      },
      body: JSON.stringify({ username: '', password: '' }),
    });
    assert.equal(emptyBody.status, 400);

    // Wrong password -> 401
    const badPass = await fetch(`${srv.baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-csrf-token': initData.csrfToken,
        Cookie: cookie,
      },
      body: JSON.stringify({ username: 'admin', password: 'WrongPassword!' }),
    });
    assert.equal(badPass.status, 401);

    // Valid login -> 200 & rotates CSRF + cookie
    const loginRes = await fetch(`${srv.baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-csrf-token': initData.csrfToken,
        Cookie: cookie,
      },
      body: JSON.stringify({ username: 'admin', password: 'CorrectPassword123!' }),
    });
    assert.equal(loginRes.status, 200);
    const rotatedCookie = loginRes.headers.get('set-cookie')?.split(';')[0];
    if (rotatedCookie) cookie = rotatedCookie;
    const loginData = await loginRes.json();
    assert.equal(loginData.authenticated, true);
    assert.equal(loginData.username, 'admin');
    assert.notEqual(loginData.csrfToken, initData.csrfToken);

    // Authenticated session check
    const authedSession = await fetch(`${srv.baseUrl}/api/admin/session`, {
      headers: { Cookie: cookie },
    });
    assert.equal((await authedSession.json()).authenticated, true);

    // Logout -> 200
    const logoutRes = await fetch(`${srv.baseUrl}/api/admin/logout`, {
      method: 'POST',
      headers: {
        'x-csrf-token': loginData.csrfToken,
        Cookie: cookie,
      },
    });
    assert.equal(logoutRes.status, 200);
    assert.deepEqual(await logoutRes.json(), { ok: true });
  } finally {
    srv.close();
  }
});

test('Repeated failed logins trigger temporary account lockout (429)', async () => {
  const srv = await startAuthServer();

  try {
    const initRes = await fetch(`${srv.baseUrl}/api/admin/session`);
    const cookie = initRes.headers.get('set-cookie')?.split(';')[0] ?? '';
    const { csrfToken } = await initRes.json();

    for (let i = 0; i < 5; i += 1) {
      const res = await fetch(`${srv.baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
          Cookie: cookie,
        },
        body: JSON.stringify({ username: 'admin', password: 'BadPassword!' }),
      });
      assert.equal(res.status, 401);
    }

    const lockedRes = await fetch(`${srv.baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-csrf-token': csrfToken,
        Cookie: cookie,
      },
      body: JSON.stringify({ username: 'admin', password: 'CorrectPassword123!' }),
    });
    assert.equal(lockedRes.status, 429);
  } finally {
    srv.close();
  }
});
