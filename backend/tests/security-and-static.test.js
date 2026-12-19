import assert from 'node:assert/strict';
import test from 'node:test';
import session from 'express-session';

process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'test-session-secret-that-is-at-least-32-chars-long';

const { createApp } = await import('../src/app.js');
const { buildSslConfig } = await import('../src/db/pool.js');

async function startTestServer(options = {}) {
  const app = createApp({
    sessionStore: new session.MemoryStore(),
    ...options,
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

test('PostgreSQL SSL config enforces strict certificate verification for Neon URLs', () => {
  assert.deepEqual(
    buildSslConfig('postgresql://user:pass@ep-cool-math.us-east-2.aws.neon.tech/neondb?sslmode=require', true),
    { rejectUnauthorized: true },
  );
  assert.equal(buildSslConfig('postgresql://postgres:postgres@localhost:5432/portfolio', true), false);
  assert.deepEqual(
    buildSslConfig('postgresql://user:pass@db.example.com/db', false),
    { rejectUnauthorized: false },
  );
});

test('Health and readiness endpoints reflect database and storage status', async () => {
  const healthy = await startTestServer({
    portfolioDeps: {
      dbHealthCheck: async () => {},
      storageHealthCheck: async () => {},
      fetchUploads: async () => [],
      fetchTotalUploads: async () => 0,
    },
  });

  try {
    const healthRes = await fetch(`${healthy.baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.deepEqual(await healthRes.json(), { status: 'ok' });

    const readyRes = await fetch(`${healthy.baseUrl}/api/ready`);
    assert.equal(readyRes.status, 200);
    assert.deepEqual(await readyRes.json(), { status: 'ready', db: 'connected', storage: 'connected' });
  } finally {
    healthy.close();
  }

  const unhealthy = await startTestServer({
    portfolioDeps: {
      dbHealthCheck: async () => {
        throw new Error('connection refused');
      },
      storageHealthCheck: async () => {},
    },
  });

  try {
    const res = await fetch(`${unhealthy.baseUrl}/api/ready`);
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { status: 'not_ready', db: 'disconnected', storage: 'disconnected' });
  } finally {
    unhealthy.close();
  }
});

test('Static assets and public APIs do not create session cookies, while admin routes do', async () => {
  const srv = await startTestServer({
    portfolioDeps: {
      dbHealthCheck: async () => {},
      storageHealthCheck: async () => {},
      fetchUploads: async () => [],
      fetchTotalUploads: async () => 0,
    },
    adminDeps: {
      getUploads: async () => [],
      persistAudit: false,
    },
  });

  try {
    const publicPaths = [
      '/',
      '/css/style.css',
      '/js/main.js',
      '/images/portrait.png',
      '/images/favicon.svg',
      '/robots.txt',
      '/sitemap.xml',
      '/vendor/bootstrap/css/bootstrap.min.css',
      '/api/uploads',
      '/api/health',
      '/api/ready',
    ];

    for (const p of publicPaths) {
      const res = await fetch(`${srv.baseUrl}${p}`);
      assert.equal(res.status, 200, `Expected 200 for ${p}`);
      assert.equal(res.headers.get('set-cookie'), null, `Unexpected Set-Cookie on public path ${p}`);
    }

    const adminSessionRes = await fetch(`${srv.baseUrl}/api/admin/session`);
    assert.equal(adminSessionRes.status, 200);
    assert.ok(adminSessionRes.headers.get('set-cookie')?.includes('portfolio.sid='), 'Expected session cookie on /api/admin/session');
  } finally {
    srv.close();
  }
});

test('Unknown page and API routes return custom 404 HTML and JSON respectively', async () => {
  const srv = await startTestServer();

  try {
    const page404 = await fetch(`${srv.baseUrl}/does-not-exist`);
    assert.equal(page404.status, 404);
    const html = await page404.text();
    assert.ok(html.includes('Page Not Found'));

    const api404 = await fetch(`${srv.baseUrl}/api/does-not-exist`);
    assert.equal(api404.status, 404);
    assert.deepEqual(await api404.json(), { error: 'Endpoint not found.' });
  } finally {
    srv.close();
  }
});

test('Cross-origin mode enables CORS for GitHub Pages, cross-origin image CORP, and SameSite=None cookies', async () => {
  const srv = await startTestServer({
    corsOrigins: ['https://slyzpablo.github.io'],
    isProd: true,
    trustProxy: true,
    portfolioDeps: {
      dbHealthCheck: async () => {},
      storageHealthCheck: async () => {},
      fetchUploads: async () => [],
      fetchTotalUploads: async () => 0,
    },
    adminDeps: {
      getUploads: async () => [],
      persistAudit: false,
    },
  });

  try {
    const allowedRes = await fetch(`${srv.baseUrl}/api/uploads`, {
      headers: { Origin: 'https://slyzpablo.github.io' },
    });
    assert.equal(allowedRes.status, 200);
    assert.equal(allowedRes.headers.get('access-control-allow-origin'), 'https://slyzpablo.github.io');
    assert.equal(allowedRes.headers.get('access-control-allow-credentials'), 'true');
    assert.equal(allowedRes.headers.get('cross-origin-resource-policy'), 'cross-origin');

    const disallowedRes = await fetch(`${srv.baseUrl}/api/uploads`, {
      headers: { Origin: 'https://evil.example.com' },
    });
    assert.equal(disallowedRes.headers.get('access-control-allow-origin'), null);

    const adminSessRes = await fetch(`${srv.baseUrl}/api/admin/session`, {
      headers: {
        Origin: 'https://slyzpablo.github.io',
        'X-Forwarded-Proto': 'https',
      },
    });
    const setCookie = adminSessRes.headers.get('set-cookie') || '';
    assert.ok(setCookie.includes('SameSite=None'), `Expected SameSite=None in cookie: ${setCookie}`);
    assert.ok(setCookie.includes('Secure'), `Expected Secure in cookie: ${setCookie}`);
  } finally {
    srv.close();
  }
});
