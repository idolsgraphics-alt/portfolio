import assert from 'node:assert/strict';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import session from 'express-session';

process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'test-session-secret-that-is-at-least-32-chars-long';

const { createApp } = await import('../src/app.js');

async function startAuthServer() {
  const adminRecord = {
    id: 1,
    username: 'admin',
    password_hash: bcrypt.hashSync('CorrectPassword123!', 10),
  };

  const app = createApp({
    sessionStore: new session.MemoryStore(),
    adminDeps: {
      findAdmin: async (username) => (username === adminRecord.username ? adminRecord : null),
      findAdminByPk: async (id) => (id === adminRecord.id ? adminRecord : null),
      saveAdminCredentials: async ({ id, username, passwordHash }) => {
        if (id !== adminRecord.id) return null;
        if (username) adminRecord.username = username;
        if (passwordHash) adminRecord.password_hash = passwordHash;
        return { id: adminRecord.id, username: adminRecord.username };
      },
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

test('Admin can update username and password after confirming current password', async () => {
  const srv = await startAuthServer();

  try {
    // Unauthenticated update -> 401
    const unauthRes = await fetch(`${srv.baseUrl}/api/admin/credentials`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword: 'CorrectPassword123!', newUsername: 'emmanuel' }),
    });
    assert.equal(unauthRes.status, 401);

    // Sign in
    const initRes = await fetch(`${srv.baseUrl}/api/admin/session`);
    let cookie = initRes.headers.get('set-cookie')?.split(';')[0] ?? '';
    const initData = await initRes.json();

    const loginRes = await fetch(`${srv.baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-csrf-token': initData.csrfToken,
        Cookie: cookie,
      },
      body: JSON.stringify({ username: 'admin', password: 'CorrectPassword123!' }),
    });
    const loginCookie = loginRes.headers.get('set-cookie')?.split(';')[0];
    if (loginCookie) cookie = loginCookie;
    let { csrfToken } = await loginRes.json();

    // Wrong currentPassword -> 401
    const wrongCurrentRes = await fetch(`${srv.baseUrl}/api/admin/credentials`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-csrf-token': csrfToken,
        Cookie: cookie,
      },
      body: JSON.stringify({
        currentPassword: 'WrongCurrentPassword!',
        newUsername: 'emmanuel',
      }),
    });
    assert.equal(wrongCurrentRes.status, 401);

    // Mismatched confirmPassword -> 400
    const mismatchRes = await fetch(`${srv.baseUrl}/api/admin/credentials`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-csrf-token': csrfToken,
        Cookie: cookie,
      },
      body: JSON.stringify({
        currentPassword: 'CorrectPassword123!',
        newUsername: 'admin',
        newPassword: 'NewStrongPassword1!',
        confirmPassword: 'DifferentPassword1!',
      }),
    });
    assert.equal(mismatchRes.status, 400);

    // No actual change -> 400
    const noChangeRes = await fetch(`${srv.baseUrl}/api/admin/credentials`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-csrf-token': csrfToken,
        Cookie: cookie,
      },
      body: JSON.stringify({
        currentPassword: 'CorrectPassword123!',
        newUsername: 'admin',
        newPassword: '',
        confirmPassword: '',
      }),
    });
    assert.equal(noChangeRes.status, 400);

    // Valid update of both username and password -> 200
    const updateRes = await fetch(`${srv.baseUrl}/api/admin/credentials`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-csrf-token': csrfToken,
        Cookie: cookie,
      },
      body: JSON.stringify({
        currentPassword: 'CorrectPassword123!',
        newUsername: 'emmanuel',
        newPassword: 'NewStrongPassword1!',
        confirmPassword: 'NewStrongPassword1!',
      }),
    });
    assert.equal(updateRes.status, 200);
    const updatedCookie = updateRes.headers.get('set-cookie')?.split(';')[0];
    if (updatedCookie) cookie = updatedCookie;
    const updateData = await updateRes.json();
    assert.equal(updateData.username, 'emmanuel');
    assert.notEqual(updateData.csrfToken, csrfToken);
    csrfToken = updateData.csrfToken;

    // Logout and verify old credentials fail while new credentials succeed
    await fetch(`${srv.baseUrl}/api/admin/logout`, {
      method: 'POST',
      headers: { 'x-csrf-token': csrfToken, Cookie: cookie },
    });

    const freshSess = await fetch(`${srv.baseUrl}/api/admin/session`);
    const freshCookie = freshSess.headers.get('set-cookie')?.split(';')[0] ?? '';
    const { csrfToken: freshCsrf } = await freshSess.json();

    const oldLoginRes = await fetch(`${srv.baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-csrf-token': freshCsrf,
        Cookie: freshCookie,
      },
      body: JSON.stringify({ username: 'admin', password: 'CorrectPassword123!' }),
    });
    assert.equal(oldLoginRes.status, 401);

    const newLoginRes = await fetch(`${srv.baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-csrf-token': freshCsrf,
        Cookie: freshCookie,
      },
      body: JSON.stringify({ username: 'emmanuel', password: 'NewStrongPassword1!' }),
    });
    assert.equal(newLoginRes.status, 200);
    const newLoginData = await newLoginRes.json();
    assert.equal(newLoginData.username, 'emmanuel');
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
